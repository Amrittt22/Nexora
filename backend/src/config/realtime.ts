import { Server as HttpServer } from 'node:http'
import { Server, Socket } from 'socket.io'
import { createClient } from '@supabase/supabase-js'
import { prisma } from './prisma.js'

interface ClientToServerEvents {
    'workspace:join': (workspaceId: string, acknowledge?: (joined: boolean) => void) => void
    'workspace:leave': (workspaceId: string) => void
}

interface ServerToClientEvents {
    'realtime:connected': () => void
    'realtime:error': (message: string) => void
    'task:changed': (payload: TaskChangedPayload) => void
    'comment:changed': (payload: CommentChangedPayload) => void
}

interface InterServerEvents { }

interface SocketData {
    userId: string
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

type NexoraSocket = Socket<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
>

let io: Server<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
> | null = null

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
    io = new Server(httpServer, {
        cors: {
            origin: process.env.FRONTEND_URL,
            credentials: true,
        },
        transports: ['websocket', 'polling'],
    })

    // Authenticate every socket connection using the Supabase access token.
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
        socket.emit('realtime:connected')

        socket.on('workspace:join', async (workspaceId, acknowledge) => {
            try {
                if (!workspaceId || typeof workspaceId !== 'string') {
                    socket.emit('realtime:error', 'Invalid workspace')
                    acknowledge?.(false)
                    return
                }

                // Never trust a workspace ID supplied by the client.
                // Verify that this authenticated user belongs to it first.
                const membership = await prisma.workspaceMember.findFirst({
                    where: {
                        workspaceId,
                        userId: socket.data.userId,
                    },
                    select: {
                        id: true,
                    },
                })

                if (!membership) {
                    socket.emit('realtime:error', 'Workspace access denied')
                    acknowledge?.(false)
                    return
                }

                await socket.join(`workspace:${workspaceId}`)
                console.info(`Socket ${socket.id} joined workspace ${workspaceId}`)
                acknowledge?.(true)
            } catch (error) {
                console.error('Workspace join failed:', error)
                socket.emit('realtime:error', 'Could not join workspace')
                acknowledge?.(false)
            }
        })

        socket.on('workspace:leave', async (workspaceId) => {
            if (typeof workspaceId === 'string') {
                await socket.leave(`workspace:${workspaceId}`)
            }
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
