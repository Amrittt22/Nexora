import { Server as HttpServer } from 'node:http'
import { Server, Socket } from 'socket.io'
import { createClient } from '@supabase/supabase-js'
import { prisma } from './prisma.js'

interface ClientToServerEvents {
  'workspace:join': (
    workspaceId: string,
    acknowledge?: (joined: boolean) => void,
  ) => void

  'workspace:leave': (workspaceId: string) => void

  'workspace:presence:sync': (workspaceId: string) => void
}

interface ServerToClientEvents {
  'realtime:connected': () => void
  'realtime:error': (message: string) => void

  'task:changed': (payload: TaskChangedPayload) => void
  'comment:changed': (payload: CommentChangedPayload) => void
  'notification:changed': (payload: NotificationChangedPayload) => void
  'project:changed': (payload: ProjectChangedPayload) => void
  'sprint:changed': (payload: SprintChangedPayload) => void

  'workspace:presence:snapshot': (
    payload: WorkspacePresencePayload,
  ) => void

  'workspace:presence:changed': (
    payload: WorkspacePresencePayload,
  ) => void
}

interface InterServerEvents {}

interface SocketData {
  userId: string
  workspaceIds: Set<string>
}

interface TaskChangedPayload {
  projectId: string
  taskId: string
  action: 'created' | 'updated' | 'deleted'
  occurredAt: string
}

interface CommentChangedPayload {
  projectId: string
  taskId: string
  commentId: string
  action: 'created' | 'updated' | 'deleted'
  occurredAt: string
}

interface NotificationChangedPayload {
  action: 'created' | 'read' | 'read_all'
  notificationId?: string
  occurredAt: string
}

interface WorkspacePresencePayload {
  workspaceId: string
  onlineUserIds: string[]
}

interface ProjectChangedPayload {
  workspaceId: string
  projectId: string
  action: 'created' | 'updated' | 'deleted'
  occurredAt: string
}

interface SprintChangedPayload {
  workspaceId: string
  projectId: string
  sprintId: string
  action:
    | 'created'
    | 'updated'
    | 'started'
    | 'completed'
    | 'deleted'
    | 'tasks_assigned'
    | 'task_removed'
  occurredAt: string
}

type NexoraSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>

type NexoraServer = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>

let io: NexoraServer | null = null

// workspaceId -> userId -> connected socket IDs
//
// A user remains online while at least one of their
// connections is active in that workspace.
const workspacePresence = new Map<
  string,
  Map<string, Set<string>>
>()

function getOnlineUserIds(workspaceId: string): string[] {
  const workspace = workspacePresence.get(workspaceId)

  if (!workspace) return []

  return Array.from(workspace.keys())
}

function broadcastWorkspacePresence(workspaceId: string) {
  if (!io) return

  io.to(`workspace:${workspaceId}`).emit(
    'workspace:presence:changed',
    {
      workspaceId,
      onlineUserIds: getOnlineUserIds(workspaceId),
    },
  )
}

function addPresenceConnection(
  workspaceId: string,
  userId: string,
  socketId: string,
) {
  let workspace = workspacePresence.get(workspaceId)

  if (!workspace) {
    workspace = new Map()
    workspacePresence.set(workspaceId, workspace)
  }

  let connections = workspace.get(userId)

  if (!connections) {
    connections = new Set()
    workspace.set(userId, connections)
  }

  connections.add(socketId)

  broadcastWorkspacePresence(workspaceId)
}

function removePresenceConnection(
  workspaceId: string,
  userId: string,
  socketId: string,
) {
  const workspace = workspacePresence.get(workspaceId)

  if (!workspace) return

  const connections = workspace.get(userId)

  if (!connections) return

  connections.delete(socketId)

  // Only mark the user offline after their last
  // connection in this workspace disappears.
  if (connections.size === 0) {
    workspace.delete(userId)
  }

  if (workspace.size === 0) {
    workspacePresence.delete(workspaceId)
  }

  broadcastWorkspacePresence(workspaceId)
}

async function verifyWorkspaceMembership(
  workspaceId: string,
  userId: string,
): Promise<boolean> {
  const membership = await prisma.workspaceMember.findFirst({
    where: {
      workspaceId,
      userId,
    },
    select: {
      id: true,
    },
  })

  return Boolean(membership)
}

