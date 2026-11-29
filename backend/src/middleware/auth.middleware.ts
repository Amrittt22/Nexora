import type { RequestHandler } from 'express'
import { supabase } from '../config/supabase.js'
import { sendError } from '../utils/api-response.js'

export function parseBearerToken(authorization: string | undefined) {
  const match = authorization?.match(/^Bearer ([^\s]+)$/i)
  return match?.[1]
}

export const requireAuth: RequestHandler = async (req, res, next) => {
  const token = parseBearerToken(req.get('authorization'))

  if (!token) {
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