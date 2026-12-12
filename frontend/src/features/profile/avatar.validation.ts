const MAX_AVATAR_SIZE = 2 * 1024 * 1024
const ALLOWED_AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const

export function validateAvatarFile(file: Pick<File, 'type' | 'size'>): void {
  if (!ALLOWED_AVATAR_TYPES.includes(file.type as (typeof ALLOWED_AVATAR_TYPES)[number])) {
    throw new Error('Only JPG, PNG, and WebP images are allowed')
  }

  if (file.size > MAX_AVATAR_SIZE) {
    throw new Error('Avatar image must be smaller than 2 MB')
  }

  if (file.size === 0) {
    throw new Error('Avatar image cannot be empty')
  }
}
