import { Router } from 'express'
import { requireAuth } from '../middleware/auth.middleware.js'
import { validateBody } from '../middleware/validate.middleware.js'
import {
  sendError,
  sendSuccess,
} from '../utils/api-response.js'
import { emitSprintChanged } from '../config/realtime.js'

import {
  createSprintForProject,
  listSprintsForProject,
  getSprint,
  updateSprint,
  deleteSprint,
  startSprint,
  completeSprint,
  setSprintTasks,
  removeTaskFromSprint,
} from '../modules/sprints/sprint.service.js'

import {
  createSprintSchema,
  updateSprintSchema,
  listSprintsQuerySchema,
  setSprintTasksSchema,
  removeSprintTaskSchema,
} from '../modules/sprints/sprint.schemas.js'
import { TaskVersionConflictError } from '../modules/tasks/task.shared.js'

const sprintRouter = Router({ mergeParams: true })

// List sprints for a project.
sprintRouter.get('/', requireAuth, async (request, response) => {
  const projectId = request.params.projectId

  if (typeof projectId !== 'string') {
    sendError(response, 400, 'A valid project ID is required')
    return
  }

  const queryResult = listSprintsQuerySchema.safeParse(request.query)

  if (!queryResult.success) {
    sendError(response, 400, 'Invalid sprint query parameters')
    return
  }

  try {
    const sprints = await listSprintsForProject(
      projectId,
      response.locals.authUser.id,
      queryResult.data,
    )

    if (!sprints) {
      sendError(response, 403, 'You cannot access this project')
      return
    }

    sendSuccess(response, 200, { sprints })
  } catch (error) {
    console.error('Sprint listing failed:', error)
    sendError(response, 500, 'Unable to load sprints')
  }
})

// Create a sprint.
sprintRouter.post(
  '/',
  requireAuth,
  validateBody(createSprintSchema),
  async (request, response) => {
    const projectId = request.params.projectId

    if (typeof projectId !== 'string') {
      sendError(response, 400, 'A valid project ID is required')
      return
    }

    try {
      const sprint = await createSprintForProject(
        projectId,
        response.locals.authUser.id,
        request.body,
      )

      if (!sprint) {
        sendError(response, 403, 'You cannot access this project')
        return
      }

      void emitSprintChanged(projectId, sprint.id, 'created')

      sendSuccess(response, 201, { sprint })
    } catch (error) {
      console.error('Sprint creation failed:', error)
      sendError(response, 500, 'Unable to create sprint')
    }
  },
)

// Get one sprint and its tasks.
sprintRouter.get('/:sprintId', requireAuth, async (request, response) => {
  const sprintId = request.params.sprintId

  if (typeof sprintId !== 'string') {
    sendError(response, 400, 'A valid sprint ID is required')
    return
  }

  try {
    const sprint = await getSprint(
      sprintId,
      response.locals.authUser.id,
    )

    if (!sprint) {
      sendError(response, 404, 'Sprint not found')
      return
    }

    sendSuccess(response, 200, { sprint })
  } catch (error) {
    console.error('Sprint retrieval failed:', error)
    sendError(response, 500, 'Unable to load sprint')
  }
})

// Update sprint details.
sprintRouter.patch(
  '/:sprintId',
  requireAuth,
  validateBody(updateSprintSchema),
  async (request, response) => {
    const sprintId = request.params.sprintId

    if (typeof sprintId !== 'string') {
      sendError(response, 400, 'A valid sprint ID is required')
      return
    }

    try {
      const sprint = await updateSprint(
        sprintId,
        response.locals.authUser.id,
        request.body,
      )

      if (!sprint) {
        sendError(response, 404, 'Sprint not found')
        return
      }

      void emitSprintChanged(sprint.projectId, sprint.id, 'updated')

      sendSuccess(response, 200, { sprint })
    } catch (error) {
      if (error instanceof Error) {
        sendError(response, 400, error.message)
        return
      }

      sendError(response, 500, 'Unable to update sprint')
    }
  },
)

