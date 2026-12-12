import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Building2, LoaderCircle, ShieldCheck, Trash2, Upload, UserRound } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { UserAvatar } from '../../components/ui/EntityIcons'
import { Modal, ModalHeader } from '../../components/ui/Modal'
import { removeAvatar, saveAvatar, validateAvatarFile } from '../profile/avatar.service'

export function SettingsPage({
  email,
  workspaceName,
  role,
  onNotify,
}: {
  email: string
  workspaceName?: string
  role?: string
  onNotify: (message: string) => void
}) {
  const { user, profile, isLoading, refreshProfile } = useAuth()
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isSavingAvatar, setIsSavingAvatar] = useState(false)
  const [isConfirmingRemoval, setIsConfirmingRemoval] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const displayName = profile?.displayName?.trim()
    || String(user?.user_metadata?.full_name || user?.user_metadata?.name || profile?.email || email || 'Nexora member')
  const avatarBusy = isSavingAvatar

  function handleFileSelection(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      validateAvatarFile(file)
      setSelectedFile(file)
    } catch (error) {
      setSelectedFile(null)
      onNotify(error instanceof Error ? error.message : 'Choose a valid JPG, PNG, or WebP image under 2 MB')
      event.target.value = ''
    }
  }

  async function handleSaveAvatar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedFile || !profile || avatarBusy) return

    setIsSavingAvatar(true)
    try {
      await saveAvatar(selectedFile)
      setSelectedFile(null)
      try {
        await refreshProfile()
        onNotify('Profile picture updated')
      } catch {
        onNotify('Profile picture saved, but your profile could not be refreshed. Reload the page to see it.')
      }
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Could not update your profile picture')
    } finally {
      setIsSavingAvatar(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  async function handleRemoveAvatar() {
    if (!profile?.avatarPath || avatarBusy) return

    setIsSavingAvatar(true)
    try {
      await removeAvatar()
      setIsConfirmingRemoval(false)
      try {
        await refreshProfile()
        onNotify('Profile picture removed')
      } catch {
        onNotify('Profile picture removed, but your profile could not be refreshed. Reload the page to see the change.')
      }
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Could not remove your profile picture')
    } finally {
      setIsSavingAvatar(false)
    }
  }

  async function retryProfileLoad() {
    try {
      await refreshProfile()
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Could not load your profile')
    }
  }

  return (
    <section className="settings-page app-content-section">
      <header className="page-heading">
        <div>
          <p className="page-eyebrow">ACCOUNT & WORKSPACE</p>
          <h2>Settings</h2>
          <p>Review your signed-in account and current workspace access.</p>
        </div>
      </header>
      <div className="settings-layout">
        <section className="settings-card">
          <div className="settings-card-title">
            <div><h3>Account</h3><p>Your authenticated Nexora identity.</p></div>
            <UserRound size={17} aria-hidden="true" />
          </div>
          <dl className="settings-facts">
            <div><dt>Email</dt><dd>{email || 'No email available'}</dd></div>
          </dl>
          <div className="mt-4 border-t border-line pt-4">
            <h4 className="text-sm font-semibold text-ink">Profile picture</h4>
            <p className="mt-1 text-xs text-quiet">Choose a JPG, PNG, or WebP image up to 2 MB.</p>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <UserAvatar name={displayName} avatarPath={profile?.avatarPath} size={64} title={displayName} />
              <div className="min-w-0 flex-1">
                {isLoading ? (
                  <p className="text-xs text-quiet" role="status">Loading your profile…</p>
                ) : !profile ? (
                  <div>
                    <p className="text-xs text-quiet">Your profile could not be loaded. Try again to manage your picture.</p>
                    <button type="button" onClick={() => void retryProfileLoad()} className="mt-2 rounded-md border border-line px-3 py-2 text-xs font-semibold text-quiet hover:bg-canvas">Retry</button>
                  </div>
                ) : (
                  <form onSubmit={(event) => void handleSaveAvatar(event)}>
                    <input
                      ref={fileInputRef}
                      id="profile-avatar-file"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                      onChange={handleFileSelection}
                      disabled={avatarBusy}
                      className="sr-only"
                      aria-describedby="profile-avatar-help"
                    />
                    <p id="profile-avatar-help" className="mb-2 truncate text-xs text-quiet">
                      {selectedFile ? `Selected: ${selectedFile.name}` : profile.avatarPath ? 'Your current picture is shown.' : 'No profile picture set.'}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <label
                        htmlFor="profile-avatar-file"
                        className={`inline-flex cursor-pointer items-center gap-2 rounded-md border border-line px-3 py-2 text-xs font-semibold text-quiet hover:bg-canvas ${avatarBusy ? 'pointer-events-none opacity-50' : ''}`}
                        aria-disabled={avatarBusy}
                      >
                        <Upload size={14} aria-hidden="true" />
                        {profile.avatarPath ? 'Choose replacement' : 'Choose picture'}
                      </label>
                      {selectedFile && (
                        <button type="submit" disabled={avatarBusy} className="inline-flex items-center gap-2 rounded-md bg-brand px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">
                          {avatarBusy && <LoaderCircle size={14} className="animate-spin" aria-hidden="true" />}
                          {avatarBusy ? 'Uploading…' : 'Save picture'}
                        </button>
                      )}
                      {profile.avatarPath && (
                        <button type="button" onClick={() => setIsConfirmingRemoval(true)} disabled={avatarBusy} className="inline-flex items-center gap-2 rounded-md border border-line px-3 py-2 text-xs font-semibold text-rose-400 hover:bg-canvas disabled:opacity-50">
                          <Trash2 size={14} aria-hidden="true" />Remove picture
                        </button>
                      )}
                    </div>
                    {avatarBusy && <p className="mt-2 text-xs text-quiet" role="status">Saving your profile picture…</p>}
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>
        <section className="settings-card">
          <div className="settings-card-title">
            <div><h3>Workspace access</h3><p>Context and permissions for the selected workspace.</p></div>
            <Building2 size={17} aria-hidden="true" />
          </div>
          <dl className="settings-facts">
            <div><dt>Active workspace</dt><dd>{workspaceName || 'No workspace selected'}</dd></div>
            <div><dt>Your role</dt><dd className="role-value"><ShieldCheck size={13} aria-hidden="true" />{role?.toLowerCase() || 'Not available'}</dd></div>
          </dl>
          <p className="settings-hint">Workspace members, roles and invitations are managed in the Members section.</p>
        </section>
      </div>
      {isConfirmingRemoval && (
        <Modal title="Remove profile picture" onClose={() => { if (!avatarBusy) setIsConfirmingRemoval(false) }}>
          <div className="modal-card w-full max-w-md rounded-xl border border-line bg-panel p-5 text-ink">
            <ModalHeader title="Remove profile picture?" subtitle="Your avatar will return to your initials." onClose={() => { if (!avatarBusy) setIsConfirmingRemoval(false) }} />
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" disabled={avatarBusy} onClick={() => setIsConfirmingRemoval(false)} className="rounded-md border border-line px-3 py-2 text-sm text-quiet disabled:opacity-50">Cancel</button>
              <button type="button" disabled={avatarBusy} onClick={() => void handleRemoveAvatar()} className="inline-flex items-center gap-2 rounded-md bg-rose-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
                {avatarBusy && <LoaderCircle size={14} className="animate-spin" aria-hidden="true" />}
                {avatarBusy ? 'Removing…' : 'Remove picture'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  )
}
