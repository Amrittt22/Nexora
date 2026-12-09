
import { supabase } from '../lib/supabase'
import { getNotificationAccessToken } from './notificationSession'
import { authenticatedNotificationRequest } from './notificationHttp'

export type NotificationType =
  | 'TASK_ASSIGNED'
  | 'COMMENT_ADDED'
  | 'TASK_UPDATED'

export type Notification = {
  id: string
  type: NotificationType
  message: string
  isRead: boolean
  recipientId: string
  actorId: string | null
  taskId: string | null
  createdAt: string
  actor?: {
    id: string
    displayName: string | null
    email: string
  } | null
  task?: {
    id: string
    title: string
  } | null
}

export type NotificationResponse = {
  notifications: Notification[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

type UnreadCountResponse = {
  count: number
}

type ApiMessageResponse = {
  message?: string
  count?: number
  error?: string
}

async function notificationRequest<T>(
  endpoint: string,
  options: RequestInit = {},
  expectedUserId?: string,
): Promise<T> {
  const apiUrl = import.meta.env.VITE_API_URL

  if (!apiUrl) {
    throw new Error('VITE_API_URL is missing from frontend/.env')
  }

  if (options.signal?.aborted) {
    throw new DOMException('The request was cancelled', 'AbortError')
  }

  const accessToken = await getNotificationAccessToken(supabase.auth, expectedUserId)

  if (options.signal?.aborted) {
    throw new DOMException('The request was cancelled', 'AbortError')
  }

  const response = await fetch(
    `${apiUrl}/api/v1/notifications${endpoint}`,
    authenticatedNotificationRequest(options, accessToken),
  )

  const result = await response.json()

  if (!response.ok) {
   throw new Error(
  result.message ??
    result.error ??
    `Notification request failed (${response.status})`,
)
  }

  return result as T
}

export async function fetchNotifications(
  page = 1,
  limit = 20,
  signal?: AbortSignal,
  expectedUserId?: string,
): Promise<NotificationResponse> {
  return notificationRequest<NotificationResponse>(
    `?page=${page}&limit=${limit}`,
    { signal },
    expectedUserId,
  )
}

export async function fetchUnreadNotificationCount(
  signal?: AbortSignal,
  expectedUserId?: string,
): Promise<number> {
  const result = await notificationRequest<UnreadCountResponse>(
    '/unread-count',
    { signal },
    expectedUserId,
  )

  return result.count
}

export async function markNotificationAsRead(
  notificationId: string,
  signal?: AbortSignal,
  expectedUserId?: string,
): Promise<void> {
  await notificationRequest<ApiMessageResponse>(
    `/${encodeURIComponent(notificationId)}/read`,
    { method: 'PATCH', signal },
    expectedUserId,
  )
}

export async function markAllNotificationsAsRead(
  signal?: AbortSignal,
  expectedUserId?: string,
): Promise<number> {
  const result = await notificationRequest<ApiMessageResponse>(
    '/read-all',
    { method: 'PATCH', signal },
    expectedUserId,
  )

  return result.count ?? 0
}
