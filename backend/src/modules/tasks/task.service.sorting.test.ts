import { beforeEach, describe, expect, it, vi } from 'vitest'

const prismaMock = vi.hoisted(() => {
  const projectFindFirst = vi.fn()
  const taskFindMany = vi.fn()
  const taskCount = vi.fn()

  return {
    projectFindFirst,
    taskFindMany,
    taskCount,
    transaction: vi.fn((queries: Promise<unknown>[]) => Promise.all(queries)),
  }
})

vi.mock('../../config/prisma.js', () => ({
  prisma: {
    project: { findFirst: prismaMock.projectFindFirst },
    task: {
      findMany: prismaMock.taskFindMany,
      count: prismaMock.taskCount,
    },
    $transaction: prismaMock.transaction,
  },
}))

import { listTasksForProject, listTasksPaginated } from './task.service.js'
import type { ListTasksQuery } from './task.schemas.js'

const sortCases: Array<{
  sortBy: ListTasksQuery['sortBy']
  order: ListTasksQuery['order']
}> = (['createdAt', 'updatedAt', 'dueDate', 'title', 'priority'] as const)
  .flatMap((sortBy) =>
    (['asc', 'desc'] as const).map((order) => ({ sortBy, order })),
  )

describe('listTasksPaginated', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    prismaMock.projectFindFirst.mockResolvedValue({ id: 'project-id' })
    prismaMock.taskFindMany.mockResolvedValue([])
    prismaMock.taskCount.mockResolvedValue(0)
  })

  it.each(sortCases)(
    'forwards $sortBy $order to Prisma while preserving the requested page',
    async ({ sortBy, order }) => {
      await listTasksPaginated('project-id', 'user-id', {
        page: 2,
        limit: 10,
        sortBy,
        order,
        search: '',
      })

      expect(prismaMock.taskFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { [sortBy]: order },
          skip: 10,
          take: 10,
        }),
      )
    },
  )

  it('returns pagination metadata with the task results', async () => {
    prismaMock.taskFindMany.mockResolvedValue([
      {
        id: 'task-1',
        title: 'Task 1',
        labels: [],
        assignees: [],
      },
    ])
    prismaMock.taskCount.mockResolvedValue(25)

    const result = await listTasksPaginated('project-id', 'user-id', {
      page: 2,
      limit: 10,
      sortBy: 'createdAt',
      order: 'desc',
      search: '',
    })

    expect(result).toEqual({
      tasks: [
        expect.objectContaining({
          id: 'task-1',
          title: 'Task 1',
        }),
      ],
      pagination: {
        page: 2,
        limit: 10,
        total: 25,
        totalPages: 3,
        hasNextPage: true,
        hasPreviousPage: true,
      },
    })
  })

  it('returns an empty page when no tasks exist on the requested page', async () => {
    prismaMock.taskFindMany.mockResolvedValue([])
    prismaMock.taskCount.mockResolvedValue(5)

    const result = await listTasksPaginated('project-id', 'user-id', {
      page: 3,
      limit: 10,
      sortBy: 'createdAt',
      order: 'desc',
      search: '',
    })

    expect(result).toEqual({
      tasks: [],
      pagination: {
        page: 3,
        limit: 10,
        total: 5,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: true,
      },
    })
  })

  it('returns null when the user cannot access the project', async () => {
    prismaMock.projectFindFirst.mockResolvedValue(null)

    const result = await listTasksPaginated('project-id', 'user-id', {
      page: 1,
      limit: 10,
      sortBy: 'createdAt',
      order: 'desc',
      search: '',
    })

    expect(result).toBeNull()
    expect(prismaMock.taskFindMany).not.toHaveBeenCalled()
    expect(prismaMock.taskCount).not.toHaveBeenCalled()
  })

  it('applies status, priority, and due-date filters to both database queries', async () => {
    const query = {
      page: 1,
      limit: 10,
      sortBy: 'createdAt',
      order: 'desc',
      search: '',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      dueDate: 'WITH_DUE_DATE',
    } satisfies ListTasksQuery

    await listTasksPaginated('project-id', 'user-id', query)

    const expectedWhere = {
      projectId: 'project-id',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      dueDate: { not: null },
    }

    expect(prismaMock.taskFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining(expectedWhere),
      }),
    )
    expect(prismaMock.taskCount).toHaveBeenCalledWith({
      where: expect.objectContaining(expectedWhere),
    })
  })

  it('applies search to task title and description', async () => {
    await listTasksPaginated('project-id', 'user-id', {
      page: 1,
      limit: 10,
      sortBy: 'createdAt',
      order: 'desc',
      search: 'authentication',
    })

    expect(prismaMock.taskFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          OR: [
            {
              title: {
                contains: 'authentication',
                mode: 'insensitive',
              },
            },
            {
              description: {
                contains: 'authentication',
                mode: 'insensitive',
              },
            },
          ],
        }),
      }),
    )
  })

  it('filters tasks without a due date', async () => {
    await listTasksPaginated('project-id', 'user-id', {
      page: 1,
      limit: 10,
      sortBy: 'createdAt',
      order: 'desc',
      search: '',
      dueDate: 'WITHOUT_DUE_DATE',
    })

    expect(prismaMock.taskFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          projectId: 'project-id',
          dueDate: null,
        }),
      }),
    )
  })
})

describe('listTasksForProject', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    prismaMock.projectFindFirst.mockResolvedValue({ id: 'project-id' })
    prismaMock.taskFindMany.mockResolvedValue([])
  })

  it('selects and returns sprintId with project tasks', async () => {
    prismaMock.taskFindMany.mockResolvedValue([
      {
        id: 'task-1',
        title: 'Assigned task',
        sprintId: 'sprint-1',
        labels: [],
        assignees: [],
      },
    ])

    const result = await listTasksForProject('project-id', 'user-id')

    expect(prismaMock.taskFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.objectContaining({ sprintId: true }),
      }),
    )
    expect(result).toEqual([
      expect.objectContaining({ id: 'task-1', sprintId: 'sprint-1' }),
    ])
  })
})
