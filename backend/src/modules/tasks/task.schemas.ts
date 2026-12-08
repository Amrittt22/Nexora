import { z } from 'zod'

export const createTaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Task title must be at least 2 characters')
    .max(160, 'Task title must be 160 characters or fewer'),
  description: z
    .string()
    .trim()
    .max(2_000, 'Task description must be 2,000 characters or fewer')
    .optional(),
  status: z.enum(['TODO', 'IN_PROGRESS', 'DONE']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
  dueDate: z
    .string()
    .datetime({ offset: true, message: 'Due date must be a valid ISO date' })
    .transform((value) => new Date(value))
    .optional(),
  assigneeId: z.string().min(1).optional().nullable(),
  assigneeIds: z
    .array(z.string().min(1, 'Assignee IDs must not be empty'))
    .max(10, 'A task can have at most 10 assignees')
    .optional(),
})
export const updateTaskSchema = z
  .object({
    version: z.number().int().min(1),
    title: z
      .string()
      .trim()
      .min(2, 'Task title must be at least 2 characters')
      .max(160, 'Task title must be 160 characters or fewer')
      .optional(),
    description: z
      .string()
      .trim()
      .max(2_000, 'Task description must be 2,000 characters or fewer')
      .nullable()
      .optional(),
    status: z.enum(['TODO', 'IN_PROGRESS', 'DONE']).optional(),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
    dueDate: z
      .string()
      .datetime({ offset: true, message: 'Due date must be a valid ISO date' })
      .transform((value) => new Date(value))
      .nullable()
      .optional(),
    labelIds: z
      .array(z.string().cuid())
      .max(10, 'A task can have at most 10 labels')
      .refine(
        (labelIds) => new Set(labelIds).size === labelIds.length,
        'Labels must be unique',
      )
      .optional(),
    assigneeIds: z
      .array(z.string().min(1, 'Assignee IDs must not be empty'))
      .max(10, 'A task can have at most 10 assignees')
      .refine(
        (assigneeIds) => new Set(assigneeIds).size === assigneeIds.length,
        'Assignees must be unique',
      )
      .optional(),
  })
  .refine(
    ({ version: _version, ...changes }) =>
      Object.values(changes).some((value) => value !== undefined),
    'Send at least one field to update',
  )

export const setTaskLabelsSchema = z.object({
  version: z.number().int().min(1),
  labelIds: z
    .array(z.string().cuid())
    .max(10, 'A task can have at most 10 labels')
    .refine(
      (labelIds) => new Set(labelIds).size === labelIds.length,
      'Labels must be unique',
    ),
})

export const setTaskAssigneesSchema = z.object({
  version: z.number().int().min(1),
  userIds: z
    .array(z.string().min(1, 'Assignee IDs must not be empty'))
    .max(10, 'A task can have at most 10 assignees')
    .refine(
      (userIds) => new Set(userIds).size === userIds.length,
      'Assignees must be unique',
    ),
})

export const deleteTaskSchema = z.object({ version: z.number().int().min(1) })
export const listTasksQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  sortBy: z
    .enum(['createdAt', 'updatedAt', 'dueDate', 'title', 'priority'])
    .default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
  search: z.string().trim().max(200).default(''),
  status: z.enum(['TODO', 'IN_PROGRESS', 'DONE']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
  dueDate: z.enum(['WITH_DUE_DATE', 'WITHOUT_DUE_DATE']).optional(),
})

export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>

export type UpdateTaskInput = z.infer<typeof updateTaskSchema>

export type CreateTaskInput = z.infer<typeof createTaskSchema>
