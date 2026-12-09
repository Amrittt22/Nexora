import { io, type Socket } from 'socket.io-client'
import { supabase } from '../lib/supabase'

type WorkspacePresencePayload = {
  workspaceId: string
  onlineUserIds: string[]
}

type ServerToClientEvents = {
  'realtime:connected': () => void
  'realtime:error': (message: string) => void

  'task:changed': (payload: {
    projectId: string
    taskId: string
    action: 'created' | 'updated' | 'deleted'
    occurredAt: string
  }) => void

  'comment:changed': (payload: {
    projectId: string
    taskId: string
    commentId: string
    action: 'created' | 'updated' | 'deleted'
    occurredAt: string
  }) => void

  'notification:changed': (payload: {
    action: 'created' | 'read' | 'read_all'
    notificationId?: string
    occurredAt: string
  }) => void

  'workspace:presence:snapshot': (
    payload: WorkspacePresencePayload,
  ) => void

  'workspace:presence:changed': (
    payload: WorkspacePresencePayload,
  ) => void

  'project:changed': (payload: {
    workspaceId: string
    projectId: string
    action: 'created' | 'updated' | 'deleted'
    occurredAt: string
  }) => void

  'sprint:changed': (payload: {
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
  }) => void
}

type ClientToServerEvents = {
  'workspace:join': (
    workspaceId: string,
    acknowledge?: (joined: boolean) => void,
  ) => void

  'workspace:leave': (workspaceId: string) => void

  'workspace:presence:sync': (workspaceId: string) => void
}

type NexoraSocket = Socket<
  ServerToClientEvents,
  ClientToServerEvents
>

let socket: NexoraSocket | null = null
let connectionPromise: Promise<NexoraSocket> | null = null
let socketUserId: string | null = null

const joinedWorkspaceIds = new Set<string>()

// Socket.IO connects to the backend origin, not the REST API path.
const API_URL = import.meta.env.VITE_API_URL
  ?.replace(/\/api\/v1\/?$/, '')
  .replace(/\/$/, '')

export async function connectRealtime(expectedUserId?: string): Promise<NexoraSocket> {
  if (!API_URL) {
    throw new Error('VITE_API_URL is not configured')
  }

  const {
    data: { session },
    error,
  } = await supabase.auth.getSession()

  if (error || !session?.access_token) {
    throw new Error(
      'You must be logged in to connect to Nexora realtime',
    )
  }

  if (expectedUserId && expectedUserId !== session.user.id) {
    throw new DOMException('The signed-in account changed', 'AbortError')
  }

  if (socket && socketUserId !== session.user.id) {
    const accountSocket = socket
    connectionPromise = null
    accountSocket.disconnect()
    socket = accountSocket
    socketUserId = session.user.id
    accountSocket.connect()
  }

  if (socket?.connected) {
    return socket
  }

  if (connectionPromise) {
    return connectionPromise
  }

  if (socket) {
    return socket
  }

  const newSocket: NexoraSocket = io(API_URL, {
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,

    auth: (callback) => {
      supabase.auth.getSession().then(({ data, error }) => {
        callback({
          token: error
            ? null
            : data.session?.access_token ?? null,
        })
      })
    },
  })

  socket = newSocket
  socketUserId = session.user.id

  newSocket.on('connect', () => {
    console.log('Nexora realtime connected:', newSocket.id)

    for (const workspaceId of joinedWorkspaceIds) {
      requestWorkspaceJoin(newSocket, workspaceId)
    }
  })

  newSocket.on('disconnect', (reason) => {
    console.log('Nexora realtime disconnected:', reason)
  })

  newSocket.on('connect_error', (error) => {
    console.error(
      'Nexora realtime connection failed:',
      error.message,
    )
  })

  newSocket.on('realtime:connected', () => {
    console.log('Nexora realtime authenticated successfully')
  })

  newSocket.on('realtime:error', (message) => {
    console.error('Nexora realtime error:', message)
  })

  const pendingConnection = new Promise<NexoraSocket>(
    (resolve, reject) => {
      const handleConnect = () => {
        cleanup()
        resolve(newSocket)
      }

      const handleError = (error: Error) => {
        cleanup()
        newSocket.disconnect()

        if (socket === newSocket) {
          socket = null
          socketUserId = null
        }

        reject(error)
      }

      const handleDisconnect = (reason: string) => {
        handleError(new Error(`Realtime connection closed before connecting: ${reason}`))
      }

      const cleanup = () => {
        newSocket.off('connect', handleConnect)
        newSocket.off('connect_error', handleError)
        newSocket.off('disconnect', handleDisconnect)
      }

      newSocket.once('connect', handleConnect)
      newSocket.once('connect_error', handleError)
      newSocket.once('disconnect', handleDisconnect)
    },
  )
  connectionPromise = pendingConnection
  void pendingConnection.then(
    () => { if (connectionPromise === pendingConnection) connectionPromise = null },
    () => { if (connectionPromise === pendingConnection) connectionPromise = null },
  )

  return pendingConnection
}

export function getRealtimeSocket(): NexoraSocket | null {
  return socket
}

export function joinWorkspace(workspaceId: string): void {
  joinedWorkspaceIds.add(workspaceId)

  if (!socket?.connected) {
    return
  }

  requestWorkspaceJoin(socket, workspaceId)
}

export function leaveWorkspace(workspaceId: string): void {
  joinedWorkspaceIds.delete(workspaceId)

  socket?.emit('workspace:leave', workspaceId)
}

function requestWorkspaceJoin(
  target: NexoraSocket,
  workspaceId: string,
) {
  target.emit('workspace:join', workspaceId, (joined) => {
    if (joined) {
      console.log('Joined Nexora workspace:', workspaceId)
    } else {
      console.error(
        'Nexora workspace join was rejected:',
        workspaceId,
      )
    }
  })
}

export function disconnectRealtime(): void {
  socket?.disconnect()

  socket = null
  socketUserId = null
  connectionPromise = null

  joinedWorkspaceIds.clear()
}
