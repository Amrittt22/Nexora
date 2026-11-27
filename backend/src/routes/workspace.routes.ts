
import { Router } from 'express'
import { requireAuth } from '../middleware/auth.middleware.js'
import {
  createWorkspace,
  listWorkspacesForUser,
  listWorkspaceMembers,
  updateWorkspaceMemberRole,
  removeWorkspaceMember,
  WorkspaceMemberNotFoundError,
  WorkspaceMemberPermissionError,
  WorkspaceOwnerProtectionError,
} from '../modules/workspaces/workspace.service.js'
import {
  createWorkspaceSchema,
  updateWorkspaceMemberRoleSchema,
} from '../modules/workspaces/workspace.schemas.js'
import { createWorkspaceInviteSchema } from '../modules/workspaces/workspace-invite.schemas.js'
import { validateBody } from '../middleware/validate.middleware.js'
import {
  acceptWorkspaceInvite,
  createWorkspaceInvite,
  sendWorkspaceInviteEmail,
  WorkspaceInviteAlreadyMemberError,
  WorkspaceInviteAcceptanceError,
  WorkspaceInviteEmailError,
  WorkspaceInviteNotFoundError,
  WorkspaceInvitePermissionError,
  WorkspaceInviteRolePermissionError,
  listWorkspaceInvites,
  revokeWorkspaceInvite,
  WorkspaceInviteRevocationError,
} from '../modules/workspaces/workspace-invite.service.js'
import {
  sendError,
  sendSuccess,
} from '../utils/api-response.js'

const workspaceRouter = Router()

workspaceRouter.get('/', requireAuth, async (_request, response) => {
  const authUser = response.locals.authUser

  try {
    const workspaces = await listWorkspacesForUser(authUser.id)
    sendSuccess(response, 200, { workspaces })
  } catch (error) {
    console.error('Workspace listing failed:', error)
    sendError(response, 500, 'Unable to load workspaces')
  }
})

workspaceRouter.post(
  '/',
  requireAuth,
  validateBody(createWorkspaceSchema),
  async (request, response) => {
    const authUser = response.locals.authUser

    if (!authUser.email) {
      sendError(response, 400, 'Your account needs an email address')
      return
    }

    try {
      const workspace = await createWorkspace(request.body, authUser)
      sendSuccess(response, 201, { workspace })
    } catch (error) {
      console.error('Workspace creation failed:', error)
      sendError(response, 500, 'Unable to create workspace')
    }
  },
)

workspaceRouter.get(
  '/:workspaceId/members',
  requireAuth,
  async (request, response) => {
    const workspaceId = request.params.workspaceId

    if (typeof workspaceId !== 'string') {
      sendError(response, 400, 'A valid workspace ID is required')
      return
    }

    try {
      const members = await listWorkspaceMembers(
        workspaceId,
        response.locals.authUser.id,
      )

      if (!members) {
        sendError(
          response,
          403,
          'You are not a member of this workspace',
        )
        return
      }

      sendSuccess(response, 200, { members })
    } catch (error) {
      console.error('Workspace member listing failed:', error)
      sendError(response, 500, 'Unable to load workspace members')
    }
  },
)

workspaceRouter.patch(
  '/:workspaceId/members/:userId',
  requireAuth,
  validateBody(updateWorkspaceMemberRoleSchema),
  async (request, response) => {
    const { workspaceId, userId } = request.params

    if (
      typeof workspaceId !== 'string' ||
      typeof userId !== 'string'
    ) {
      sendError(
        response,
        400,
        'A valid workspace ID and user ID are required',
      )
      return
    }

    try {
      const member = await updateWorkspaceMemberRole(
        workspaceId,
        userId,
        response.locals.authUser.id,
        request.body.role,
      )

      sendSuccess(response, 200, { member })
    } catch (error) {
      if (error instanceof WorkspaceMemberPermissionError) {
        sendError(response, 403, error.message)
        return
      }

      if (error instanceof WorkspaceOwnerProtectionError) {
        sendError(response, 403, error.message)
        return
      }

      if (error instanceof WorkspaceMemberNotFoundError) {
        sendError(response, 404, error.message)
        return
      }

      console.error('Workspace member role update failed:', error)
      sendError(response, 500, 'Unable to update workspace member role')
    }
  },
)

workspaceRouter.delete(
  '/:workspaceId/members/:userId',
  requireAuth,
  async (request, response) => {
    const { workspaceId, userId } = request.params

    if (
      typeof workspaceId !== 'string' ||
      typeof userId !== 'string'
    ) {
      sendError(
        response,
        400,
        'A valid workspace ID and user ID are required',
      )
      return
    }

    try {
      const removed = await removeWorkspaceMember(
        workspaceId,
        userId,
        response.locals.authUser.id,
      )

      sendSuccess(response, 200, { removed })
    } catch (error) {
      if (error instanceof WorkspaceMemberPermissionError) {
        sendError(response, 403, error.message)
        return
      }

      if (error instanceof WorkspaceOwnerProtectionError) {
        sendError(response, 403, error.message)
        return
      }

      if (error instanceof WorkspaceMemberNotFoundError) {
        sendError(response, 404, error.message)
        return
      }

      console.error('Workspace member removal failed:', error)
      sendError(response, 500, 'Unable to remove workspace member')
    }
  },
)

workspaceRouter.get(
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

workspaceRouter.delete(
  '/:workspaceId/invites/:inviteId',
  requireAuth,
  async (request, response) => {
    const { workspaceId, inviteId } = request.params

    if (
      typeof workspaceId !== 'string' ||
      typeof inviteId !== 'string'
    ) {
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

workspaceRouter.post(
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

workspaceRouter.post(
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

export default workspaceRouter
