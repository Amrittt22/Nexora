import { useEffect, useRef, type RefObject } from 'react'
import { Bell, ChevronDown, LogOut, Search, Users } from 'lucide-react'
import type { User } from '@supabase/supabase-js'
import type { Notification } from '../../services/notification.service'
import type { TaskAssignee } from '../../app/types'
import NotificationDropdown from '../notifications/NotificationDropdown'
import { UserAvatar } from '../ui/EntityIcons'
import { useDismissibleDetails } from '../../hooks/useDismissibleDetails'
import { useAuth } from '../../features/auth/AuthContext'

type AppHeaderProps = {
  title: string
  user: User
  canInviteMembers: boolean
  hasActiveWorkspace: boolean
  notificationsOpen: boolean
  notificationButtonRef: RefObject<HTMLButtonElement>
  notifications: Notification[]
  unreadCount: number
  loadingNotifications: boolean
  notificationsError: string | null
  notificationsAuthLoading: boolean
  notificationsAuthenticated: boolean
  isMarkingAllRead: boolean
  markingNotificationIds: string[]
  onOpenInvitesModal: () => void
  onOpenInviteModal: () => void
  onToggleNotifications: () => void
  onMarkNotificationRead: (id: string) => Promise<void>
  onMarkAllNotificationsRead: () => Promise<void>
  onRetryNotifications: () => void
  onNotificationClick: (notification: Notification) => Promise<void>
  onCloseNotifications: () => void
  searchValue: string
  onSearch: (value: string) => void
  onlineMembers: TaskAssignee[]
  onSignOut: () => void
}

export function AppHeader({
  title,
  user,
  canInviteMembers,
  hasActiveWorkspace,
  notificationsOpen,
  notificationButtonRef,
  notifications,
  unreadCount,
  loadingNotifications,
  notificationsError,
  notificationsAuthLoading,
  notificationsAuthenticated,
  isMarkingAllRead,
  markingNotificationIds,
  onOpenInvitesModal,
  onOpenInviteModal,
  onToggleNotifications,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onRetryNotifications,
  onNotificationClick,
  onCloseNotifications,
  searchValue,
  onSearch,
  onlineMembers,
  onSignOut,
}: AppHeaderProps) {
  const { profile } = useAuth()
  const displayName = profile?.displayName?.trim()
    || String(user.user_metadata?.full_name || user.user_metadata?.name || user.email || 'Account')
  const avatarUrl = String(user.user_metadata?.avatar_url || user.user_metadata?.picture || '') || null
  const profileMenuRef = useDismissibleDetails()
  const notificationContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!notificationsOpen) return
    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !notificationContainerRef.current?.contains(event.target)) {
        onCloseNotifications()
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [notificationsOpen, onCloseNotifications])

  return (
    <header className="app-header flex min-h-[76px] items-center justify-between border-b border-line bg-panel px-6 max-[680px]:px-4">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[.12em] text-quiet">
          Workspace
        </p>
        <h1 className="font-display text-lg font-semibold">{title}</h1>
      </div>

      <div className="flex items-center gap-3">
        <label className="app-header-search hidden lg:flex" aria-label="Search tasks">
          <Search size={15} aria-hidden="true" />
          <input value={searchValue} onChange={(event) => onSearch(event.target.value)} placeholder="Search tasks" />
        </label>
        {onlineMembers.length > 0 && <div className="header-presence hidden xl:flex" aria-label={`${onlineMembers.length} team members online`}>
          <div className="header-avatars">{onlineMembers.map((member) => <UserAvatar key={member.id} name={member.displayName || member.email} size={23} title={member.displayName || member.email}/>)}</div>
          <small>{onlineMembers.length} online</small>
        </div>}
        {canInviteMembers && hasActiveWorkspace && (
          <>
            <button
              type="button"
              onClick={onOpenInvitesModal}
              aria-label="Manage invitations"
              className="invite-action-button hidden items-center gap-1.5 rounded-md border border-line px-3 py-2 text-xs font-semibold text-quiet hover:bg-black/[.04] sm:flex dark:hover:bg-white/[.05]"
            >
              <Users size={15} />
              Manage invitations
            </button>
            <button
              type="button"
              onClick={onOpenInviteModal}
              aria-label="Invite member"
              className="invite-action-button hidden items-center gap-1.5 rounded-md border border-line px-3 py-2 text-xs font-semibold text-quiet hover:bg-black/[.04] sm:flex dark:hover:bg-white/[.05]"
            >
              <Users size={15} />
              Invite member
            </button>
          </>
        )}

        <div ref={notificationContainerRef} className="relative">
          <button
            ref={notificationButtonRef}
            type="button"
            onClick={onToggleNotifications}
            aria-label={
              unreadCount > 0
                ? `Notifications, ${unreadCount} unread`
                : 'Notifications'
            }
            aria-expanded={notificationsOpen}
            aria-controls="notifications-panel"
              className="relative rounded-lg p-2 text-quiet transition hover:bg-white/[.05]"
          >
            <Bell size={19} />

            {unreadCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white"
              >
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          <span className="sr-only" aria-live="polite" aria-atomic="true">
            {unreadCount} unread notifications
          </span>

          {notificationsOpen && (
            <NotificationDropdown
              notifications={notifications}
              unreadCount={unreadCount}
              loading={loadingNotifications}
              error={notificationsError}
              authLoading={notificationsAuthLoading}
              isAuthenticated={notificationsAuthenticated}
              isMarkingAllRead={isMarkingAllRead}
              markingNotificationIds={markingNotificationIds}
              anchorRef={notificationButtonRef}
              onMarkAsRead={onMarkNotificationRead}
              onMarkAllAsRead={onMarkAllNotificationsRead}
              onRetry={onRetryNotifications}
              onNotificationClick={onNotificationClick}
              onClose={onCloseNotifications}
            />
          )}
        </div>

        <details ref={profileMenuRef} className="profile-menu">
          <summary aria-label="Account menu">
            <UserAvatar
              name={displayName}
              avatarPath={profile?.avatarPath}
              imageUrl={avatarUrl}
              size={29}
            />
            <span className="profile-label">{displayName}</span>
            <ChevronDown size={13} aria-hidden="true" />
          </summary>
          <div className="profile-dropdown">
            <strong>{displayName || 'Nexora member'}</strong>
            <small>{profile?.email || user.email}</small>
            <button type="button" onClick={onSignOut}>
              <LogOut size={14} aria-hidden="true" />
              Sign out
            </button>
          </div>
        </details>
      </div>
    </header>
  )
}
