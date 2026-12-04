import { useEffect } from 'react'
import { connectRealtime } from '../services/realtime.service'

interface TaskChangedPayload {
  projectId: string
  taskId: string
  action: 'created' | 'updated' | 'deleted'
  occurredAt: string
}

interface UseTaskRealtimeOptions {
  projectId: string | null | undefined
  onTaskChanged: () => void
}

export function useTaskRealtime({
  projectId,
  onTaskChanged,
}: UseTaskRealtimeOptions) {
  useEffect(() => {
    if (!projectId) return

    let active = true
    let unsubscribe: (() => void) | undefined

    const handleTaskChanged = (payload: TaskChangedPayload) => {
      if (payload.projectId !== projectId) return

      console.log('Live task change received:', payload.action, payload.taskId)

      onTaskChanged()
    }

    void connectRealtime()
      .then((socket) => {
        if (!active) return

        socket.on('task:changed', handleTaskChanged)
        unsubscribe = () => socket.off('task:changed', handleTaskChanged)
      })
      .catch((error: unknown) => {
        console.error('Nexora task realtime subscription failed:', error)
      })

    return () => {
      active = false
      unsubscribe?.()
    }
  }, [projectId, onTaskChanged])
}