// Delete a sprint. Its tasks remain in the project backlog.
sprintRouter.delete('/:sprintId', requireAuth, async (request, response) => {
  const sprintId = request.params.sprintId

  if (typeof sprintId !== 'string') {
    sendError(response, 400, 'A valid sprint ID is required')
    return
  }

  try {
    const deleted = await deleteSprint(
      sprintId,
      response.locals.authUser.id,
    )

    if (!deleted) {
      sendError(response, 404, 'Sprint not found')
      return
    }

    const projectId = request.params.projectId
    if (typeof projectId === 'string') {
      void emitSprintChanged(projectId, sprintId, 'deleted')
    }

    sendSuccess(response, 200, { message: 'Sprint deleted successfully' })
  } catch (error) {
    console.error('Sprint deletion failed:', error)
    sendError(response, 500, 'Unable to delete sprint')
  }
})

// Start a planned sprint.
sprintRouter.patch('/:sprintId/start', requireAuth, async (request, response) => {
  const sprintId = request.params.sprintId

  if (typeof sprintId !== 'string') {
    sendError(response, 400, 'A valid sprint ID is required')
    return
  }

  try {
    const sprint = await startSprint(
      sprintId,
      response.locals.authUser.id,
    )

    if (!sprint) {
      sendError(response, 404, 'Sprint not found')
      return
    }

    void emitSprintChanged(sprint.projectId, sprint.id, 'started')

    sendSuccess(response, 200, { sprint })
  } catch (error) {
    sendError(
      response,
      400,
      error instanceof Error ? error.message : 'Unable to start sprint',
    )
  }
})

// Complete an active sprint.
sprintRouter.patch(
  '/:sprintId/complete',
  requireAuth,
  async (request, response) => {
    const sprintId = request.params.sprintId

    if (typeof sprintId !== 'string') {
      sendError(response, 400, 'A valid sprint ID is required')
      return
    }

    try {
      const sprint = await completeSprint(
        sprintId,
        response.locals.authUser.id,
      )

      if (!sprint) {
        sendError(response, 404, 'Sprint not found')
        return
      }

      void emitSprintChanged(sprint.projectId, sprint.id, 'completed')

      sendSuccess(response, 200, { sprint })
    } catch (error) {
      if (error instanceof TaskVersionConflictError) {
        sendError(response, 409, error.message, error.code)
        return
      }
      sendError(
        response,
        400,
        error instanceof Error
          ? error.message
          : 'Unable to complete sprint',
      )
    }
  },
)

// Assign tasks to a sprint.
sprintRouter.put(
  '/:sprintId/tasks',
  requireAuth,
  validateBody(setSprintTasksSchema),
  async (request, response) => {
    const sprintId = request.params.sprintId

    if (typeof sprintId !== 'string') {
      sendError(response, 400, 'A valid sprint ID is required')
      return
    }

    try {
      const sprint = await setSprintTasks(
        sprintId,
        response.locals.authUser.id,
        request.body,
      )

      if (!sprint) {
        sendError(response, 404, 'Sprint not found')
        return
      }

      void emitSprintChanged(sprint.projectId, sprint.id, 'tasks_assigned')

      sendSuccess(response, 200, { sprint })
    } catch (error) {
      if (error instanceof TaskVersionConflictError) {
        sendError(response, 409, error.message, error.code)
        return
      }
      sendError(
        response,
        400,
        error instanceof Error
          ? error.message
          : 'Unable to assign tasks',
      )
    }
  },
)

// Remove a task from a sprint.
sprintRouter.delete(
  '/:sprintId/tasks/:taskId',
  requireAuth,
  validateBody(removeSprintTaskSchema),
  async (request, response) => {
    const { sprintId, taskId } = request.params

    if (
      typeof sprintId !== 'string' ||
      typeof taskId !== 'string'
    ) {
      sendError(response, 400, 'Valid sprint and task IDs are required')
      return
    }

    try {
      const removed = await removeTaskFromSprint(
        sprintId,
        taskId,
        response.locals.authUser.id,
        request.body.version,
      )

      if (removed === null) {
        sendError(response, 404, 'Sprint not found')
        return
      }

      if (!removed) {
        sendError(response, 404, 'Task not found in this sprint')
        return
      }

      const projectId = request.params.projectId
      if (typeof projectId === 'string') {
        void emitSprintChanged(projectId, sprintId, 'task_removed')
      }

      sendSuccess(response, 200, {
        message: 'Task removed from sprint successfully',
      })
    } catch (error) {
      if (error instanceof TaskVersionConflictError) {
        sendError(response, 409, error.message, error.code)
        return
      }
      console.error('Task removal from sprint failed:', error)
      sendError(response, 500, 'Unable to remove task from sprint')
    }
  },
)

export default sprintRouter
