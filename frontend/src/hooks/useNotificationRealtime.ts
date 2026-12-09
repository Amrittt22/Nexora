import { useEffect, useRef } from 'react'
import { connectRealtime } from '../services/realtime.service'

interface NotificationChangedPayload {
  action: 'created' | 'read' | 'read_all'
  notificationId?: string
  occurredAt: string
}

interface UseNotificationRealtimeOptions {
  enabled: boolean
  userId?: string
  onNotificationChanged: () => void
}

export function useNotificationRealtime({
  enabled,
  userId,
  onNotificationChanged,
}: UseNotificationRealtimeOptions) {
  const callbackRef = useRef(onNotificationChanged)

  useEffect(() => {
    callbackRef.current = onNotificationChanged
  }, [onNotificationChanged])

  useEffect(() => {
    if (!enabled) return

    let mounted = true
    let attachedSocket:
      Awaited<ReturnType<typeof connectRealtime>> | null = null

    const handleNotificationChanged = (
      payload: NotificationChangedPayload,
    ) => {
      console.log(
        'Live notification change received:',
        payload.action,
      )

      callbackRef.current()
    }

    const attachListener = async () => {
      try {
        const socket = await connectRealtime(userId)

        if (!mounted) return

        attachedSocket = socket

        socket.on(
          'notification:changed',
          handleNotificationChanged,
        )

        // If the connection is re-established, refetch authoritative data.
        socket.on('connect', handleReconnect)
      } catch (error) {
        console.error(
          'Notification realtime setup failed:',
          error,
        )
      }
    }

    const handleReconnect = () => {
      if (mounted) {
        callbackRef.current()
      }
    }

    void attachListener()

    return () => {
      mounted = false

      attachedSocket?.off(
        'notification:changed',
        handleNotificationChanged,
      )

      attachedSocket?.off('connect', handleReconnect)
    }
  }, [enabled, userId])
}
