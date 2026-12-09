import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getNotificationAccessToken } from './notificationSession.ts'

const makeSession = (id, token, expiresAt) => ({
  access_token: token,
  expires_at: expiresAt,
  user: { id },
})

test('expired access tokens refresh before notification requests', async () => {
  const calls = { refresh: 0 }
  const auth = {
    getSession: async () => ({ data: { session: makeSession('user-a', 'expired', 1) }, error: null }),
    refreshSession: async () => {
      calls.refresh += 1
      return { data: { session: makeSession('user-a', 'fresh-token') }, error: null }
    },
  }
  assert.equal(await getNotificationAccessToken(auth, 'user-a', 10_000), 'fresh-token')
  assert.equal(calls.refresh, 1)
})

test('missing access tokens attempt a refresh; unavailable sessions are classified as unauthenticated', async () => {
  const auth = {
    getSession: async () => ({ data: { session: makeSession('user-a', undefined) }, error: null }),
    refreshSession: async () => ({ data: { session: null }, error: null }),
  }
  await assert.rejects(getNotificationAccessToken(auth, 'user-a'), {
    name: 'NotificationAuthenticationError',
  })
})

test('session lookup and refresh network errors are not mislabeled as signed out', async () => {
  const lookupFailure = {
    getSession: async () => ({ data: { session: null }, error: new Error('Auth service unavailable') }),
    refreshSession: async () => ({ data: { session: null }, error: null }),
  }
  await assert.rejects(getNotificationAccessToken(lookupFailure), /Unable to verify your session: Auth service unavailable/)

  const refreshFailure = {
    getSession: async () => ({ data: { session: makeSession('user-a', undefined) }, error: null }),
    refreshSession: async () => ({ data: { session: null }, error: new Error('Refresh network failure') }),
  }
  await assert.rejects(getNotificationAccessToken(refreshFailure), /Unable to refresh your session: Refresh network failure/)
})

test('a request scoped to a previous account is cancelled before using its token', async () => {
  let refreshCalled = false
  const auth = {
    getSession: async () => ({ data: { session: makeSession('user-b', 'token-b') }, error: null }),
    refreshSession: async () => { refreshCalled = true; return { data: { session: null }, error: null } },
  }
  await assert.rejects(getNotificationAccessToken(auth, 'user-a'), { name: 'AbortError' })
  assert.equal(refreshCalled, false)
})
