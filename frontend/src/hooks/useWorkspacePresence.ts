import { useEffect, useState } from 'react'
import { connectRealtime } from '../services/realtime.service'

interface WorkspacePresencePayload {
  workspaceId: string
  onlineUserIds: string[]
}

export function useWorkspacePresence(
  workspaceId: string | null | undefined,
) {
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(
    () => new Set(),
  )

  useEffect(() => {
    setOnlineUserIds(new Set())

    if (!workspaceId) {
      return
    }

    let mounted = true

    let attachedSocket:
      Awaited<ReturnType<typeof connectRealtime>> | null = null

    const handlePresenceUpdate = (
      payload: WorkspacePresencePayload,
    ) => {
      if (
        !mounted ||
        payload.workspaceId !== workspaceId
      ) {
        return
      }

      setOnlineUserIds(new Set(payload.onlineUserIds))
    }

    const syncPresence = () => {
      if (!mounted || !attachedSocket?.connected) {
        return
      }

      attachedSocket.emit(
        'workspace:presence:sync',
        workspaceId,
      )
    }

    const attachListeners = async () => {
      try {
        const realtimeSocket = await connectRealtime()

        if (!mounted) return

        attachedSocket = realtimeSocket

        realtimeSocket.on(
          'workspace:presence:snapshot',
          handlePresenceUpdate,
        )

        realtimeSocket.on(
          'workspace:presence:changed',
          handlePresenceUpdate,
        )

        // Re-fetch the snapshot after reconnection.
        realtimeSocket.on('connect', syncPresence)

        // Also synchronize immediately if already connected.
        syncPresence()
      } catch (error) {
        console.error(
          'Workspace presence initialization failed:',
          error,
        )
      }
    }

    void attachListeners()

    return () => {
      mounted = false

      attachedSocket?.off(
        'workspace:presence:snapshot',
        handlePresenceUpdate,
      )

      attachedSocket?.off(
        'workspace:presence:changed',
        handlePresenceUpdate,
      )

      attachedSocket?.off('connect', syncPresence)
    }
  }, [workspaceId])

  return {
    onlineUserIds,
    onlineCount: onlineUserIds.size,
  }
}
