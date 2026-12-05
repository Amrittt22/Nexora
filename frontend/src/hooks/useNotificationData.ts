import { useCallback, useEffect, useState } from 'react'
import {
    fetchNotifications,
    fetchUnreadNotificationCount,
    markAllNotificationsAsRead,
    markNotificationAsRead,
    type Notification,
} from '../services/notification.service'
import { useNotificationRealtime } from './useNotificationRealtime'
export function useNotificationData(enabled: true) {
    const [notifications, setNotifications] = useState<Notification[]>([])
    const [unreadCount, setUnreadCount] = useState(0)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [isMarkingAllRead, setIsMarkingAllRead] = useState(false)
    const [markingNotificationIds, setMarkingNotificationIds] = useState<string[]>([])

    const refreshNotifications = useCallback(async () => {
        setLoading(true)
        setError(null)

        try {
            const [notificationResponse, count] = await Promise.all([
                fetchNotifications(),
                fetchUnreadNotificationCount(),
            ])

            setNotifications(notificationResponse.notifications)
            setUnreadCount(count)
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Failed to load notifications',
            )
        } finally {
            setLoading(false)
        }
    }, [])

    const markAsRead = useCallback(async (notificationId: string) => {
        const notification = notifications.find(
            (item) => item.id === notificationId,
        )

        if (!notification || notification.isRead || markingNotificationIds.includes(notificationId)) return

        setMarkingNotificationIds((current) => [...current, notificationId])
        try {
            await markNotificationAsRead(notificationId)

            setNotifications((current) =>
                current.map((item) =>
                    item.id === notificationId
                        ? { ...item, isRead: true }
                        : item,
                ),
            )

            setUnreadCount((current) => Math.max(0, current - 1))
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Failed to mark notification as read',
            )
            throw err
        } finally {
            setMarkingNotificationIds((current) =>
                current.filter((id) => id !== notificationId),
            )
        }
    }, [markingNotificationIds, notifications])

    const markAllAsRead = useCallback(async () => {
        if (isMarkingAllRead) return
        setIsMarkingAllRead(true)
        try {
            await markAllNotificationsAsRead()

            setNotifications((current) =>
                current.map((item) => ({ ...item, isRead: true })),
            )

            setUnreadCount(0)
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Failed to mark all notifications as read',
            )
            throw err
        } finally {
            setIsMarkingAllRead(false)
        }
    }, [isMarkingAllRead])
    useEffect(() => {
        if (enabled) {
            void refreshNotifications()
        }
    }, [enabled, refreshNotifications])
    useNotificationRealtime({
        enabled,
        onNotificationChanged: refreshNotifications,
    })
    return {
        notifications,
        unreadCount,
        loading,
        error,
        isMarkingAllRead,
        markingNotificationIds,
        refreshNotifications,
        markAsRead,
        markAllAsRead,
    }
}
