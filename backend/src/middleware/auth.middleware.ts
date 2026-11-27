import type { RequestHandler } from 'express'
import { supabase } from '../config/supabase.js'
import { sendError } from '../utils/api-response.js'

export const requireAuth: RequestHandler = async (req, res, next) => {
  const authorization = req.get('authorization')
  const [scheme, token] = authorization?.split(' ') ?? []

  if (scheme?.toLowerCase() !== 'bearer' || !token) {
    sendError(res, 401, 'Authentication required')
    return
  }

  try {
    const { data, error } = await supabase.auth.getUser(token)

    if (error || !data.user) {
      sendError(res, 401, 'Invalid or expired access token')
      return
    }

    res.locals.authUser = data.user
    next()
  } catch {
    sendError(
      res,
      503,
      'Authentication service temporarily unavailable',
    )
  }
}