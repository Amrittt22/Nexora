import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../config/prisma.js'
import { requireAuth } from '../middleware/auth.middleware.js'
import {
  sendError,
  sendSuccess,
} from '../utils/api-response.js'

const authRouter = Router()

const avatarPathSchema = z.object({
  avatarPath: z.string().min(1).max(255),
})

// GET current user profile
authRouter.get('/me', requireAuth, async (_request, response) => {
  try {
    const authUser = response.locals.authUser

    const user = await prisma.user.findUnique({
      where: {
        id: authUser.id,
      },
      select: {
        id: true,
        email: true,
        displayName: true,
        avatarPath: true,
      },
    })

    if (!user) {
      sendError(response, 404, 'User profile not found')
      return
    }

    sendSuccess(response, 200, { user })
  } catch (error) {
    console.error('Failed to fetch user profile:', error)
    sendError(response, 500, 'Unable to fetch user profile')
  }
})

// PATCH avatar path
authRouter.patch('/avatar', requireAuth, async (request, response) => {
  try {
    const authUser = response.locals.authUser
    const result = avatarPathSchema.safeParse(request.body)

    if (!result.success) {
      sendError(response, 400, 'Invalid avatar path')
      return
    }

    const { avatarPath } = result.data
    const allowedPath = new RegExp(
      `^${authUser.id}/[a-f0-9-]{36}\\.(jpg|jpeg|png|webp)$`,
      'i',
    )

    if (!allowedPath.test(avatarPath)) {
      sendError(response, 400, 'Invalid avatar path')
      return
    }

    const user = await prisma.user.update({
      where: {
        id: authUser.id,
      },
      data: {
        avatarPath,
      },
      select: {
        id: true,
        email: true,
        displayName: true,
        avatarPath: true,
      },
    })

    sendSuccess(response, 200, { user })
  } catch (error) {
    console.error('Failed to update avatar:', error)
    sendError(response, 500, 'Unable to update avatar')
  }
})

// DELETE avatar path
authRouter.delete('/avatar', requireAuth, async (_request, response) => {
  try {
    const authUser = response.locals.authUser

    const user = await prisma.user.update({
      where: {
        id: authUser.id,
      },
      data: {
        avatarPath: null,
      },
      select: {
        id: true,
        email: true,
        displayName: true,
        avatarPath: true,
      },
    })

    sendSuccess(response, 200, { user })
  } catch (error) {
    console.error('Failed to remove avatar:', error)
    sendError(response, 500, 'Unable to remove avatar')
  }
})

export default authRouter
