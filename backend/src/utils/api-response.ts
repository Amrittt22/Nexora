import type { Response } from 'express'

type SuccessPayload = Record<string, unknown>

export function sendSuccess(
  response: Response,
  statusCode: number,
  data: SuccessPayload = {},
) {
  return response.status(statusCode).json({
    ...data,
    success: true,
  })
}

export function sendError(
  response: Response,
  statusCode: number,
  message: string,
  code?: string,
) {
  return response.status(statusCode).json({
    success: false,
    ...(code ? { code } : {}),
    message,
  })
}
