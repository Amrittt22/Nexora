
import { Router } from 'express'
import { requireAuth } from '../middleware/auth.middleware.js'
import {
  createComment,
  deleteComment,
  listCommentsForTask,
  updateComment,
} from '../modules/tasks/comment.service.js'
import { validateBody } from '../middleware/validate.middleware.js'
import {
  createCommentSchema,
  updateCommentSchema,
} from '../modules/tasks/comment.schemas.js'
import {
  sendError,
  sendSuccess,
} from '../utils/api-response.js'

const commentRouter = Router()

// GET /api/v1/tasks/:taskId/comments
commentRouter.get(
  '/tasks/:taskId/comments',
  requireAuth,
  async (request, response) => {
    const taskId = request.params.taskId

    if (typeof taskId !== 'string') {
      sendError(response, 400, 'A valid task ID is required')
      return
    }

    try {
      const comments = await listCommentsForTask(
        taskId,
        response.locals.authUser.id,
      )

      if (!comments) {
        sendError(response, 403, 'You cannot access this task')
        return
      }

      sendSuccess(response, 200, { comments })
    } catch (error) {
      console.error('Comment listing failed:', error)
      sendError(response, 500, 'Unable to load comments')
    }
  },
)

// POST /api/v1/tasks/:taskId/comments
commentRouter.post(
  '/tasks/:taskId/comments',
  requireAuth,
  validateBody(createCommentSchema),
  async (request, response) => {
    const taskId = request.params.taskId

    if (typeof taskId !== 'string') {
      sendError(response, 400, 'A valid task ID is required')
      return
    }

    try {
      const comment = await createComment(
        taskId,
        response.locals.authUser.id,
        request.body,
      )

      if (!comment) {
        sendError(response, 403, 'You cannot access this task')
        return
      }

      sendSuccess(response, 201, { comment })
    } catch (error) {
      console.error('Comment creation failed:', error)
      sendError(response, 500, 'Unable to create comment')
    }
  },
)

// PATCH /api/v1/comments/:commentId
commentRouter.patch(
  '/comments/:commentId',
  requireAuth,
  validateBody(updateCommentSchema),
  async (request, response) => {
    const commentId = request.params.commentId

    if (typeof commentId !== 'string') {
      sendError(response, 400, 'A valid comment ID is required')
      return
    }

    try {
      const comment = await updateComment(
        commentId,
        response.locals.authUser.id,
        request.body,
      )

      if (!comment) {
        sendError(
          response,
          404,
          'Comment not found or you cannot edit it',
        )
        return
      }

      sendSuccess(response, 200, { comment })
    } catch (error) {
      console.error('Comment update failed:', error)
      sendError(response, 500, 'Unable to update comment')
    }
  },
)

// DELETE /api/v1/comments/:commentId
commentRouter.delete(
  '/comments/:commentId',
  requireAuth,
  async (request, response) => {
    const commentId = request.params.commentId

    if (typeof commentId !== 'string') {
      sendError(response, 400, 'A valid comment ID is required')
      return
    }

    try {
      const deleted = await deleteComment(
        commentId,
        response.locals.authUser.id,
      )

      if (!deleted) {
        sendError(
          response,
          404,
          'Comment not found or you cannot delete it',
        )
        return
      }

      sendSuccess(response, 200, {
        message: 'Comment deleted successfully',
      })
    } catch (error) {
      console.error('Comment deletion failed:', error)
      sendError(response, 500, 'Unable to delete comment')
    }
  },
)

export default commentRouter