export function initializeRealtime(httpServer: HttpServer) {
  const supabaseUrl = process.env.SUPABASE_URL
  const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY

  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      'Missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY for realtime authentication',
    )
  }

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })

  workspacePresence.clear()

  io = new Server(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL,
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  })

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token

      if (!token || typeof token !== 'string') {
        return next(new Error('Authentication required'))
      }

      const {
        data: { user },
        error,
      } = await supabase.auth.getUser(token)

      if (error || !user) {
        return next(new Error('Invalid or expired session'))
      }

      socket.data.userId = user.id

      next()
    } catch {
      next(new Error('Socket authentication failed'))
    }
  })

  io.on('connection', (socket: NexoraSocket) => {
    const userId = socket.data.userId

    socket.data.workspaceIds = new Set()

    // Private notification room.
    void socket.join(`user:${userId}`)

    socket.emit('realtime:connected')

    // Join a workspace after verifying membership.
    socket.on('workspace:join', async (workspaceId, acknowledge) => {
      try {
        if (
          !workspaceId ||
          typeof workspaceId !== 'string'
        ) {
          socket.emit('realtime:error', 'Invalid workspace')
          acknowledge?.(false)
          return
        }

        const hasAccess = await verifyWorkspaceMembership(
          workspaceId,
          userId,
        )

        if (!hasAccess) {
          socket.emit(
            'realtime:error',
            'Workspace access denied',
          )

          acknowledge?.(false)
          return
        }

        if (socket.data.workspaceIds.has(workspaceId)) {
          acknowledge?.(true)
          return
        }

        await socket.join(`workspace:${workspaceId}`)

        socket.data.workspaceIds.add(workspaceId)

        addPresenceConnection(
          workspaceId,
          userId,
          socket.id,
        )

        acknowledge?.(true)
      } catch (error) {
        console.error('Workspace join failed:', error)

        socket.emit(
          'realtime:error',
          'Could not join workspace',
        )

        acknowledge?.(false)
      }
    })

    // Explicitly leave a workspace.
    socket.on('workspace:leave', async (workspaceId) => {
      if (
        typeof workspaceId !== 'string' ||
        !socket.data.workspaceIds.has(workspaceId)
      ) {
        return
      }

      socket.data.workspaceIds.delete(workspaceId)

      removePresenceConnection(
        workspaceId,
        userId,
        socket.id,
      )

      await socket.leave(`workspace:${workspaceId}`)
    })

    // Send the current presence state to this socket.
    // Membership is verified again before returning data.
    socket.on('workspace:presence:sync', async (workspaceId) => {
      try {
        if (
          typeof workspaceId !== 'string' ||
          !workspaceId
        ) {
          return
        }

        const hasAccess = await verifyWorkspaceMembership(
          workspaceId,
          userId,
        )

        if (!hasAccess) {
          socket.emit(
            'realtime:error',
            'Workspace access denied',
          )
          return
        }

        socket.emit('workspace:presence:snapshot', {
          workspaceId,
          onlineUserIds: getOnlineUserIds(workspaceId),
        })
      } catch (error) {
        console.error('Presence synchronization failed:', error)
      }
    })

    // Clean up every workspace connection belonging
    // to this socket when it disconnects.
    socket.on('disconnect', () => {
      for (const workspaceId of socket.data.workspaceIds) {
        removePresenceConnection(
          workspaceId,
          userId,
          socket.id,
        )
      }

      socket.data.workspaceIds.clear()
    })
  })

  return io
}

export function getRealtimeServer() {
  if (!io) {
    throw new Error('Realtime server has not been initialized')
  }

  return io
}

export function emitToWorkspace(
  workspaceId: string,
  event: 'task:changed' | 'comment:changed',
  payload: TaskChangedPayload | CommentChangedPayload,
) {
  getRealtimeServer()
    .to(`workspace:${workspaceId}`)
    .emit(event, payload)
}

export function emitToUser(
  userId: string,
  payload: NotificationChangedPayload,
) {
  getRealtimeServer()
    .to(`user:${userId}`)
    .emit('notification:changed', payload)
}

export async function emitProjectChanged(
  workspaceId: string,
  projectId: string,
  action: ProjectChangedPayload['action'],
) {
  if (!io) return

  try {
    io.to(`workspace:${workspaceId}`).emit('project:changed', {
      workspaceId,
      projectId,
      action,
      occurredAt: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Failed to emit project:changed event:', error)
  }
}

export async function emitSprintChanged(
  projectId: string,
  sprintId: string,
  action: SprintChangedPayload['action'],
) {
  if (!io) return

  try {
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { workspaceId: true },
    })

    if (!project) return

    io.to(`workspace:${project.workspaceId}`).emit('sprint:changed', {
      workspaceId: project.workspaceId,
      projectId,
      sprintId,
      action,
      occurredAt: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Failed to emit sprint:changed event:', error)
  }
}
