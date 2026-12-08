import { prisma } from '../../config/prisma.js'

export const taskFields = {
  id: true,
  title: true,
  description: true,
  status: true,
  priority: true,
  version: true,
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

export type TaskWithRelations = {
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

export function formatTask<T extends TaskWithRelations>(task: T) {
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

export class TaskVersionConflictError extends Error {
  readonly code = 'TASK_VERSION_CONFLICT'

  constructor() {
    super('This task was modified by another user. Reload the latest version before saving.')
    this.name = 'TaskVersionConflictError'
  }
}

export async function canAccessProject(projectId: string, userId: string) {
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
