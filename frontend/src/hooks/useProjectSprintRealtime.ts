import { useEffect, useRef } from 'react'
import { connectRealtime } from '../services/realtime.service'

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

interface UseProjectSprintRealtimeOptions {
  workspaceId: string | null | undefined
  projectId: string | null | undefined
  onProjectsChanged: () => void
  onProjectDeleted: (projectId: string) => void
  onSprintsChanged: () => void
  onTasksChanged: () => void
}

export function useProjectSprintRealtime({
  workspaceId,
  projectId,
  onProjectsChanged,
  onProjectDeleted,
  onSprintsChanged,
  onTasksChanged,
}: UseProjectSprintRealtimeOptions) {
  const callbacksRef = useRef({
    onProjectsChanged,
    onProjectDeleted,
    onSprintsChanged,
    onTasksChanged,
  })

  useEffect(() => {
    callbacksRef.current = {
      onProjectsChanged,
      onProjectDeleted,
      onSprintsChanged,
      onTasksChanged,
    }
  }, [onProjectsChanged, onProjectDeleted, onSprintsChanged, onTasksChanged])

  useEffect(() => {
    if (!workspaceId) return

    let mounted = true
    let attachedSocket:
      Awaited<ReturnType<typeof connectRealtime>> | null = null

    const handleProjectChanged = (payload: ProjectChangedPayload) => {
      if (payload.workspaceId !== workspaceId) return

      console.log('Live project change received:', payload.action)

      if (payload.action === 'deleted') {
        callbacksRef.current.onProjectDeleted(payload.projectId)
      } else {
        callbacksRef.current.onProjectsChanged()
      }
    }

    const handleSprintChanged = (payload: SprintChangedPayload) => {
      if (payload.workspaceId !== workspaceId) return
      if (!projectId || payload.projectId !== projectId) return

      console.log('Live sprint change received:', payload.action)

      callbacksRef.current.onSprintsChanged()
      callbacksRef.current.onTasksChanged()
    }

    const handleReconnect = () => {
      if (!mounted) return

      callbacksRef.current.onProjectsChanged()
      callbacksRef.current.onSprintsChanged()
      callbacksRef.current.onTasksChanged()
    }

    async function attachListeners() {
      try {
        const socket = await connectRealtime()

        if (!mounted) return

        attachedSocket = socket

        socket.on('project:changed', handleProjectChanged)
        socket.on('sprint:changed', handleSprintChanged)
        socket.on('connect', handleReconnect)
      } catch (error) {
        console.error(
          'Project/sprint realtime subscription failed:',
          error,
        )
      }
    }

    void attachListeners()

    return () => {
      mounted = false

      attachedSocket?.off('project:changed', handleProjectChanged)
      attachedSocket?.off('sprint:changed', handleSprintChanged)
      attachedSocket?.off('connect', handleReconnect)
    }
  }, [workspaceId, projectId])
}
