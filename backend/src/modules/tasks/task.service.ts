import { prisma } from '../../config/prisma.js'
import type {
  CreateTaskInput,
  UpdateTaskInput,
  ListTasksQuery,
} from './task.schemas.js'
import { emitTaskChanged } from './task.realtime.js'
import { canAccessProject, formatTask, taskFields, TaskVersionConflictError, InvalidTaskLabelsError, InvalidTaskAssigneesError } from './task.shared.js'
import { emitNotificationChanged } from '../notifications/notification.realtime.js'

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
  const requestedAssigneeIds = Array.from(
    new Set([
      ...(input.assigneeIds ?? []),
      ...(input.assigneeId ? [input.assigneeId] : []),
    ]),
  )

  const result = await prisma.$transaction(async (transaction) => {
    const project = await transaction.project.findFirst({
      where: {
        id: projectId,
        workspace: {
          members: {
            some: { userId },
          },
        },
      },
      select: { id: true, workspaceId: true },
    })

    if (!project) {
      return null
    }

    const validAssignees =
      requestedAssigneeIds.length > 0
        ? await transaction.workspaceMember.findMany({
            where: {
              workspaceId: project.workspaceId,
              userId: { in: requestedAssigneeIds },
            },
            select: { userId: true },
          })
        : []

    const validAssigneeIds = validAssignees.map((member) => member.userId)

    const task = await transaction.task.create({
      data: {
        projectId,
        title: input.title,
        description: input.description || null,
        status: input.status,
        priority: input.priority,
        dueDate: input.dueDate,
        creatorId: userId,
        ...(validAssigneeIds.length > 0
          ? {
              assignees: {
                createMany: {
                  data: validAssigneeIds.map((assigneeId) => ({
                    userId: assigneeId,
                  })),
                },
              },
            }
          : {}),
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

    const notificationRecipients = validAssigneeIds.filter(
      (assigneeId) => assigneeId !== userId,
    )

    if (notificationRecipients.length > 0) {
      await transaction.notification.createMany({
        data: notificationRecipients.map((recipientId) => ({
          type: 'TASK_ASSIGNED',
          message: `You were assigned to "${task.title}"`,
          recipientId,
          actorId: userId,
          taskId: task.id,
        })),
      })
    }

    return {
      task: formatTask(task),
      notificationRecipients,
    }
  })

  if (result) {
    await emitTaskChanged(projectId, result.task.id, 'created')

    for (const recipientId of result.notificationRecipients) {
      emitNotificationChanged(recipientId, 'created')
    }
  }

  return result?.task ?? null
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
        version: true,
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
        labels: { select: { labelId: true } },
      },
    })

    if (!existingTask) {
      return null
    }

    if (existingTask.version !== input.version) throw new TaskVersionConflictError()

    const { version, labelIds, assigneeIds, ...changesToApply } = input
    const project = await transaction.project.findUniqueOrThrow({
      where: { id: existingTask.projectId },
      select: { workspaceId: true },
    })
    if (labelIds !== undefined) {
      const validLabels = await transaction.label.findMany({
        where: { id: { in: labelIds }, workspaceId: project.workspaceId },
        select: { id: true },
      })
      if (validLabels.length !== labelIds.length) throw new InvalidTaskLabelsError()
    }
    if (assigneeIds !== undefined) {
      const validMembers = await transaction.workspaceMember.findMany({
        where: { workspaceId: project.workspaceId, userId: { in: assigneeIds } },
        select: { userId: true },
      })
      if (validMembers.length !== assigneeIds.length) throw new InvalidTaskAssigneesError()
    }
    const cas = await transaction.task.updateMany({
      where: {
        id: taskId,
        version,
        project: { workspace: { members: { some: { userId } } } },
      },
      data: { ...changesToApply, version: { increment: 1 } },
    })
    if (cas.count !== 1) throw new TaskVersionConflictError()

    if (labelIds !== undefined) {
      await transaction.taskLabel.deleteMany({ where: { taskId } })
      if (labelIds.length) await transaction.taskLabel.createMany({ data: labelIds.map(labelId => ({ taskId, labelId })) })
    }

    if (assigneeIds !== undefined) {
      await transaction.taskAssignee.deleteMany({ where: { taskId } })
      if (assigneeIds.length) await transaction.taskAssignee.createMany({ data: assigneeIds.map(assigneeId => ({ taskId, userId: assigneeId })) })
    }

    const updatedTask = await transaction.task.findUniqueOrThrow({
      where: { id: taskId },
      select: taskFields,
    })

    const changes: Record<
      string,
      { from: string | null; to: string | null }
    > = {}
    const recipients = new Set<string>()
    const assignedRecipients = new Set<string>()

    for (const field of Object.keys(changesToApply)) {
      const oldValue = (existingTask as unknown as Record<string, unknown>)[field]
      const newValue = (updatedTask as unknown as Record<string, unknown>)[field]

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

    if (labelIds !== undefined) {
      const before = new Set(existingTask.labels.map(({ labelId }) => labelId))
      const after = new Set(labelIds)
      const addedLabelIds = labelIds.filter(id => !before.has(id))
      const removedLabelIds = [...before].filter(id => !after.has(id))
      if (addedLabelIds.length || removedLabelIds.length) {
        await transaction.taskActivity.create({
          data: { taskId, projectId: existingTask.projectId, actorId: userId, type: 'LABELS_CHANGED', details: { addedLabelIds, removedLabelIds } },
        })
      }
    }

    if (assigneeIds !== undefined) {
      const before = new Set(existingTask.assignees.map(({ userId: id }) => id))
      const after = new Set(assigneeIds)
      const addedUserIds = assigneeIds.filter(id => !before.has(id))
      const removedUserIds = [...before].filter(id => !after.has(id))
      if (addedUserIds.length || removedUserIds.length) {
        await transaction.taskActivity.create({
          data: { taskId, projectId: existingTask.projectId, actorId: userId, type: 'ASSIGNEES_CHANGED', details: { addedUserIds, removedUserIds } },
        })
      }
    }

    if (assigneeIds !== undefined) {
      const priorIds = new Set(existingTask.assignees.map(({ userId }) => userId))
      for (const assigneeId of assigneeIds) {
        if (assigneeId !== userId && !priorIds.has(assigneeId)) assignedRecipients.add(assigneeId)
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

    if (assignedRecipients.size > 0) {
      await transaction.notification.createMany({
        data: Array.from(assignedRecipients).map(recipientId => ({
          type: 'TASK_ASSIGNED',
          message: `You were assigned to "${updatedTask.title}"`,
          recipientId,
          actorId: userId,
          taskId,
        })),
      })
    }

    return {
      task: formatTask(updatedTask),
      notificationRecipients: Array.from(new Set([...recipients, ...assignedRecipients])),
    }
  })

 if (updatedTask) {
  await emitTaskChanged(
    updatedTask.task.projectId,
    updatedTask.task.id,
    'updated',
  )

  for (const recipientId of updatedTask.notificationRecipients) {
    emitNotificationChanged(recipientId, 'created')
  }
}

return updatedTask?.task ?? null
}


export async function deleteTask(taskId: string, userId: string, version: number) {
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
        version: true,
        projectId: true,
        title: true,
      },
    })

    if (!existingTask) {
      return null
    }

    if (existingTask.version !== version) throw new TaskVersionConflictError()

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

    const deleted = await transaction.task.deleteMany({
      where: {
        id: taskId,
        version,
        project: { workspace: { members: { some: { userId } } } },
      },
    })
    if (deleted.count !== 1) throw new TaskVersionConflictError()

    return { projectId: existingTask.projectId }
  })

  if (!deletedTask) {
    return false
  }

  await emitTaskChanged(deletedTask.projectId, taskId, 'deleted')
  return true
}
