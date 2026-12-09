import { NotificationAuthenticationError } from '../services/notification.errors.ts'
import type { Notification, NotificationResponse } from '../services/notification.service'

export type NotificationAuthStatus = 'loading' | 'unauthenticated' | 'authenticated'

export type NotificationDataSnapshot = {
  authStatus: NotificationAuthStatus
  userId: string | undefined
  notifications: Notification[]
  unreadCount: number
  loading: boolean
  error: string | null
}

export function getNotificationDataView(
  snapshot: NotificationDataSnapshot,
  authLoading: boolean,
  userId?: string,
) {
  const matchingUser = Boolean(userId) && snapshot.userId === userId
  const waitingForScope = !authLoading && Boolean(userId) &&
    (!matchingUser || snapshot.authStatus === 'loading')
  const authenticationLoading = authLoading || waitingForScope
  const isAuthenticated = !authenticationLoading && Boolean(userId) &&
    matchingUser && snapshot.authStatus === 'authenticated'

  return {
    authLoading: authenticationLoading,
    isAuthenticated,
    notifications: isAuthenticated ? snapshot.notifications : [],
    unreadCount: isAuthenticated ? snapshot.unreadCount : 0,
    loading: isAuthenticated && snapshot.loading,
    error: isAuthenticated ? snapshot.error : null,
  }
}

type NotificationLoaderDependencies = {
  fetchNotifications: (signal: AbortSignal, userId: string) => Promise<NotificationResponse>
  fetchUnreadCount: (signal: AbortSignal, userId: string) => Promise<number>
}

type RequestScope = {
  userId: string | undefined
  active: boolean
  controllers: Set<AbortController>
  promise: Promise<void> | null
}

export class NotificationDataController {
  private readonly dependencies: NotificationLoaderDependencies
  private listeners = new Set<() => void>()
  private scope: RequestScope = {
    userId: undefined,
    active: false,
    controllers: new Set(),
    promise: null,
  }
  private snapshot: NotificationDataSnapshot = {
    authStatus: 'loading',
    userId: undefined,
    notifications: [],
    unreadCount: 0,
    loading: false,
    error: null,
  }

  constructor(dependencies: NotificationLoaderDependencies) {
    this.dependencies = dependencies
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  getSnapshot = () => this.snapshot

  createOperation() {
    const scope = this.scope
    if (!this.isCurrent(scope) || !scope.userId) return null

    const controller = new AbortController()
    scope.controllers.add(controller)
    return {
      userId: scope.userId,
      signal: controller.signal,
      isCurrent: () => this.isCurrent(scope) && !controller.signal.aborted,
      finish: () => scope.controllers.delete(controller),
    }
  }

  setError(error: string) {
    if (this.scope.active) this.update({ error })
  }

  markAsRead(notificationId: string) {
    if (!this.scope.active) return
    const notification = this.snapshot.notifications.find(({ id }) => id === notificationId)
    if (!notification || notification.isRead) return
    this.update({
      notifications: this.snapshot.notifications.map((item) =>
        item.id === notificationId ? { ...item, isRead: true } : item,
      ),
      unreadCount: Math.max(0, this.snapshot.unreadCount - 1),
    })
  }

  markAllAsRead() {
    if (!this.scope.active) return
    this.update({
      notifications: this.snapshot.notifications.map((item) => ({ ...item, isRead: true })),
      unreadCount: 0,
    })
  }

  setAuthState(isLoading: boolean, userId?: string) {
    const authStatus: NotificationAuthStatus = isLoading
      ? 'loading'
      : userId
        ? 'authenticated'
        : 'unauthenticated'
    const activeUserId = authStatus === 'authenticated' ? userId : undefined

    if (
      this.snapshot.authStatus === authStatus &&
      this.scope.userId === activeUserId &&
      (authStatus !== 'authenticated' || this.scope.active)
    ) return

    this.cancelCurrentScope()
    this.scope = {
      userId: activeUserId,
      active: authStatus === 'authenticated',
      controllers: new Set(),
      promise: null,
    }
    this.update({
      authStatus,
      userId: activeUserId,
      notifications: [],
      unreadCount: 0,
      loading: false,
      error: null,
    })

    if (authStatus === 'authenticated') void this.refresh()
  }

  refresh = (): Promise<void> => {
    const scope = this.scope
    if (!scope.active || !scope.userId) return Promise.resolve()
    if (scope.promise) return scope.promise

    const controller = new AbortController()
    scope.controllers.add(controller)
    this.update({ loading: true, error: null })

    const request = Promise.all([
      this.dependencies.fetchNotifications(controller.signal, scope.userId),
      this.dependencies.fetchUnreadCount(controller.signal, scope.userId),
    ])
      .then(([response, unreadCount]) => {
        if (!this.isCurrent(scope) || controller.signal.aborted) return
        this.update({
          notifications: response.notifications,
          unreadCount,
          error: null,
        })
      })
      .catch((error: unknown) => {
        if (!this.isCurrent(scope) || controller.signal.aborted) return

        if (error instanceof NotificationAuthenticationError) {
          this.scope.active = false
          this.update({ authStatus: 'unauthenticated', error: error.message, loading: false })
          return
        }

        this.update({
          error: error instanceof Error ? error.message : 'Failed to load notifications',
        })
      })
      .finally(() => {
        scope.controllers.delete(controller)
        if (!this.isCurrent(scope)) return
        scope.promise = null
        this.update({ loading: false })
      })

    scope.promise = request
    return request
  }

  dispose() {
    this.cancelCurrentScope()
    this.scope.active = false
  }

  private isCurrent(scope: RequestScope) {
    return this.scope === scope && scope.active
  }

  private cancelCurrentScope() {
    this.scope.active = false
    for (const controller of this.scope.controllers) controller.abort()
    this.scope.controllers.clear()
  }

  private update(patch: Partial<NotificationDataSnapshot>) {
    this.snapshot = { ...this.snapshot, ...patch }
    for (const listener of this.listeners) listener()
  }
}
