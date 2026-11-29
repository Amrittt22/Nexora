import { describe, expect, it, vi } from 'vitest'

vi.mock('../config/supabase.js', () => ({
  supabase: {
    auth: {
      getUser: vi.fn(),
    },
  },
}))

import { parseBearerToken } from './auth.middleware.js'

describe('parseBearerToken', () => {
  it('accepts a single bearer token with case-insensitive scheme', () => {
    expect(parseBearerToken('Bearer valid-token')).toBe('valid-token')
    expect(parseBearerToken('bearer valid-token')).toBe('valid-token')
  })

  it.each([
    undefined,
    '',
    'Basic valid-token',
    'Bearer',
    'Bearer ',
    'Bearer valid-token extra',
    'Bearer  valid-token',
  ])('rejects malformed authorization header %s', (authorization) => {
    expect(parseBearerToken(authorization)).toBeUndefined()
  })
})
