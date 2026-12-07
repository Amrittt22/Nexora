
import { Router } from 'express'
import { requireAuth } from '../middleware/auth.middleware.js'
import {
  createProjectForWorkspace,
  listProjectsForWorkspace,
} from '../modules/projects/project.service.js'
import { createProjectSchema } from '../modules/projects/project.schemas.js'
import { validateBody } from '../middleware/validate.middleware.js'
import { emitProjectChanged } from '../config/realtime.js'
import {
  sendError,
  sendSuccess,
} from '../utils/api-response.js'

// The router is mounted below /workspaces/:workspaceId, so inherit that path parameter.
const projectRouter = Router({ mergeParams: true })

projectRouter.get('/', requireAuth, async (request, response) => {
  const workspaceId = request.params.workspaceId

  if (typeof workspaceId !== 'string') {
    sendError(response, 400, 'A valid workspace ID is required')
    return
  }

  try {
    const projects = await listProjectsForWorkspace(
      workspaceId,
      response.locals.authUser.id,
    )

    if (!projects) {
      sendError(
        response,
        403,
        'You are not a member of this workspace',
      )
      return
    }

    sendSuccess(response, 200, { projects })
  } catch (error) {
    console.error('Project listing failed:', error)
    sendError(response, 500, 'Unable to load projects')
  }
})

projectRouter.post(
  '/',
  requireAuth,
  validateBody(createProjectSchema),
  async (request, response) => {
    const workspaceId = request.params.workspaceId

    if (typeof workspaceId !== 'string') {
      sendError(response, 400, 'A valid workspace ID is required')
      return
    }

    try {
      const project = await createProjectForWorkspace(
        workspaceId,
        response.locals.authUser.id,
        request.body,
      )

      if (!project) {
        sendError(
          response,
          403,
          'You are not a member of this workspace',
        )
        return
      }

      void emitProjectChanged(workspaceId, project.id, 'created')

      sendSuccess(response, 201, { project })
    } catch (error) {
      console.error('Project creation failed:', error)
      sendError(response, 500, 'Unable to create project')
    }
  },
)

export default projectRouter
