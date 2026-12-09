
import { useEffect, useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react'
import {
  Bell,
  CheckCheck,
  MessageCircle,
  UserPlus,
  Pencil,
  X,
} from 'lucide-react'
import type { Notification } from '../../services/notification.service'

type NotificationDropdownProps = {
  notifications: Notification[]
  unreadCount: number
  loading: boolean
  error: string | null
  authLoading: boolean
  isAuthenticated: boolean
  isMarkingAllRead: boolean
  markingNotificationIds: string[]
  anchorRef: RefObject<HTMLButtonElement>
  onMarkAsRead: (id: string) => Promise<void>
  onMarkAllAsRead: () => Promise<void>
  onRetry: () => void
  onNotificationClick: (notification: Notification) => void
  onClose: () => void
}

function getNotificationIcon(type: Notification['type']) {
  switch (type) {
    case 'TASK_ASSIGNED':
      return UserPlus
    case 'COMMENT_ADDED':
      return MessageCircle
    case 'TASK_UPDATED':
      return Pencil
    default:
      return Bell
  }
}

function getTimeAgo(date: string) {
  const seconds = Math.floor(
    (Date.now() - new Date(date).getTime()) / 1000,
  )

  if (seconds < 60) return 'Just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`

  return new Date(date).toLocaleDateString()
}

export default function NotificationDropdown({
  notifications,
  unreadCount,
  loading,
  error,
  authLoading,
  isAuthenticated,
  isMarkingAllRead,
  markingNotificationIds,
  anchorRef,
  onMarkAsRead,
  onMarkAllAsRead,
  onRetry,
  onNotificationClick,
  onClose,
}: NotificationDropdownProps) {
  const [mobilePosition, setMobilePosition] = useState<CSSProperties>()

  useLayoutEffect(() => {
    function updatePosition() {
      if (window.innerWidth > 680) {
        setMobilePosition(undefined)
        return
      }

      const anchor = anchorRef.current
      if (!anchor) return

      const bounds = anchor.getBoundingClientRect()
      const width = Math.min(380, window.innerWidth - 24)
      const left = Math.max(
        12,
        Math.min(bounds.right - width, window.innerWidth - width - 12),
      )
      const top = Math.max(
        8,
        Math.min(bounds.bottom + 8, window.innerHeight - 160),
      )

      setMobilePosition({
        position: 'fixed',
        top,
        left,
        right: 'auto',
        marginTop: 0,
        width,
        maxWidth: width,
        maxHeight: Math.max(0, window.innerHeight - top - 8),
      })
    }

    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)

    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [anchorRef])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      event.preventDefault()
      onClose()
      anchorRef.current?.focus()
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [anchorRef, onClose])

  return (
    <div
      id="notifications-panel"
      role="region"
      aria-label="Notifications"
      style={mobilePosition}
      className="notification-dropdown absolute right-0 top-full z-[70] mt-3 flex w-[380px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-lg border border-line bg-panel shadow-xl"
    >
      <div className="flex shrink-0 items-center justify-between border-b border-line px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold text-ink">
            Notifications
          </h3>
          <p className="mt-0.5 text-xs text-quiet">
            {unreadCount} unread
          </p>
        </div>

        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              type="button"
              disabled={isMarkingAllRead}
              onClick={() => {
                void onMarkAllAsRead()
              }}
              className="flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium text-brand transition hover:bg-brand-soft"
            >
              <CheckCheck size={15} />
              {isMarkingAllRead ? 'Marking…' : 'Mark all read'}
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="rounded-md p-1.5 text-quiet transition hover:bg-canvas hover:text-ink"
          >
            <X size={17} />
          </button>
        </div>
      </div>

      {error && notifications.length > 0 && (
        <div className="flex items-center justify-between gap-3 border-b border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300" role="alert">
          <span>{error}</span>
          <button type="button" onClick={onRetry} disabled={loading} className="shrink-0 font-semibold underline disabled:opacity-50">
            Retry
          </button>
        </div>
      )}

      <div className="max-h-[420px] min-h-0 flex-1 overflow-y-auto">
        {authLoading ? (
          <div className="px-4 py-10 text-center text-sm text-quiet" role="status" aria-live="polite">
            Checking your session...
          </div>
        ) : !isAuthenticated ? (
          <div className="px-4 py-10 text-center text-sm text-quiet" role="status">
            Sign in to access your notifications.
          </div>
        ) : loading && notifications.length === 0 ? (
        <div className="px-4 py-10 text-center text-sm text-quiet" role="status" aria-live="polite">
            Loading notifications...
          </div>
        ) : error && notifications.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-red-500" role="alert">
            <p>{error}</p>
            <button type="button" onClick={onRetry} disabled={loading} className="mt-3 font-semibold underline disabled:opacity-50">
              Retry
            </button>
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center px-4 py-12 text-center">
            <div className="mb-3 rounded-full bg-canvas p-4">
              <Bell size={24} className="text-quiet" />
            </div>
            <p className="text-sm font-medium text-ink">
              You're all caught up!
            </p>
            <p className="mt-1 text-xs text-quiet">
              New notifications will appear here.
            </p>
          </div>
        ) : (
          notifications.map((notification) => {
            const Icon = getNotificationIcon(notification.type)

            return (
              <div
                key={notification.id}
                className={`group flex gap-3 border-b border-line px-4 py-3 transition last:border-b-0 ${
                  notification.isRead
                    ? 'bg-panel'
                    : 'bg-brand-soft'
                }`}
              >
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-canvas text-brand">
                  <Icon size={17} />
                </div>

                <button
                  type="button"
                  onClick={() => onNotificationClick(notification)}
                  className="min-w-0 flex-1 text-left"
                >
                    <p className="break-words text-sm leading-5 text-ink">
                    {!notification.isRead && (
                      <span className="sr-only">Unread notification. </span>
                    )}
                    {notification.message}
                  </p>

                  {notification.task && (
                    <p className="mt-1 truncate text-xs font-medium text-brand">
                      {notification.task.title}
                    </p>
                  )}

                  <p className="mt-1.5 text-xs text-quiet">
                    {getTimeAgo(notification.createdAt)}
                  </p>
                </button>

                <div className="flex shrink-0 flex-col items-center justify-center gap-2">
                  {!notification.isRead && (
                    <>
                      <span className="h-2 w-2 rounded-full bg-brand" />
                      <button
                        type="button"
                        disabled={markingNotificationIds.includes(notification.id)}
                        title="Mark as read"
                        aria-label={`Mark as read: ${notification.message}`}
                        onClick={() => void onMarkAsRead(notification.id)}
                        className="text-quiet opacity-0 transition hover:text-brand group-hover:opacity-100 focus-visible:opacity-100 disabled:opacity-50"
                      >
                        <CheckCheck size={15} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
