import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import {
  fetchNotifications,
  fetchUnreadNotificationCount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../services/notification.service'
import { getNotificationDataView, NotificationDataController } from './notificationDataController'
import { useNotificationRealtime } from './useNotificationRealtime'

export function useNotificationData(authLoading: boolean, userId?: string) {
  const controllerRef = useRef<NotificationDataController | null>(null)
  if (!controllerRef.current) {
    controllerRef.current = new NotificationDataController({
      fetchNotifications: (signal, id) => fetchNotifications(1, 20, signal, id),
      fetchUnreadCount: (signal, id) => fetchUnreadNotificationCount(signal, id),
    })
  }
  const controller = controllerRef.current
  const snapshot = useSyncExternalStore(
    controller.subscribe,
    controller.getSnapshot,
    controller.getSnapshot,
  )
  const [isMarkingAllRead, setIsMarkingAllRead] = useState(false)
  const [markingNotificationIds, setMarkingNotificationIds] = useState<string[]>([])
  const markingIdsRef = useRef(new Set<string>())
  const markingAllRef = useRef(false)
  const view = getNotificationDataView(snapshot, authLoading, userId)

  useEffect(() => {
    controller.setAuthState(authLoading, userId)
  }, [authLoading, controller, userId])

  useEffect(() => () => controller.dispose(), [controller])

  useEffect(() => {
    markingIdsRef.current.clear()
    markingAllRef.current = false
    setMarkingNotificationIds([])
    setIsMarkingAllRead(false)
  }, [controller, snapshot.userId, snapshot.authStatus])

  useNotificationRealtime({
    enabled: view.isAuthenticated,
    userId: view.isAuthenticated ? userId : undefined,
    onNotificationChanged: controller.refresh,
  })

  const markAsRead = async (notificationId: string) => {
    const notification = controller.getSnapshot().notifications.find(
      (item) => item.id === notificationId,
    )
    if (!notification || notification.isRead || markingIdsRef.current.has(notificationId)) return

    const operation = controller.createOperation()
    if (!operation) return
    markingIdsRef.current.add(notificationId)
    setMarkingNotificationIds((current) => [...current, notificationId])

    try {
      await markNotificationAsRead(notificationId, operation.signal, operation.userId)
      if (!operation.isCurrent()) return
      controller.markAsRead(notificationId)
    } catch (error) {
      if (operation.isCurrent()) {
        controller.setError(error instanceof Error ? error.message : 'Failed to mark notification as read')
        throw error
      }
    } finally {
      operation.finish()
      if (controller.getSnapshot().userId === operation.userId) {
        markingIdsRef.current.delete(notificationId)
        setMarkingNotificationIds((current) => current.filter((id) => id !== notificationId))
      }
    }
  }

  const markAllAsRead = async () => {
    if (markingAllRef.current) return
    const operation = controller.createOperation()
    if (!operation) return
    markingAllRef.current = true
    setIsMarkingAllRead(true)

    try {
      await markAllNotificationsAsRead(operation.signal, operation.userId)
      if (operation.isCurrent()) controller.markAllAsRead()
    } catch (error) {
      if (operation.isCurrent()) {
        controller.setError(error instanceof Error ? error.message : 'Failed to mark all notifications as read')
        throw error
      }
    } finally {
      operation.finish()
      if (controller.getSnapshot().userId === operation.userId) {
        markingAllRef.current = false
        setIsMarkingAllRead(false)
      }
    }
  }

  return {
    ...snapshot,
    ...view,
    refreshNotifications: controller.refresh,
    markAsRead,
    markAllAsRead,
    isMarkingAllRead,
    markingNotificationIds,
  }
}
