import { supabase } from '../../lib/supabase'
import {
  fetchCurrentUserFromBackend,
  updateAvatarPath,
  removeAvatarPath,
} from '../../services/api.service'
import { validateAvatarFile } from './avatar.validation'
export { validateAvatarFile } from './avatar.validation'
const AVATAR_BUCKET = 'avatars'


export async function uploadAvatar(file: File): Promise<string> {
    validateAvatarFile(file)

    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
        throw new Error('You must be logged in to upload an avatar')
    }

    const extensionByType: Record<string, string> = {
        'image/jpeg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp',
    }

    const extension = extensionByType[file.type]

    const avatarPath = `${user.id}/${crypto.randomUUID()}.${extension}`

    const { error: uploadError } = await supabase.storage
        .from(AVATAR_BUCKET)
        .upload(avatarPath, file, {
            cacheControl: '0',
            contentType: file.type,
            upsert: false,
        })

    if (uploadError) {
        throw new Error(uploadError.message)
    }

    return avatarPath
}



export async function saveAvatar(file: File): Promise<string> {
  // Get the currently saved avatar path.
  const currentUser = await fetchCurrentUserFromBackend()
  const oldAvatarPath = currentUser.avatarPath

  // Upload the new image without overwriting the old one.
  const newAvatarPath = await uploadAvatar(file)

  try {
    // Persist the new path in PostgreSQL.
    await updateAvatarPath(newAvatarPath)
  } catch (error) {
    // Database update failed: remove the newly uploaded object.
    const { error: cleanupError } = await supabase.storage
      .from(AVATAR_BUCKET)
      .remove([newAvatarPath])

    if (cleanupError) {
      console.error('Avatar storage cleanup failed after profile update failure', {
        bucket: AVATAR_BUCKET,
        path: newAvatarPath,
        error: cleanupError.message,
      })
    }

    throw error
  }

  // Database update succeeded: remove the previous image.
  if (oldAvatarPath && oldAvatarPath !== newAvatarPath) {
    const { error: cleanupError } = await supabase.storage
      .from(AVATAR_BUCKET)
      .remove([oldAvatarPath])

    if (cleanupError) {
      console.error('Previous avatar cleanup failed after profile update', {
        bucket: AVATAR_BUCKET,
        path: oldAvatarPath,
        error: cleanupError.message,
      })
    }
  }

  return newAvatarPath
}

export async function removeAvatar(): Promise<void> {
  // Get the currently saved avatar.
  const currentUser = await fetchCurrentUserFromBackend()
  const oldAvatarPath = currentUser.avatarPath

  if (!oldAvatarPath) {
    return
  }

  // Clear the database reference first.
  await removeAvatarPath()

  // Delete the old Storage object.
  const { error } = await supabase.storage
    .from(AVATAR_BUCKET)
    .remove([oldAvatarPath])

  if (error) {
    console.error('Avatar storage cleanup failed after profile removal', {
      bucket: AVATAR_BUCKET,
      path: oldAvatarPath,
      error: error.message,
    })
  }
}

