import { NotificationAuthenticationError } from './notification.errors.ts'

export type NotificationSession = {
  access_token?: string
  expires_at?: number
  user: { id: string }
}

export type NotificationAuthClient = {
  getSession: () => Promise<{
    data: { session: NotificationSession | null }
    error: Error | null
  }>
  refreshSession: () => Promise<{
    data: { session: NotificationSession | null }
    error: Error | null
  }>
}

export async function getNotificationAccessToken(
  auth: NotificationAuthClient,
  expectedUserId?: string,
  now = Date.now(),
) {
  let { data, error } = await auth.getSession()
  if (error) throw new Error(`Unable to verify your session: ${error.message}`)

  let session = data.session
  if (!session) throw new NotificationAuthenticationError()
  if (expectedUserId && session.user.id !== expectedUserId) {
    throw new DOMException('The signed-in account changed', 'AbortError')
  }

  const tokenExpiresSoon = session.expires_at !== undefined &&
    session.expires_at * 1000 <= now + 30_000
  if (!session.access_token || tokenExpiresSoon) {
    const refreshed = await auth.refreshSession()
    if (refreshed.error) {
      throw new Error(`Unable to refresh your session: ${refreshed.error.message}`)
    }
    session = refreshed.data.session
    if (!session) throw new NotificationAuthenticationError()
    if (expectedUserId && session.user.id !== expectedUserId) {
      throw new DOMException('The signed-in account changed', 'AbortError')
    }
  }

  if (!session.access_token) throw new NotificationAuthenticationError()
  return session.access_token
}
