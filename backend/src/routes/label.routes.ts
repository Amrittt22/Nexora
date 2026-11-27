
import { Router } from 'express'
import { requireAuth } from '../middleware/auth.middleware.js'
import {
  createLabelForWorkspace,
  listLabelsForWorkspace,
} from '../modules/labels/label.service.js'
import { createLabelSchema } from '../modules/labels/label.schema.js'
import { validateBody } from '../middleware/validate.middleware.js'
import {
  sendError,
  sendSuccess,
} from '../utils/api-response.js'

const labelRouter = Router({ mergeParams: true })

labelRouter.get('/', requireAuth, async (request, response) => {
  const workspaceId = request.params.workspaceId

  if (typeof workspaceId !== 'string') {
    sendError(response, 400, 'A valid workspace ID is required')
    return
  }

  try {
    const labels = await listLabelsForWorkspace(
      workspaceId,
      response.locals.authUser.id,
    )

    if (!labels) {
      sendError(
        response,
        403,
        'You are not a member of this workspace',
      )
      return
    }

    sendSuccess(response, 200, { labels })
  } catch (error) {
    console.error('Label listing failed:', error)
    sendError(response, 500, 'Unable to load labels')
  }
})

labelRouter.post(
  '/',
  requireAuth,
  validateBody(createLabelSchema),
  async (request, response) => {
    const workspaceId = request.params.workspaceId

    if (typeof workspaceId !== 'string') {
      sendError(response, 400, 'A valid workspace ID is required')
      return
    }

    try {
      const label = await createLabelForWorkspace(
        workspaceId,
        response.locals.authUser.id,
        request.body,
      )

      if (!label) {
        sendError(
          response,
          403,
          'You are not a member of this workspace',
        )
        return
      }

      sendSuccess(response, 201, { label })
    } catch (error) {
      console.error('Label creation failed:', error)
      sendError(response, 500, 'Unable to create label')
    }
  },
)

export default labelRouter
