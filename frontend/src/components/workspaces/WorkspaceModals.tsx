import { useState, type FormEvent } from 'react'
import { Modal, ModalActions, ModalHeader } from '../ui/Modal'

export function WorkspaceModal({
  open,
  loading,
  onClose,
  onSubmit,
}: {
  open: boolean
  loading: boolean
  onClose: () => void
  onSubmit: (name: string) => Promise<void>
}) {
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  if (!open) return null

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return
    setError('')
    try {
      await onSubmit(name)
      setName('')
      onClose()
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Could not create workspace.',
      )
    }
  }

  return (
    <Modal title="Create a workspace" onClose={onClose}>
      <form
        onSubmit={(event) => void submit(event)}
        className="w-full max-w-md rounded-xl border border-line bg-panel p-5 shadow-xl"
      >
        <ModalHeader title="Create a workspace" onClose={onClose} />
        <label className="mt-5 block text-sm font-medium">
          Workspace name
          <input
            autoFocus
            minLength={2}
            maxLength={80}
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="mt-2 h-10 w-full rounded-md border border-line bg-canvas px-3 text-sm outline-none focus:border-brand"
          />
        </label>
        {error && (
          <p className="mt-3 text-sm text-rose-600" role="alert">
            {error}
          </p>
        )}
        <ModalActions loading={loading} label="Create workspace" onCancel={onClose} />
      </form>
    </Modal>
  )
}

export function ProjectModal({
  open,
  loading,
  onClose,
  onSubmit,
}: {
  open: boolean
  loading: boolean
  onClose: () => void
  onSubmit: (name: string, description: string) => Promise<void>
}) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')
  if (!open) return null

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return
    setError('')
    try {
      await onSubmit(name, description)
      setName('')
      setDescription('')
      onClose()
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Could not create project.',
      )
    }
  }

  return (
    <Modal title="Create a project" onClose={onClose}>
      <form
        onSubmit={(event) => void submit(event)}
        className="w-full max-w-md rounded-xl border border-line bg-panel p-5 shadow-xl"
      >
        <ModalHeader title="Create a project" onClose={onClose} />
        <label className="mt-5 block text-sm font-medium">
          Project name
          <input
            autoFocus
            minLength={2}
            maxLength={80}
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="mt-2 h-10 w-full rounded-md border border-line bg-canvas px-3 text-sm outline-none focus:border-brand"
          />
        </label>
        <label className="mt-4 block text-sm font-medium">
          Description
          <textarea
            maxLength={500}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className="mt-2 min-h-24 w-full resize-y rounded-md border border-line bg-canvas px-3 py-2 text-sm outline-none focus:border-brand"
          />
        </label>
        {error && (
          <p className="mt-3 text-sm text-rose-600" role="alert">
            {error}
          </p>
        )}
        <ModalActions loading={loading} label="Create project" onCancel={onClose} />
      </form>
    </Modal>
  )
}

export function ProjectDeletionModal({
  open,
  projectName,
  loading,
  onClose,
  onSubmit,
}: {
  open: boolean
  projectName: string | undefined
  loading: boolean
  onClose: () => void
  onSubmit: () => Promise<void>
}) {
  const [error, setError] = useState('')
  if (!open || !projectName) return null

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return
    setError('')
    try {
      await onSubmit()
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Could not delete this project.',
      )
    }
  }

  const closeIfIdle = () => {
    if (!loading) onClose()
  }

  return (
    <Modal title="Delete project permanently?" onClose={closeIfIdle}>
      <form
        onSubmit={(event) => void submit(event)}
        className="w-full max-w-md rounded-xl border border-line bg-panel p-5 shadow-xl"
      >
        <ModalHeader
          title="Delete project permanently?"
          onClose={closeIfIdle}
        />
        <div className="mt-4 space-y-3 text-sm text-quiet">
          <p>
            You are about to permanently delete <strong className="text-ink">{projectName}</strong>.
          </p>
          <p>
            Its tasks, sprints, comments, assignments, and activity history
            will also be deleted. Workspace members, labels, and other projects
            will remain.
          </p>
          <p className="font-semibold text-rose-700 dark:text-rose-400">
            This action cannot be undone.
          </p>
        </div>
        {error && (
          <p className="mt-3 text-sm text-rose-600" role="alert">
            {error}
          </p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={closeIfIdle}
            disabled={loading}
            className="rounded-md border border-line px-3 py-2 text-sm text-quiet disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="rounded-md bg-rose-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {loading ? 'Deleting…' : 'Delete Project'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
