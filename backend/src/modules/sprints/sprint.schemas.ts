
import { z } from 'zod'

const sprintDate = z
  .string()
  .datetime({
    offset: true,
    message: 'Date must be a valid ISO date',
  })
  .transform((value) => new Date(value))

export const createSprintSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Sprint name must be at least 2 characters')
      .max(100, 'Sprint name must be 100 characters or fewer'),
    goal: z.string().trim().max(500).optional(),
    startDate: sprintDate,
    endDate: sprintDate,
  })
  .refine(
    (data) => data.endDate > data.startDate,
    {
      message: 'Sprint end date must be after its start date',
      path: ['endDate'],
    },
  )

export const updateSprintSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2)
      .max(100)
      .optional(),
    goal: z.string().trim().max(500).nullable().optional(),
    startDate: sprintDate.optional(),
    endDate: sprintDate.optional(),
  })
  .refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    'Send at least one field to update',
  )

export const listSprintsQuerySchema = z.object({
  status: z.enum(['PLANNED', 'ACTIVE', 'COMPLETED']).optional(),
})

export const setSprintTasksSchema = z.object({
  taskIds: z
    .array(z.string().cuid())
    .refine(
      (ids) => new Set(ids).size === ids.length,
      'Task IDs must be unique',
    ),
  taskVersions: z.record(z.string().cuid(), z.number().int().min(1)),
})

export const removeSprintTaskSchema = z.object({ version: z.number().int().min(1) })

export type CreateSprintInput = z.infer<typeof createSprintSchema>
export type UpdateSprintInput = z.infer<typeof updateSprintSchema>
export type ListSprintsQuery = z.infer<typeof listSprintsQuerySchema>
export type SetSprintTasksInput = z.infer<typeof setSprintTasksSchema>
