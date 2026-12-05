import { Router } from 'express'
import { requireAuth } from '../middleware/auth.middleware.js'
import { validateBody } from '../middleware/validate.middleware.js'
import { createWorkspaceInviteSchema } from '../modules/workspaces/workspace-invite.schemas.js'
import {
  acceptWorkspaceInvite,
  createWorkspaceInvite,
  listWorkspaceInvites,
  revokeWorkspaceInvite,
  sendWorkspaceInviteEmail,
  WorkspaceInviteAcceptanceError,
  WorkspaceInviteAlreadyMemberError,
  WorkspaceInviteEmailError,
  WorkspaceInviteNotFoundError,
  WorkspaceInvitePermissionError,
  WorkspaceInviteRevocationError,
  WorkspaceInviteRolePermissionError,
} from '../modules/workspaces/workspace-invite.service.js'
import { sendError, sendSuccess } from '../utils/api-response.js'

const workspaceInviteRouter = Router()

workspaceInviteRouter.get(
  '/:workspaceId/invites',
  requireAuth,
  async (request, response) => {
    const workspaceId = request.params.workspaceId

    if (typeof workspaceId !== 'string') {
      sendError(response, 400, 'A valid workspace ID is required')
      return
    }

    try {
      const invites = await listWorkspaceInvites(
        workspaceId,
        response.locals.authUser.id,
      )

      sendSuccess(response, 200, { invites })
    } catch (error) {
      if (error instanceof WorkspaceInvitePermissionError) {
        sendError(response, 403, error.message)
        return
      }

      console.error('Workspace invitation listing failed:', error)
      sendError(response, 500, 'Unable to load workspace invitations')
    }
  },
)

workspaceInviteRouter.delete(
  '/:workspaceId/invites/:inviteId',
  requireAuth,
  async (request, response) => {
    const { workspaceId, inviteId } = request.params

    if (typeof workspaceId !== 'string' || typeof inviteId !== 'string') {
      sendError(
        response,
        400,
        'A valid workspace ID and invitation ID are required',
      )
      return
    }

    try {
      const invite = await revokeWorkspaceInvite(
        workspaceId,
        inviteId,
        response.locals.authUser.id,
      )

      sendSuccess(response, 200, { invite })
    } catch (error) {
      if (error instanceof WorkspaceInvitePermissionError) {
        sendError(response, 403, error.message)
        return
      }

      if (error instanceof WorkspaceInviteNotFoundError) {
        sendError(response, 404, error.message)
        return
      }

      if (error instanceof WorkspaceInviteRevocationError) {
        sendError(response, 400, error.message)
        return
      }

      console.error('Workspace invitation revocation failed:', error)
      sendError(response, 500, 'Unable to revoke workspace invitation')
    }
  },
)

workspaceInviteRouter.post(
  '/:workspaceId/invites',
  requireAuth,
  validateBody(createWorkspaceInviteSchema),
  async (request, response) => {
    const workspaceId = request.params.workspaceId

    if (typeof workspaceId !== 'string') {
      sendError(response, 400, 'A valid workspace ID is required')
      return
    }

    try {
      const invite = await createWorkspaceInvite(
        workspaceId,
        response.locals.authUser.id,
        request.body,
      )

      const delivery = await sendWorkspaceInviteEmail(invite)

      sendSuccess(response, 201, { invite, ...delivery })
    } catch (error) {
      if (error instanceof WorkspaceInvitePermissionError) {
        sendError(response, 403, error.message)
        return
      }

      if (error instanceof WorkspaceInviteRolePermissionError) {
        sendError(response, 403, error.message)
        return
      }

      if (error instanceof WorkspaceInviteAlreadyMemberError) {
        sendError(response, 400, error.message)
        return
      }

      if (error instanceof WorkspaceInviteEmailError) {
        sendError(
          response,
          502,
          `Invitation was saved, but the email could not be sent: ${error.message}`,
        )
        return
      }

      console.error('Workspace invitation creation failed:', error)
      sendError(response, 500, 'Unable to create workspace invitation')
    }
  },
)

workspaceInviteRouter.post(
  '/invites/:inviteId/accept',
  requireAuth,
  async (request, response) => {
    const inviteId = request.params.inviteId

    if (typeof inviteId !== 'string') {
      sendError(response, 400, 'A valid invitation ID is required')
      return
    }

    try {
      const workspace = await acceptWorkspaceInvite(
        inviteId,
        response.locals.authUser,
      )

      sendSuccess(response, 200, { workspace })
    } catch (error) {
      if (error instanceof WorkspaceInviteNotFoundError) {
        sendError(response, 404, error.message)
        return
      }

      if (error instanceof WorkspaceInviteAcceptanceError) {
        sendError(response, 400, error.message)
        return
      }

      console.error('Workspace invitation acceptance failed:', error)
      sendError(response, 500, 'Unable to accept workspace invitation')
    }
  },
)

export default workspaceInviteRouter
