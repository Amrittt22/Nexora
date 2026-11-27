import { Router } from 'express'
import { requireAuth } from '../middleware/auth.middleware.js'
import {
  createTaskForProject,
  listTasksForProject,
} from '../modules/tasks/task.service.js'
import { createTaskSchema } from '../modules/tasks/task.schemas.js'
import { validateBody } from '../middleware/validate.middleware.js'
import {
  sendError,
  sendSuccess,
} from '../utils/api-response.js'

const taskRouter = Router({ mergeParams: true })

taskRouter.get('/', requireAuth, async (request, response) => {
  const projectId = request.params.projectId

  if (typeof projectId !== 'string') {
    sendError(response, 400, 'A valid project ID is required')
    return
  }

  try {
    const tasks = await listTasksForProject(
      projectId,
      response.locals.authUser.id,
    )

    if (!tasks) {
      sendError(response, 403, 'You cannot access this project')
      return
    }

    sendSuccess(response, 200, { tasks })
  } catch (error) {
    console.error('Task listing failed:', error)
    sendError(response, 500, 'Unable to load tasks')
  }
})

taskRouter.post(
  '/',
  requireAuth,
  validateBody(createTaskSchema),
  async (request, response) => {
    const projectId = request.params.projectId

    if (typeof projectId !== 'string') {
      sendError(response, 400, 'A valid project ID is required')
      return
    }

    try {
      const task = await createTaskForProject(
        projectId,
        response.locals.authUser.id,
        request.body,
      )

      if (!task) {
        sendError(response, 403, 'You cannot access this project')
        return
      }

      sendSuccess(response, 201, { task })
    } catch (error) {
      console.error('Task creation failed:', error)
      sendError(response, 500, 'Unable to create task')
    }
  },
)

export default taskRouter