import { describe, expect, it } from 'vitest'
import {
  createSprintSchema,
  updateSprintSchema,
  listSprintsQuerySchema,
  setSprintTasksSchema,
} from './sprint.schemas.js'

describe('createSprintSchema', () => {
  const validSprint = {
    name: 'Sprint 1',
    goal: 'Complete authentication',
    startDate: '2026-12-01T00:00:00.000Z',
    endDate: '2026-12-14T00:00:00.000Z',
  }

  it('accepts valid sprint data', () => {
    expect(createSprintSchema.safeParse(validSprint).success).toBe(true)
  })

  it('rejects an empty sprint name', () => {
    expect(
      createSprintSchema.safeParse({
        ...validSprint,
        name: ' ',
      }).success,
    ).toBe(false)
  })

  it('rejects an end date before the start date', () => {
    expect(
      createSprintSchema.safeParse({
        ...validSprint,
        endDate: '2026-11-30T00:00:00.000Z',
      }).success,
    ).toBe(false)
  })

  it('converts date strings into Date objects', () => {
    const result = createSprintSchema.parse(validSprint)

    expect(result.startDate).toBeInstanceOf(Date)
    expect(result.endDate).toBeInstanceOf(Date)
  })
})

describe('updateSprintSchema', () => {
  it('accepts partial updates', () => {
    expect(
      updateSprintSchema.safeParse({
        name: 'Updated Sprint',
      }).success,
    ).toBe(true)
  })

  it('accepts a nullable goal', () => {
    expect(
      updateSprintSchema.safeParse({
        goal: null,
      }).success,
    ).toBe(true)
  })

  it('rejects an empty update', () => {
    expect(updateSprintSchema.safeParse({}).success).toBe(false)
  })
})

describe('listSprintsQuerySchema', () => {
  it.each(['PLANNED', 'ACTIVE', 'COMPLETED'])(
    'accepts status %s',
    (status) => {
      expect(listSprintsQuerySchema.safeParse({ status }).success).toBe(true)
    },
  )

  it('rejects an invalid status', () => {
    expect(
      listSprintsQuerySchema.safeParse({ status: 'CANCELLED' }).success,
    ).toBe(false)
  })
})

describe('setSprintTasksSchema', () => {
  it('accepts an array of unique task IDs', () => {
    expect(
      setSprintTasksSchema.safeParse({
        taskIds: ['clxxxxxxxxxxxxxxxxxxxxxxxxx'],
        taskVersions: { clxxxxxxxxxxxxxxxxxxxxxxxxx: 1 },
      }).success,
    ).toBe(true)
  })

  it('rejects duplicate task IDs', () => {
    expect(
      setSprintTasksSchema.safeParse({
        taskIds: [
          'clxxxxxxxxxxxxxxxxxxxxxxxxx',
          'clxxxxxxxxxxxxxxxxxxxxxxxxx',
        ],
        taskVersions: { clxxxxxxxxxxxxxxxxxxxxxxxxx: 1 },
      }).success,
    ).toBe(false)
  })

  it('accepts an empty task list', () => {
    expect(
      setSprintTasksSchema.safeParse({ taskIds: [], taskVersions: {} }).success,
    ).toBe(true)
  })
})
