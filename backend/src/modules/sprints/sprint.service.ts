
import { prisma } from '../../config/prisma.js'
import type {
  CreateSprintInput,
  UpdateSprintInput,
  ListSprintsQuery,
  SetSprintTasksInput,
} from './sprint.schemas.js'
import { TaskVersionConflictError } from '../tasks/task.shared.js'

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

async function canAccessSprint(sprintId: string, userId: string) {
  return prisma.sprint.findFirst({
    where: {
      id: sprintId,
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
      name: true,
      goal: true,
      startDate: true,
      endDate: true,
      status: true,
    },
  })
}

export async function listSprintsForProject(
  projectId: string,
  userId: string,
  query: ListSprintsQuery,
) {
  const project = await canAccessProject(projectId, userId)

  if (!project) return null

  return prisma.sprint.findMany({
    where: {
      projectId,
      ...(query.status ? { status: query.status } : {}),
    },
    orderBy: { startDate: 'desc' },
    include: {
      _count: {
        select: { tasks: true },
      },
    },
  })
}

export async function createSprintForProject(
  projectId: string,
  userId: string,
  input: CreateSprintInput,
) {
  const project = await canAccessProject(projectId, userId)

  if (!project) return null

  return prisma.sprint.create({
    data: {
      projectId,
      name: input.name,
      goal: input.goal || null,
      startDate: input.startDate,
      endDate: input.endDate,
    },
    include: {
      _count: {
        select: { tasks: true },
      },
    },
  })
}

export async function getSprint(
  sprintId: string,
  userId: string,
) {
  return prisma.sprint.findFirst({
    where: {
      id: sprintId,
      project: {
        workspace: {
          members: {
            some: { userId },
          },
        },
      },
    },
    include: {
      tasks: {
        select: {
          id: true,
          title: true,
          status: true,
          priority: true,
          dueDate: true,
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
        },
        orderBy: { createdAt: 'desc' },
      },
      _count: {
        select: { tasks: true },
      },
    },
  })
}

export async function updateSprint(
  sprintId: string,
  userId: string,
  input: UpdateSprintInput,
) {
  const sprint = await canAccessSprint(sprintId, userId)

  if (!sprint) return null

  const startDate = input.startDate ?? sprint.startDate
  const endDate = input.endDate ?? sprint.endDate

  if (endDate <= startDate) {
    throw new Error('Sprint end date must be after its start date')
  }

  return prisma.sprint.update({
    where: { id: sprintId },
    data: input,
    include: {
      _count: {
        select: { tasks: true },
      },
    },
  })
}

export async function deleteSprint(
  sprintId: string,
  userId: string,
) {
  const sprint = await canAccessSprint(sprintId, userId)

  if (!sprint) return false

  await prisma.$transaction(async transaction => {
    await transaction.task.updateMany({
      where: { sprintId },
      data: { sprintId: null, version: { increment: 1 } },
    })
    await transaction.sprint.delete({ where: { id: sprintId } })
  })

  return true
}

export async function startSprint(
  sprintId: string,
  userId: string,
) {
  const sprint = await canAccessSprint(sprintId, userId)

  if (!sprint) return null

  if (sprint.status !== 'PLANNED') {
    throw new Error('Only planned sprints can be started')
  }

  return prisma.sprint.update({
    where: { id: sprintId },
    data: { status: 'ACTIVE' },
  })
}

export async function completeSprint(
  sprintId: string,
  userId: string,
) {
  const sprint = await canAccessSprint(sprintId, userId)

  if (!sprint) return null

  if (sprint.status !== 'ACTIVE') {
    throw new Error('Only active sprints can be completed')
  }

  return prisma.sprint.update({
    where: { id: sprintId },
    data: { status: 'COMPLETED' },
  })
}

export async function setSprintTasks(
  sprintId: string,
  userId: string,
  input: SetSprintTasksInput,
) {
  return prisma.$transaction(async (transaction) => {
    const sprint = await transaction.sprint.findFirst({
      where: {
        id: sprintId,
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
      },
    })

    if (!sprint) return null

    const matchingTasks = await transaction.task.findMany({
      where: {
        id: { in: input.taskIds },
        projectId: sprint.projectId,
      },
      select: { id: true, version: true, sprintId: true },
    })

    if (matchingTasks.length !== input.taskIds.length) {
      throw new Error(
        'One or more tasks do not belong to this project',
      )
    }

    const alreadyAssigned = await transaction.task.findMany({
      where: {
        id: { in: input.taskIds },
        sprintId: { not: null },
        NOT: { sprintId },
      },
      select: { id: true },
    })

    if (alreadyAssigned.length > 0) {
      throw new Error(
        'One or more tasks already belong to another sprint',
      )
    }

    const changedTasks = matchingTasks.filter(task => task.sprintId !== sprintId)
    for (const task of changedTasks) {
      if (input.taskVersions[task.id] !== task.version) throw new TaskVersionConflictError()
      const updated = await transaction.task.updateMany({
        where: { id: task.id, version: task.version, projectId: sprint.projectId },
        data: { sprintId, version: { increment: 1 } },
      })
      if (updated.count !== 1) throw new TaskVersionConflictError()
    }

    return transaction.sprint.findUnique({
      where: { id: sprintId },
      include: {
        tasks: {
          select: {
            id: true,
            title: true,
            status: true,
            priority: true,
          },
        },
      },
    })
  })
}

export async function removeTaskFromSprint(
  sprintId: string,
  taskId: string,
  userId: string,
  version: number,
) {
  const sprint = await canAccessSprint(sprintId, userId)

  if (!sprint) return null

  return prisma.$transaction(async transaction => {
    const task = await transaction.task.findFirst({
      where: { id: taskId, projectId: sprint.projectId, sprintId },
      select: { version: true },
    })
    if (!task) return false
    if (task.version !== version) throw new TaskVersionConflictError()
    const result = await transaction.task.updateMany({
      where: { id: taskId, projectId: sprint.projectId, sprintId, version },
      data: { sprintId: null, version: { increment: 1 } },
    })
    if (result.count !== 1) throw new TaskVersionConflictError()
    return true
  })
}
