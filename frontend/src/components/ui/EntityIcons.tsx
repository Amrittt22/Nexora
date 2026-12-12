import { Building2, FolderKanban } from 'lucide-react'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
type EntityIconProps = {
  size?: number
  className?: string
}

export function WorkspaceIcon({ size = 16, className }: EntityIconProps) {
  return <Building2 size={size} strokeWidth={1.8} className={className} aria-hidden="true" />
}

export function ProjectIcon({ size = 16, className }: EntityIconProps) {
  return <FolderKanban size={size} strokeWidth={1.8} className={className} aria-hidden="true" />
}

export function UserAvatar({
  name,
  imageUrl,
  avatarPath,
  size = 32,
  className = '',
  title,
}: {
  name: string
  imageUrl?: string | null
  avatarPath?: string | null
  size?: number
  className?: string
  title?: string
}) {
  const [imageFailed, setImageFailed] = useState(false)

  const initials = name
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || '?'

  const resolvedImageUrl = avatarPath
    ? supabase.storage
        .from('avatars')
        .getPublicUrl(avatarPath).data.publicUrl
    : imageUrl

  useEffect(() => {
    setImageFailed(false)
  }, [resolvedImageUrl])

  return (
    <span
      className={`user-avatar ${className}`.trim()}
      style={{ width: size, height: size }}
      aria-hidden="true"
      title={title}
    >
      {resolvedImageUrl && !imageFailed ? (
        <img
          src={resolvedImageUrl}
          alt=""
          onError={() => setImageFailed(true)}
        />
      ) : (
        initials
      )}
    </span>
  )
}
