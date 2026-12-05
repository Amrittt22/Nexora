import { prisma } from '../../config/prisma.js'
import {
  formatTask,
  InvalidTaskAssigneesError,
  InvalidTaskLabelsError,
  taskFields,
} from './task.shared.js'

export async function setTaskLabels(
  taskId: string,
  userId: string,
  labelIds: string[],
) {
  return prisma.$transaction(async (transaction) => {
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
        labels: {
          select: {
            labelId: true,
          },
        },
        project: {
          select: {
            workspaceId: true,
          },
        },
      },
    })

    if (!task) {
      return null
    }

    const matchingLabels = await transaction.label.findMany({
      where: {
        id: {
          in: labelIds,
        },
        workspaceId: task.project.workspaceId,
      },
      select: {
        id: true,
      },
    })

    if (matchingLabels.length !== labelIds.length) {
      throw new InvalidTaskLabelsError()
    }

    const previousLabelIds = task.labels.map(({ labelId }) => labelId)
    const previousLabelIdSet = new Set(previousLabelIds)
    const requestedLabelIdSet = new Set(labelIds)
    const addedLabelIds = labelIds.filter(
      (labelId) => !previousLabelIdSet.has(labelId),
    )
    const removedLabelIds = previousLabelIds.filter(
      (labelId) => !requestedLabelIdSet.has(labelId),
    )

    await transaction.taskLabel.deleteMany({
      where: { taskId },
    })

    if (labelIds.length) {
      await transaction.taskLabel.createMany({
        data: labelIds.map((labelId) => ({
          taskId,
          labelId,
        })),
      })
    }

    if (addedLabelIds.length > 0 || removedLabelIds.length > 0) {
      await transaction.taskActivity.create({
        data: {
          taskId,
          projectId: task.projectId,
          actorId: userId,
          type: 'LABELS_CHANGED',
          details: {
            addedLabelIds,
            removedLabelIds,
          },
        },
      })
    }

    const updatedTask = await transaction.task.findUniqueOrThrow({
      where: { id: taskId },
      select: taskFields,
    })

    return formatTask(updatedTask)
  })
}

export async function setTaskAssignees(
  taskId: string,
  userId: string,
  assigneeIds: string[],
) {
  return prisma.$transaction(async (transaction) => {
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
        title: true,
        creatorId: true,
        projectId: true,
        assignees: {
          select: {
            userId: true,
          },
        },
        project: {
          select: {
            workspaceId: true,
          },
        },
      },
    })

    if (!task) {
      return null
    }

    const matchingMembers = await transaction.workspaceMember.findMany({
      where: {
        workspaceId: task.project.workspaceId,
        userId: {
          in: assigneeIds,
        },
      },
      select: {
        userId: true,
      },
    })

    if (matchingMembers.length !== assigneeIds.length) {
      throw new InvalidTaskAssigneesError()
    }

    const previousUserIds = task.assignees.map(({ userId }) => userId)
    const previousUserIdSet = new Set(previousUserIds)
    const requestedUserIdSet = new Set(assigneeIds)

    const addedUserIds = assigneeIds.filter(
      (assigneeId) => !previousUserIdSet.has(assigneeId),
    )

    const removedUserIds = previousUserIds.filter(
      (id) => !requestedUserIdSet.has(id),
    )

    await transaction.taskAssignee.deleteMany({
      where: {
        taskId,
      },
    })

    if (assigneeIds.length > 0) {
      await transaction.taskAssignee.createMany({
        data: assigneeIds.map((assigneeId) => ({
          taskId,
          userId: assigneeId,
        })),
      })
    }

    if (addedUserIds.length > 0 || removedUserIds.length > 0) {
      await transaction.taskActivity.create({
        data: {
          taskId,
          projectId: task.projectId,
          actorId: userId,
          type: 'ASSIGNEES_CHANGED',
          details: {
            addedUserIds,
            removedUserIds,
          },
        },
      })
    }

    // Notify newly assigned users, excluding the person assigning them.
    const notificationRecipients = addedUserIds.filter(
      (assigneeId) => assigneeId !== userId,
    )

    if (notificationRecipients.length > 0) {
      await transaction.notification.createMany({
        data: notificationRecipients.map((recipientId) => ({
          type: 'TASK_ASSIGNED',
          message: `You were assigned to "${task.title}"`,
          recipientId,
          actorId: userId,
          taskId,
        })),
      })
    }

    const updatedTask = await transaction.task.findUniqueOrThrow({
      where: {
        id: taskId,
      },
      select: taskFields,
    })

    return formatTask(updatedTask)
  })
}
