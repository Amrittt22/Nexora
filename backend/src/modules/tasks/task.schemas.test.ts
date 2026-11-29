import { describe, expect, it } from 'vitest'
import { listTasksQuerySchema } from './task.schemas.js'

describe('listTasksQuerySchema', () => {
  it('applies safe defaults and trims the search term', () => {
    expect(listTasksQuerySchema.parse({ search: '  release notes  ' })).toEqual({
      page: 1,
      limit: 10,
      sortBy: 'createdAt',
      order: 'desc',
      search: 'release notes',
    })
  })

  it.each([
    { page: '0' },
    { page: '1.5' },
    { limit: '101' },
    { sortBy: 'owner' },
    { order: 'sideways' },
    { status: 'BLOCKED' },
    { priority: 'URGENT' },
    { dueDate: 'OVERDUE' },
    { search: 'a'.repeat(201) },
  ])('rejects invalid query input %o', (query) => {
    expect(listTasksQuerySchema.safeParse(query).success).toBe(false)
  })

  it('accepts supported task filters and sorting values', () => {
    expect(
      listTasksQuerySchema.parse({
        page: '2',
        limit: '50',
        sortBy: 'dueDate',
        order: 'asc',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        dueDate: 'WITHOUT_DUE_DATE',
        search: 'fix',
      }),
    ).toEqual({
      page: 2,
      limit: 50,
      sortBy: 'dueDate',
      order: 'asc',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      dueDate: 'WITHOUT_DUE_DATE',
      search: 'fix',
    })
  })
})
