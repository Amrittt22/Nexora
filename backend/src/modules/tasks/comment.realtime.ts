import { prisma } from '../../config/prisma.js'
import { emitToWorkspace } from '../../config/realtime.js'

export type CommentChangeAction = 'created' | 'updated' | 'deleted'

export async function emitCommentChanged(
  projectId: string,
  taskId: string,
  commentId: string,
  action: CommentChangeAction,
): Promise<void> {
  try {
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { workspaceId: true },
    })

    if (!project) return

    emitToWorkspace(project.workspaceId, 'comment:changed', {
      projectId,
      taskId,
      commentId,
      action,
      occurredAt: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Failed to broadcast comment change:', error)
  }
}
