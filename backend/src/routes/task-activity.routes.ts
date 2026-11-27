
import { Router } from 'express'
import { requireAuth } from '../middleware/auth.middleware.js'
import { getTaskActivity } from '../modules/tasks/task-activity.service.js'
import {
  sendError,
  sendSuccess,
} from '../utils/api-response.js'

const taskActivityRouter = Router()

taskActivityRouter.get(
  '/:taskId/activity',
  requireAuth,
  async (request, response) => {
    const taskId = request.params.taskId

    if (typeof taskId !== 'string') {
      sendError(response, 400, 'A valid task ID is required')
      return
    }

    try {
      const activities = await getTaskActivity(
        taskId,
        response.locals.authUser.id,
      )

      if (!activities) {
        sendError(response, 404, 'Task not found')
        return
      }

      sendSuccess(response, 200, { activities })
    } catch (error) {
      console.error('Task activity lookup failed:', error)
      sendError(response, 500, 'Unable to load task activity')
    }
  },
)

export default taskActivityRouter
