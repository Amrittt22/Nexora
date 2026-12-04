import { useEffect, useRef } from 'react'
import { connectRealtime } from '../services/realtime.service'

interface CommentChangedPayload {
  projectId: string
  taskId: string
  commentId: string
  action: 'created' | 'updated' | 'deleted'
  occurredAt: string
}

interface UseCommentRealtimeOptions {
  projectId: string | null | undefined
  taskId: string | null | undefined
  onCommentChanged: () => void
}

export function useCommentRealtime({
  projectId,
  taskId,
  onCommentChanged,
}: UseCommentRealtimeOptions) {
  const callbackRef = useRef(onCommentChanged)

  // Always use the latest callback without re-registering the socket listener.
  useEffect(() => {
    callbackRef.current = onCommentChanged
  }, [onCommentChanged])

  useEffect(() => {
    if (!projectId || !taskId) return

    let mounted = true
    let attachedSocket:
      Awaited<ReturnType<typeof connectRealtime>> | null = null

    const handleCommentChanged = (payload: CommentChangedPayload) => {
      if (
        payload.projectId !== projectId ||
        payload.taskId !== taskId
      ) {
        return
      }

      console.log('Live comment change received:', payload.action)
      callbackRef.current()
    }

    const setupListener = async () => {
      try {
        const socket = await connectRealtime()

        if (!mounted) return

        attachedSocket = socket
        socket.on('comment:changed', handleCommentChanged)

        console.log('Comment listener attached:', taskId)
      } catch (error) {
        console.error('Comment realtime setup failed:', error)
      }
    }

    void setupListener()

    return () => {
      mounted = false
      attachedSocket?.off('comment:changed', handleCommentChanged)
    }
  }, [projectId, taskId])
}