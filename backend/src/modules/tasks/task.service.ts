import { prisma } from '../../config/prisma.js'
import type {
  CreateTaskInput,
  UpdateTaskInput,
  ListTasksQuery,
} from './task.schemas.js'
import { emitTaskChanged } from './task.realtime.js'
const taskFields = {
  id: true,
  title: true,
  description: true,
  status: true,
  priority: true,
  dueDate: true,
  sprintId: true,
  projectId: true,
  createdAt: true,
  updatedAt: true,
  labels: {
    select: {
      label: {
        select: {
          id: true,
          name: true,
          color: true,
        },
      },
    },
  },
  assignees: {
    select: {
      user: {
        select: {
          id: true,
          email: true,
          displayName: true,
        },
      },
    },
  },
} as const

type TaskWithRelations = {
  labels: Array<{
    label: {
      id: string
      name: string
      color: string
    }
  }>
  assignees: Array<{
    user: {
      id: string
      email: string
      displayName: string | null
    }
  }>
}

function formatTask<T extends TaskWithRelations>(task: T) {
  const { labels, assignees, ...taskData } = task

  return {
    ...taskData,
    labels: labels.map(({ label }) => label),
    assignees: assignees.map(({ user }) => user),
  }
}

export class InvalidTaskLabelsError extends Error {
  constructor() {
    super('One or more labels do not belong to this workspace')
  }
}

export class InvalidTaskAssigneesError extends Error {
  constructor() {
    super('One or more assignees do not belong to this workspace')
  }
}


async function canAccessProject(projectId: string, userId: string) {
  return prisma.project.findFirst({
    where: {
      id: projectId,
      workspace: {
        members: {
          some: { userId },
        },
      },
    },
    select: { id: true },
  })
}

export async function listTasksForProject(
  projectId: string,
  userId: string,
) {
  const project = await canAccessProject(projectId, userId)

  if (!project) {
    return null
  }

  const tasks = await prisma.task.findMany({
    where: { projectId },
    orderBy: { createdAt: 'desc' },
    select: taskFields,
  })

  return tasks.map(formatTask)
}
export async function listTasksPaginated(
  projectId: string,
  userId: string,
  query: ListTasksQuery,
) {
  const project = await canAccessProject(projectId, userId)

  if (!project) return null

  const { page, limit, sortBy, order, search, status, priority, dueDate } =
    query
  const where = {
    projectId,
    ...(status ? { status } : {}),
    ...(priority ? { priority } : {}),
    ...(dueDate === 'WITH_DUE_DATE'
      ? { dueDate: { not: null } }
      : dueDate === 'WITHOUT_DUE_DATE'
        ? { dueDate: null }
        : {}),
    ...(search
      ? {
          OR: [
            {
              title: {
                contains: search,
                mode: 'insensitive' as const,
              },
            },
            {
              description: {
                contains: search,
                mode: 'insensitive' as const,
              },
            },
          ],
        }
      : {}),
  }

  const [tasks, total] = await prisma.$transaction([
    prisma.task.findMany({
      where,
      orderBy: { [sortBy]: order },
      skip: (page - 1) * limit,
      take: limit,
      select: taskFields,
    }),
    prisma.task.count({ where }),
  ])

  const totalPages = Math.ceil(total / limit)

  return {
    tasks: tasks.map(formatTask),
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  }
}
export async function createTaskForProject(
  projectId: string,
  userId: string,
  input: CreateTaskInput,
) {
  const task = await prisma.$transaction(async (transaction) => {
    const project = await transaction.project.findFirst({
      where: {
        id: projectId,
        workspace: {
          members: {
            some: { userId },
          },
        },
      },
      select: { id: true },
    })

    if (!project) {
      return null
    }

    const task = await transaction.task.create({
      data: {
        projectId,
        title: input.title,
        description: input.description || null,
        status: input.status,
        priority: input.priority,
        dueDate: input.dueDate,
        creatorId: userId,
      },
      select: taskFields,
    })

    await transaction.taskActivity.create({
      data: {
        taskId: task.id,
        projectId,
        actorId: userId,
        type: 'TASK_CREATED',
        details: {
          title: task.title,
          status: task.status,
          priority: task.priority,
        },
      },
    })

    return formatTask(task)
  })

  if (task) {
    await emitTaskChanged(projectId, task.id, 'created')
  }

  return task
}


export async function updateTask(
  taskId: string,
  userId: string,
  input: UpdateTaskInput,
) {
  const updatedTask = await prisma.$transaction(async (transaction) => {
    const existingTask = await transaction.task.findFirst({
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
        description: true,
        status: true,
        priority: true,
        dueDate: true,
        creatorId: true,
        assignees: {
          select: {
            userId: true,
          },
        },
      },
    })

    if (!existingTask) {
      return null
    }

    const updatedTask = await transaction.task.update({
      where: { id: taskId },
      data: input,
      select: taskFields,
    })

    const changes: Record<
      string,
      { from: string | null; to: string | null }
    > = {}

    for (const field of Object.keys(input) as Array<keyof UpdateTaskInput>) {
      const oldValue = existingTask[field]
      const newValue = updatedTask[field]

      const from =
        oldValue instanceof Date
          ? oldValue.toISOString()
          : oldValue === undefined || oldValue === null
            ? null
            : String(oldValue)

      const to =
        newValue instanceof Date
          ? newValue.toISOString()
          : newValue === undefined || newValue === null
            ? null
            : String(newValue)

      if (from !== to) {
        changes[field] = { from, to }
      }
    }

    if (Object.keys(changes).length > 0) {
      const type =
        changes.status !== undefined ? 'STATUS_CHANGED' : 'TASK_UPDATED'

      await transaction.taskActivity.create({
        data: {
          taskId,
          projectId: existingTask.projectId,
          actorId: userId,
          type,
          details: { changes },
        },
      })

      const recipients = new Set<string>()

      if (existingTask.creatorId && existingTask.creatorId !== userId) {
        recipients.add(existingTask.creatorId)
      }

      for (const assignee of existingTask.assignees) {
        if (assignee.userId !== userId) {
          recipients.add(assignee.userId)
        }
      }

      if (recipients.size > 0) {
        await transaction.notification.createMany({
          data: Array.from(recipients).map((recipientId) => ({
            type: 'TASK_UPDATED',
            message: `Task "${existingTask.title}" was updated`,
            recipientId,
            actorId: userId,
            taskId,
          })),
        })
      }
    }

    return formatTask(updatedTask)
  })

  if (updatedTask) {
    await emitTaskChanged(updatedTask.projectId, updatedTask.id, 'updated')
  }

  return updatedTask
}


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
      (userId) => !requestedUserIdSet.has(userId),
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


export async function deleteTask(taskId: string, userId: string) {
  const deletedTask = await prisma.$transaction(async (transaction) => {
    const existingTask = await transaction.task.findFirst({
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
      },
    })

    if (!existingTask) {
      return null
    }

    await transaction.taskActivity.create({
      data: {
        taskId,
        projectId: existingTask.projectId,
        actorId: userId,
        type: 'TASK_DELETED',
        details: {
          title: existingTask.title,
        },
      },
    })

    await transaction.task.delete({
      where: { id: taskId },
    })

    return { projectId: existingTask.projectId }
  })

  if (!deletedTask) {
    return false
  }

  await emitTaskChanged(deletedTask.projectId, taskId, 'deleted')
  return true
}
