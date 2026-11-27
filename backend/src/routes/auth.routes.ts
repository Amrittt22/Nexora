
import { Router } from 'express'
import { prisma } from '../config/prisma.js'
import { requireAuth } from '../middleware/auth.middleware.js'
import {
  sendError,
  sendSuccess,
} from '../utils/api-response.js'

const authRouter = Router()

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

export default authRouter
