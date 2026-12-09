import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getNotificationDataView, NotificationDataController } from './notificationDataController.ts'

const response = (id) => ({
  notifications: [{ id, type: 'TASK_ASSIGNED', message: id, isRead: false }],
  pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
})

function makeController(overrides = {}) {
  const calls = { notifications: 0, count: 0 }
  const controller = new NotificationDataController({
    fetchNotifications: async (_signal, userId) => {
      calls.notifications += 1
      return response(userId)
    },
    fetchUnreadCount: async () => {
      calls.count += 1
      return 1
    },
    ...overrides,
  })
  return { controller, calls }
}

test('delayed initial login does not request notifications before auth resolves', async () => {
  const { controller, calls } = makeController()
  controller.setAuthState(true)
  await controller.refresh()
  assert.equal(controller.getSnapshot().authStatus, 'loading')
  assert.equal(calls.notifications, 0)
  assert.equal(calls.count, 0)

  controller.setAuthState(false, 'user-a')
  await controller.refresh()
  assert.equal(controller.getSnapshot().notifications[0].id, 'user-a')
  assert.equal(calls.notifications, 1)
  controller.dispose()
})

test('mounting the notification panel before auth finishes stays in neutral loading state', () => {
  const { controller, calls } = makeController()
  assert.equal(controller.getSnapshot().authStatus, 'loading')
  assert.equal(controller.getSnapshot().error, null)
  assert.equal(calls.notifications, 0)
  controller.dispose()
})

test('a newly mounted panel never exposes a previous account while its auth scope catches up', async () => {
  const { controller } = makeController()
  controller.setAuthState(false, 'user-a')
  await controller.refresh()
  const view = getNotificationDataView(controller.getSnapshot(), false, 'user-b')
  assert.equal(view.authLoading, true)
  assert.equal(view.isAuthenticated, false)
  assert.deepEqual(view.notifications, [])
  assert.equal(view.unreadCount, 0)
  controller.dispose()
})

test('session restoration starts a single successful notifications load', async () => {
  const { controller, calls } = makeController()
  controller.setAuthState(true)
  controller.setAuthState(false, 'restored-user')
  await controller.refresh()
  assert.equal(controller.getSnapshot().authStatus, 'authenticated')
  assert.equal(controller.getSnapshot().notifications[0].id, 'restored-user')
  assert.equal(calls.notifications, 1)
  controller.dispose()
})

test('browser refresh with a restored authenticated session loads that user data', async () => {
  const { controller } = makeController()
  controller.setAuthState(true)
  controller.setAuthState(false, 'refresh-user')
  await controller.refresh()
  assert.equal(controller.getSnapshot().notifications[0].id, 'refresh-user')
  assert.equal(controller.getSnapshot().error, null)
  controller.dispose()
})

test('a truly unauthenticated user sees unauthenticated state without an API request', () => {
  const { controller, calls } = makeController()
  controller.setAuthState(false)
  assert.equal(controller.getSnapshot().authStatus, 'unauthenticated')
  assert.equal(calls.notifications, 0)
  controller.dispose()
})

test('logout aborts and ignores a notifications request already in flight', async () => {
  let signal
  const { controller } = makeController({
    fetchNotifications: (requestSignal) => {
      signal = requestSignal
      return new Promise((resolve, reject) => requestSignal.addEventListener('abort', () => reject(new DOMException('cancelled', 'AbortError'))))
    },
    fetchUnreadCount: (requestSignal) => new Promise((resolve, reject) => requestSignal.addEventListener('abort', () => reject(new DOMException('cancelled', 'AbortError')))),
  })
  controller.setAuthState(false, 'user-a')
  const pending = controller.refresh()
  controller.setAuthState(false)
  await pending
  assert.equal(signal.aborted, true)
  assert.equal(controller.getSnapshot().authStatus, 'unauthenticated')
  assert.equal(controller.getSnapshot().loading, false)
  assert.equal(controller.getSnapshot().error, null)
  controller.dispose()
})

test('switching accounts cancels the previous request and ignores its late result', async () => {
  let finishA
  const { controller } = makeController({
    fetchNotifications: (_signal, userId) => userId === 'user-a'
      ? new Promise((resolve) => { finishA = resolve })
      : Promise.resolve(response(userId)),
    fetchUnreadCount: async () => 0,
  })
  controller.setAuthState(false, 'user-a')
  const requestA = controller.refresh()
  controller.setAuthState(false, 'user-b')
  await controller.refresh()
  finishA(response('stale-user-a'))
  await requestA
  assert.equal(controller.getSnapshot().userId, 'user-b')
  assert.equal(controller.getSnapshot().notifications[0].id, 'user-b')
  controller.dispose()
})

test('network failure remains retryable and retry uses the authenticated user scope', async () => {
  let attempts = 0
  const { controller } = makeController({
    fetchNotifications: async (_signal, userId) => {
      attempts += 1
      if (attempts === 1) throw new Error('Network unavailable')
      return response(userId)
    },
  })
  controller.setAuthState(false, 'retry-user')
  await controller.refresh()
  assert.equal(controller.getSnapshot().error, 'Network unavailable')
  await controller.refresh()
  assert.equal(controller.getSnapshot().notifications[0].id, 'retry-user')
  assert.equal(controller.getSnapshot().error, null)
  controller.dispose()
})

test('simultaneous initial and realtime refreshes share one request', async () => {
  let resolveRequest
  let requestCount = 0
  const { controller } = makeController({
    fetchNotifications: () => {
      requestCount += 1
      return new Promise((resolve) => { resolveRequest = resolve })
    },
  })
  controller.setAuthState(false, 'dedupe-user')
  const first = controller.refresh()
  const second = controller.refresh()
  assert.equal(requestCount, 1)
  resolveRequest(response('dedupe-user'))
  await Promise.all([first, second])
  controller.dispose()
})
