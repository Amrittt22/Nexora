
import { Router } from 'express'
import { requireAuth } from '../middleware/auth.middleware.js'
import {
  deleteTask,
  updateTask,
} from '../modules/tasks/task.service.js'
import {
  setTaskAssignees,
  setTaskLabels,
} from '../modules/tasks/task-relations.service.js'
import {
  InvalidTaskAssigneesError,
  InvalidTaskLabelsError,
  TaskVersionConflictError,
} from '../modules/tasks/task.shared.js'
import {
  setTaskLabelsSchema,
  setTaskAssigneesSchema,
  updateTaskSchema,
  deleteTaskSchema,
} from '../modules/tasks/task.schemas.js'
import { validateBody } from '../middleware/validate.middleware.js'
import {
  sendError,
  sendSuccess,
} from '../utils/api-response.js'

const taskUpdateRouter = Router()

taskUpdateRouter.patch(
  '/:taskId',
  requireAuth,
  validateBody(updateTaskSchema),
  async (request, response) => {
    const taskId = request.params.taskId

    if (typeof taskId !== 'string') {
      sendError(response, 400, 'A valid task ID is required')
      return
    }

    try {
      const task = await updateTask(
        taskId,
        response.locals.authUser.id,
        request.body,
      )

      if (!task) {
        sendError(response, 403, 'You cannot access this task')
        return
      }

      sendSuccess(response, 200, { task })
    } catch (error) {
      if (error instanceof TaskVersionConflictError) {
        sendError(response, 409, error.message, error.code)
        return
      }
      if (error instanceof InvalidTaskLabelsError || error instanceof InvalidTaskAssigneesError) {
        sendError(response, 400, error.message)
        return
      }
      console.error('Task update failed:', error)
      sendError(response, 500, 'Unable to update task')
    }
  },
)

taskUpdateRouter.put(
  '/:taskId/labels',
  requireAuth,
  validateBody(setTaskLabelsSchema),
  async (request, response) => {
    const taskId = request.params.taskId

    if (typeof taskId !== 'string') {
      sendError(response, 400, 'A valid task ID is required')
      return
    }

    try {
      const task = await setTaskLabels(
        taskId,
        response.locals.authUser.id,
        request.body.labelIds,
        request.body.version,
      )

      if (!task) {
        sendError(response, 403, 'You cannot access this task')
        return
      }

      sendSuccess(response, 200, { task })
    } catch (error) {
      if (error instanceof TaskVersionConflictError) {
        sendError(response, 409, error.message, error.code)
        return
      }
      if (error instanceof InvalidTaskLabelsError) {
        sendError(response, 400, error.message)
        return
      }

      console.error('Task label update failed:', error)
      sendError(response, 500, 'Unable to update task labels')
    }
  },
)

taskUpdateRouter.put(
  '/:taskId/assignees',
  requireAuth,
  validateBody(setTaskAssigneesSchema),
  async (request, response) => {
    const taskId = request.params.taskId

    if (typeof taskId !== 'string') {
      sendError(response, 400, 'A valid task ID is required')
      return
    }

    try {
      const task = await setTaskAssignees(
        taskId,
        response.locals.authUser.id,
        request.body.userIds,
        request.body.version,
      )

      if (!task) {
        sendError(response, 403, 'You cannot access this task')
        return
      }

      sendSuccess(response, 200, { task })
    } catch (error) {
      if (error instanceof TaskVersionConflictError) {
        sendError(response, 409, error.message, error.code)
        return
      }
      if (error instanceof InvalidTaskAssigneesError) {
        sendError(response, 400, error.message)
        return
      }

      console.error('Task assignee update failed:', error)
      sendError(response, 500, 'Unable to update task assignees')
    }
  },
)

taskUpdateRouter.delete(
  '/:taskId',
  requireAuth,
  validateBody(deleteTaskSchema),
  async (request, response) => {
    const taskId = request.params.taskId

    if (typeof taskId !== 'string') {
      sendError(response, 400, 'A valid task ID is required')
      return
    }

    try {
      const deleted = await deleteTask(
        taskId,
        response.locals.authUser.id,
        request.body.version,
      )

      if (!deleted) {
        sendError(response, 403, 'You cannot access this task')
        return
      }

      sendSuccess(response, 200)
    } catch (error) {
      if (error instanceof TaskVersionConflictError) {
        sendError(response, 409, error.message, error.code)
        return
      }
      console.error('Task deletion failed:', error)
      sendError(response, 500, 'Unable to delete task')
    }
  },
)

export default taskUpdateRouter
