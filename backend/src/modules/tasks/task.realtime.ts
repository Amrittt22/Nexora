import { prisma } from '../../config/prisma.js'
import { emitToWorkspace } from '../../config/realtime.js'

export type TaskChangeAction = 'created' | 'updated' | 'deleted'

export async function emitTaskChanged(
  projectId: string,
  taskId: string,
  action: TaskChangeAction,
): Promise<void> {
  try {
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: {
        workspaceId: true,
      },
    })

    if (!project) return

    emitToWorkspace(project.workspaceId, 'task:changed', {
      projectId,
      taskId,
      action,
      occurredAt: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Failed to broadcast task change:', error)
  }
}
