import test from 'node:test'
import assert from 'node:assert/strict'
import { validateAvatarFile } from './avatar.validation.ts'

const file = (type, size = 1) => ({ type, size })

for (const [label, type] of [
  ['JPG', 'image/jpeg'],
  ['JPEG', 'image/jpeg'],
  ['PNG', 'image/png'],
  ['WebP', 'image/webp'],
]) {
  test(`accepts ${label}`, () => assert.doesNotThrow(() => validateAvatarFile(file(type))))
}

test('rejects unsupported file types', () => {
  assert.throws(() => validateAvatarFile(file('image/gif')), /Only JPG, PNG, and WebP/)
})

test('rejects files larger than 2 MiB', () => {
  assert.throws(() => validateAvatarFile(file('image/jpeg', 2 * 1024 * 1024 + 1)), /smaller than 2 MB/)
})

test('accepts a file exactly 2 MiB', () => {
  assert.doesNotThrow(() => validateAvatarFile(file('image/jpeg', 2 * 1024 * 1024)))
})

test('rejects empty files', () => {
  assert.throws(() => validateAvatarFile(file('image/png', 0)), /cannot be empty/)
})
