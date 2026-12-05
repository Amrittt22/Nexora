import { emitToUser } from '../../config/realtime.js'

export type NotificationChangeAction = 'created' | 'read' | 'read_all'

export function emitNotificationChanged(
  recipientId: string,
  action: NotificationChangeAction,
  notificationId?: string,
): void {
  try {
    emitToUser(recipientId, {
      action,
      notificationId,
      occurredAt: new Date().toISOString(),
    })
  } catch (error) {
    // Realtime delivery must not break a successful database operation.
    console.error('Failed to broadcast notification change:', error)
  }
}