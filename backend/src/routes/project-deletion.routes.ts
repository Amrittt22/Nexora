import { Router } from 'express'
import { emitProjectChanged } from '../config/realtime.js'
import {
  deleteProjectForUser,
  ProjectDeletionPermissionError,
} from '../modules/projects/project.service.js'
import { requireAuth } from '../middleware/auth.middleware.js'
import { sendError, sendSuccess } from '../utils/api-response.js'

const projectDeletionRouter = Router()

projectDeletionRouter.delete('/:projectId', requireAuth, async (request, response) => {
  const projectId = request.params.projectId

  if (typeof projectId !== 'string' || !projectId) {
    sendError(response, 400, 'A valid project ID is required')
    return
  }

  try {
    const deletedProject = await deleteProjectForUser(
      projectId,
      response.locals.authUser.id,
    )

    if (!deletedProject) {
      sendError(response, 404, 'Project not found')
      return
    }

    void emitProjectChanged(
      deletedProject.workspaceId,
      deletedProject.id,
      'deleted',
    )

    sendSuccess(response, 200, {
      message: 'Project deleted successfully',
      projectId: deletedProject.id,
    })
  } catch (error) {
    if (error instanceof ProjectDeletionPermissionError) {
      sendError(response, 403, error.message)
      return
    }

    console.error('Project deletion failed:', error)
    sendError(response, 500, 'Unable to delete project')
  }
})

export default projectDeletionRouter
