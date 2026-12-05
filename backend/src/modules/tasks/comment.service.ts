import { prisma } from '../../config/prisma.js'
import type {
  CreateCommentInput,
  UpdateCommentInput,
} from './comment.schemas.js'
import { emitCommentChanged } from './comment.realtime.js'
import { emitNotificationChanged } from '../notifications/notification.realtime.js'
const commentFields = {
  id: true,
  content: true,
  taskId: true,
  authorId: true,
  createdAt: true,
  updatedAt: true,
  author: {
    select: {
      id: true,
      email: true,
      displayName: true,
    },
  },
} as const

async function canAccessTask(taskId: string, userId: string) {
  return prisma.task.findFirst({
    where: {
      id: taskId,
      project: {
        workspace: {
          members: {
            some: { userId },
          },
        },
      },
    },
    select: { id: true },
  })
}

export async function listCommentsForTask(
  taskId: string,
  userId: string,
) {
  const task = await canAccessTask(taskId, userId)

  if (!task) {
    return null
  }

  return prisma.comment.findMany({
    where: { taskId },
    orderBy: { createdAt: 'asc' },
    select: commentFields,
  })
}


export async function createComment(
  taskId: string,
  userId: string,
  input: CreateCommentInput,
) {
  const result = await prisma.$transaction(async (transaction) => {
    const task = await transaction.task.findFirst({
      where: {
        id: taskId,
        project: {
          workspace: {
            members: {
              some: { userId },
            },
          },
        },
      },
      select: {
        id: true,
        projectId: true,
        title: true,
        creatorId: true,
        assignees: {
          select: {
            userId: true,
          },
        },
      },
    })

    if (!task) {
      return null
    }

    const comment = await transaction.comment.create({
      data: {
        content: input.content,
        taskId,
        authorId: userId,
      },
      include: {
        author: {
          select: {
            id: true,
            displayName: true,
            email: true,
          },
        },
      },
    })

    const recipients = new Set<string>()

    if (task.creatorId && task.creatorId !== userId) {
      recipients.add(task.creatorId)
    }

    for (const assignee of task.assignees) {
      if (assignee.userId !== userId) {
        recipients.add(assignee.userId)
      }
    }

    if (recipients.size > 0) {
      await transaction.notification.createMany({
        data: Array.from(recipients).map((recipientId) => ({
          type: 'COMMENT_ADDED',
          message: `${comment.author.displayName || comment.author.email} commented on "${task.title}"`,
          recipientId,
          actorId: userId,
          taskId,
        })),
      })
    }
    return {
      comment,
      projectId: task.projectId,
      notificationRecipients: Array.from(recipients),
    }
  })

  if (!result) return null

await emitCommentChanged(
  result.projectId,
  taskId,
  result.comment.id,
  'created',
)

for (const recipientId of result.notificationRecipients) {
    emitNotificationChanged(recipientId, 'created')
  }

  return result.comment
}

export async function updateComment(
  commentId: string,
  userId: string,
  input: UpdateCommentInput,
) {
  const comment = await prisma.comment.findFirst({
    where: {
      id: commentId,
      authorId: userId,
      task: {
        project: {
          workspace: {
            members: {
              some: { userId },
            },
          },
        },
      },
    },
    select: { id: true, taskId: true, task: { select: { projectId: true } } },
  })

  if (!comment) {
    return null
  }

  const updated = await prisma.comment.update({
    where: { id: commentId },
    data: {
      content: input.content,
    },
    select: commentFields,
  })
  await emitCommentChanged(comment.task.projectId, comment.taskId, commentId, 'updated')
  return updated
}

export async function deleteComment(
  commentId: string,
  userId: string,
) {
  const comment = await prisma.comment.findFirst({
    where: {
      id: commentId,
      authorId: userId,
      task: {
        project: {
          workspace: {
            members: {
              some: { userId },
            },
          },
        },
      },
    },
    select: { id: true, taskId: true, task: { select: { projectId: true } } },
  })

  if (!comment) {
    return false
  }

  await prisma.comment.delete({
    where: { id: commentId },
  })

  await emitCommentChanged(comment.task.projectId, comment.taskId, commentId, 'deleted')

  return true
}
