import assert from 'node:assert/strict'
import { test } from 'node:test'
import { authenticatedNotificationRequest } from './notificationHttp.ts'

test('notification requests use the latest access token in the bearer header', () => {
  const signal = new AbortController().signal
  const options = authenticatedNotificationRequest({
    method: 'PATCH',
    signal,
    headers: { 'X-Request-Id': 'request-1' },
  }, 'fresh-session-token')
  const headers = new Headers(options.headers)
  assert.equal(headers.get('Authorization'), 'Bearer fresh-session-token')
  assert.equal(headers.get('X-Request-Id'), 'request-1')
  assert.equal(options.signal, signal)
})
