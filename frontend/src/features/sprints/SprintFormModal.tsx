import { useEffect, useState, type FormEvent } from 'react'
import { Loader2, X } from 'lucide-react'
import type { Sprint, SprintInput } from '../../services/sprint.service'
import { dateInput, toIso } from './sprintUtils'

export function SprintFormModal({
  initial,
  loading,
  onClose,
  onSubmit,
}: {
  initial?: Sprint | null
  loading: boolean
  onClose: () => void
  onSubmit: (input: SprintInput) => Promise<void>
}) {
  const [name, setName] = useState(initial?.name ?? '')
  const [goal, setGoal] = useState(initial?.goal ?? '')
  const [startDate, setStartDate] = useState(
    initial ? dateInput(initial.startDate) : '',
  )
  const [endDate, setEndDate] = useState(
    initial ? dateInput(initial.endDate) : '',
  )
  const [error, setError] = useState('')

  useEffect(() => {
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape' && !loading) onClose()
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [loading, onClose])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (!name.trim()) {
      setError('Enter a sprint name.')
      return
    }

    if (!startDate || !endDate) {
      setError('Select both sprint dates.')
      return
    }

    const start = new Date(startDate)
    const end = new Date(endDate)
    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime())) {
      setError('Enter valid sprint dates.')
      return
    }

    if (end <= start) {
      setError('End date must be after the start date.')
      return
    }

    try {
      await onSubmit({
        name: name.trim(),
        goal: goal.trim() || undefined,
        startDate: toIso(startDate),
        endDate: toIso(endDate),
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save sprint.')
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4">
      <form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sprint-form-title"
        className="w-full max-w-lg rounded-2xl border border-line bg-panel p-6 shadow-2xl"
      >
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h3 id="sprint-form-title" className="text-lg font-bold">
              {initial ? 'Edit sprint' : 'Create sprint'}
            </h3>
            <p className="mt-1 text-sm text-quiet">
              Define the sprint goal and duration.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg p-2 text-quiet hover:bg-canvas"
            aria-label="Close form"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4">
          <label className="block text-sm font-medium">
            Sprint name
            <input
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={100}
              required
              placeholder="e.g. Sprint 1"
              className="mt-1.5 w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-sm outline-none focus:border-brand"
            />
          </label>

          <label className="block text-sm font-medium">
            Sprint goal
            <textarea
              value={goal}
              onChange={(event) => setGoal(event.target.value)}
              maxLength={500}
              rows={3}
              placeholder="What should the team achieve?"
              className="mt-1.5 w-full resize-y rounded-lg border border-line bg-canvas px-3 py-2.5 text-sm outline-none focus:border-brand"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium">
              Start date
              <input
                type="datetime-local"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                required
                className="mt-1.5 w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-sm outline-none focus:border-brand"
              />
            </label>

            <label className="block text-sm font-medium">
              End date
              <input
                type="datetime-local"
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
                required
                className="mt-1.5 w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-sm outline-none focus:border-brand"
              />
            </label>
          </div>
        </div>

        {error && (
          <p className="mt-3 text-sm text-red-500" role="alert">
            {error}
          </p>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg border border-line px-4 py-2 text-sm font-semibold hover:bg-canvas"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {loading && <Loader2 size={15} className="animate-spin" />}
            {initial ? 'Save changes' : 'Create sprint'}
          </button>
        </div>
      </form>
    </div>
  )
}
