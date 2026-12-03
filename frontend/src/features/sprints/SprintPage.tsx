import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import {
  Activity,
  CalendarDays,
  Check,
  CheckCircle2,
  CirclePlus,
  Edit2,
  Flag,
  Hourglass,
  ListChecks,
  Loader2,
  Play,
  RotateCw,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import { useSprintData } from '../../hooks/useSprintData'
import type { Task, TaskStatus } from '../../app/types'
import {
  completeSprint,
  createSprint,
  deleteSprint,
  fetchSprint,
  removeSprintTask,
  setSprintTasks,
  startSprint,
  updateSprint,
  type Sprint,
  type SprintInput,
  type SprintStatus,
} from '../../services/sprint.service'

type Props = {
  projectId?: string
  projectName?: string
  tasks: Task[]
  onTaskStatus: (taskId: string, status: TaskStatus) => Promise<unknown>
  onNotice: (message: string) => void
  onTasksChanged: () => void
}

const statusStyles: Record<SprintStatus, string> = {
  PLANNED: 'bg-slate-100 text-slate-700 dark:bg-slate-700/40 dark:text-slate-200',
  ACTIVE: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  COMPLETED: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
}

function dateLabel(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date unavailable'

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function dateInput(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 16)
}

function toIso(value: string) {
  return new Date(value).toISOString()
}

function sprintDuration(startDate: string, endDate: string) {
  const start = new Date(startDate).getTime()
  const end = new Date(endDate).getTime()
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return null
  }
  return Math.max(1, Math.ceil((end - start) / 86_400_000))
}

function daysRemaining(endDate: string, status: SprintStatus) {
  if (status === 'COMPLETED') return null
  const end = new Date(endDate).getTime()
  if (!Number.isFinite(end)) return null
  const days = Math.ceil((end - Date.now()) / 86_400_000)
  if (days < 0) return 'Past end date'
  return days === 0 ? 'Ends today' : `${days} ${days === 1 ? 'day' : 'days'} left`
}

function taskStatusLabel(status: TaskStatus) {
  return status === 'IN_PROGRESS' ? 'In progress' : status === 'DONE' ? 'Done' : 'Todo'
}

function SprintForm({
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

export default function SprintPage({
  projectId,
  projectName,
  tasks,
  onTaskStatus,
  onNotice,
  onTasksChanged,
}: Props) {
  const { sprints, loading, error, refresh } = useSprintData(projectId)
  const [selectedSprint, setSelectedSprint] = useState<Sprint | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [editingSprint, setEditingSprint] = useState<Sprint | null>(null)
  const [saving, setSaving] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([])
  const [showTaskPicker, setShowTaskPicker] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)
  const [taskStatusSavingId, setTaskStatusSavingId] = useState<string | null>(null)
  const [taskStatusError, setTaskStatusError] = useState<string | null>(null)
  const [removingTaskId, setRemovingTaskId] = useState<string | null>(null)
  const [assignmentLoading, setAssignmentLoading] = useState(false)
  const [assignmentError, setAssignmentError] = useState<string | null>(null)
  const [assignedTaskIds, setAssignedTaskIds] = useState<Set<string>>(new Set())
  const projectRef = useRef(projectId)

  const availableTasks = useMemo(
    () => tasks.filter((task) => task.projectId === projectId),
    [tasks, projectId],
  )
  const selectedSprintId = selectedSprint?.id
  const sprintTasks = selectedSprint?.tasks ?? []
  const totalTasks = sprintTasks.length
  const completedTasks = sprintTasks.filter((task) => task.status === 'DONE').length
  const inProgressTasks = sprintTasks.filter(
    (task) => task.status === 'IN_PROGRESS',
  ).length
  const remainingTasks = Math.max(0, totalTasks - completedTasks - inProgressTasks)
  const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0
  const durationDays = selectedSprint
    ? sprintDuration(selectedSprint.startDate, selectedSprint.endDate)
    : null
  const remainingLabel = selectedSprint
    ? daysRemaining(selectedSprint.endDate, selectedSprint.status)
    : null

  useEffect(() => {
    projectRef.current = projectId
    setSelectedSprint(null)
    setShowTaskPicker(false)
    setSelectedTaskIds([])
    setAssignmentError(null)
    setTaskStatusError(null)
    setDetailError(null)
    setDetailLoading(false)
  }, [projectId])

  useEffect(() => {
    if (!projectId || !selectedSprintId) return

    let cancelled = false
    setDetailLoading(true)
    setDetailError(null)

    fetchSprint(projectId, selectedSprintId)
      .then((latest) => {
        if (!cancelled && projectRef.current === projectId) {
          setSelectedSprint((current) =>
            current?.id === selectedSprintId ? latest : current,
          )
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setDetailError(
            err instanceof Error ? err.message : 'Could not load sprint details.',
          )
        }
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [projectId, selectedSprintId])

  async function refreshSelected() {
    if (!projectId || !selectedSprint) return null
    const sprintId = selectedSprint.id
    const latest = await fetchSprint(projectId, sprintId)
    if (projectRef.current === projectId) {
      setSelectedSprint((current) =>
        current?.id === sprintId ? latest : current,
      )
      setDetailError(null)
    }
    refresh()
    return latest
  }

  async function handleCreateOrUpdate(input: SprintInput) {
    if (!projectId) return
    setSaving(true)

    try {
      if (editingSprint) {
        const updated = await updateSprint(projectId, editingSprint.id, input)
        setSelectedSprint((current) =>
          current?.id === updated.id ? { ...current, ...updated } : current,
        )
        onNotice('Sprint updated successfully.')
      } else {
        await createSprint(projectId, input)
        onNotice('Sprint created successfully.')
      }
      setShowForm(false)
      setEditingSprint(null)
      refresh()
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Could not save sprint.')
      throw err
    } finally {
      setSaving(false)
    }
  }

  async function handleLifecycle(action: 'start' | 'complete') {
    if (!projectId || !selectedSprint || actionLoading) return
    if (
      (action === 'start' && selectedSprint.status !== 'PLANNED') ||
      (action === 'complete' && selectedSprint.status !== 'ACTIVE')
    ) {
      return
    }

    const sprintId = selectedSprint.id
    setActionLoading(true)
    setDetailError(null)

    try {
      const updated =
        action === 'start'
          ? await startSprint(projectId, sprintId)
          : await completeSprint(projectId, sprintId)

      setSelectedSprint((current) =>
        current?.id === sprintId ? { ...current, status: updated.status } : current,
      )
      refresh()

      try {
        const latest = await fetchSprint(projectId, sprintId)
        setSelectedSprint((current) =>
          current?.id === sprintId ? latest : current,
        )
      } catch {
        setDetailError('Sprint status changed, but details could not refresh. Retry to reload.')
      }

      onNotice(
        action === 'start' ? 'Sprint started successfully.' : 'Sprint completed successfully.',
      )
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not update sprint.'
      setDetailError(message)
      onNotice(message)
    } finally {
      setActionLoading(false)
    }
  }

  async function handleDelete() {
    if (!projectId || !selectedSprint || actionLoading) return
    if (
      !window.confirm(
        `Delete "${selectedSprint.name}"? Its tasks will remain in the project backlog.`,
      )
    ) {
      return
    }

    setActionLoading(true)
    try {
      await deleteSprint(projectId, selectedSprint.id)
      setSelectedSprint(null)
      setShowTaskPicker(false)
      refresh()
      onNotice('Sprint deleted successfully.')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not delete sprint.'
      onNotice(message)
    } finally {
      setActionLoading(false)
    }
  }

  function toggleTask(taskId: string) {
    setSelectedTaskIds((current) =>
      current.includes(taskId)
        ? current.filter((id) => id !== taskId)
        : [...current, taskId],
    )
  }

  async function loadProjectSprintAssignments() {
    if (!projectId) return
    setAssignmentLoading(true)
    setAssignmentError(null)
    try {
      const details = await Promise.all(
        sprints.map((sprint) => fetchSprint(projectId, sprint.id)),
      )
      if (projectRef.current === projectId) {
        setAssignedTaskIds(
          new Set(details.flatMap((sprint) => sprint.tasks?.map((task) => task.id) ?? [])),
        )
      }
    } catch (err) {
      const message = err instanceof Error
        ? err.message
        : 'Could not check which tasks are already assigned.'
      setAssignmentError(message)
    } finally {
      setAssignmentLoading(false)
    }
  }

  async function toggleTaskPicker() {
    if (showTaskPicker) {
      setShowTaskPicker(false)
      setSelectedTaskIds([])
      return
    }
    setShowTaskPicker(true)
    setSelectedTaskIds([])
    await loadProjectSprintAssignments()
  }

  async function handleAssignTasks() {
    if (
      !projectId || !selectedSprint || selectedTaskIds.length === 0 ||
      assignmentLoading || assignmentError || actionLoading
    ) {
      return
    }

    setActionLoading(true)
    try {
      await setSprintTasks(projectId, selectedSprint.id, selectedTaskIds)
      onTasksChanged()
      setSelectedTaskIds([])
      setShowTaskPicker(false)
      refresh()
      try {
        await refreshSelected()
      } catch {
        setDetailError('Tasks were assigned, but sprint details could not refresh. Retry to reload.')
      }
      onNotice('Tasks assigned to sprint.')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not assign tasks.'
      setAssignmentError(message)
      onNotice(message)
    } finally {
      setActionLoading(false)
    }
  }

  async function handleRemoveTask(taskId: string) {
    if (!projectId || !selectedSprint || removingTaskId) return
    setRemovingTaskId(taskId)
    setDetailError(null)
    try {
      await removeSprintTask(projectId, selectedSprint.id, taskId)
      onTasksChanged()
      refresh()
      try {
        await refreshSelected()
      } catch {
        setDetailError('Task was removed, but sprint details could not refresh. Retry to reload.')
      }
      onNotice('Task removed from sprint.')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not remove task.'
      setDetailError(message)
      onNotice(message)
    } finally {
      setRemovingTaskId(null)
    }
  }

  async function handleTaskStatus(taskId: string, status: TaskStatus) {
    if (!selectedSprint || taskStatusSavingId) return
    setTaskStatusSavingId(taskId)
    setTaskStatusError(null)
    const sprintId = selectedSprint.id
    try {
      await onTaskStatus(taskId, status)
      setSelectedSprint((current) => current?.id === sprintId
        ? {
            ...current,
            tasks: current.tasks?.map((task) =>
              task.id === taskId ? { ...task, status } : task,
            ),
          }
        : current)
      try {
        await refreshSelected()
      } catch {
        setDetailError('Task status was saved, but sprint details could not refresh.')
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not update task status.'
      setTaskStatusError(message)
      onNotice(message)
    } finally {
      setTaskStatusSavingId(null)
    }
  }

  if (!projectId) {
    return (
      <section className="py-16 text-center">
        <Flag size={30} className="mx-auto text-quiet" aria-hidden="true" />
        <h2 className="mt-3 text-lg font-bold">Select a project</h2>
        <p className="mt-1 text-sm text-quiet">Choose a project to manage its sprints.</p>
      </section>
    )
  }

  const assignableTasks = availableTasks.filter(
    (task) => !assignedTaskIds.has(task.id),
  )

  return (
    <section className="space-y-6 py-6 sm:py-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.13em] text-brand">
            Project planning
          </p>
          <h2 className="mt-1 text-2xl font-bold">Sprints</h2>
          <p className="mt-1 text-sm text-quiet">
            Plan work into focused development cycles{projectName ? ` for ${projectName}` : ''}.
          </p>
        </div>
        <button
          type="button"
          onClick={() => { setEditingSprint(null); setShowForm(true) }}
          className="flex items-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <CirclePlus size={16} aria-hidden="true" /> Create sprint
        </button>
      </header>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300" role="alert">
          <span>{error}</span>
          <button type="button" onClick={refresh} className="font-semibold underline">Retry</button>
        </div>
      )}

      {loading ? (
        <div className="grid min-h-40 place-items-center text-sm text-quiet" role="status">
          <span className="flex items-center gap-2"><Loader2 size={18} className="animate-spin" />Loading sprints...</span>
        </div>
      ) : sprints.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-panel px-5 py-12 text-center sm:px-6 sm:py-16">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-brand-soft text-brand"><Flag size={22} aria-hidden="true" /></div>
          <h3 className="mt-4 font-bold">No sprints yet</h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-quiet">Create your first sprint to organize tasks into a focused delivery cycle.</p>
          <button type="button" onClick={() => { setEditingSprint(null); setShowForm(true) }} className="mt-5 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white">Create your first sprint</button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {sprints.map((sprint) => {
            const sprintDays = sprintDuration(sprint.startDate, sprint.endDate)
            return (
              <button
                type="button"
                key={sprint.id}
                onClick={() => {
                  setSelectedSprint(sprint)
                  setDetailLoading(true)
                  setDetailError(null)
                  setShowTaskPicker(false)
                }}
                aria-pressed={selectedSprint?.id === sprint.id}
                className={`rounded-2xl border bg-panel p-4 text-left transition hover:border-brand hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:p-5 ${selectedSprint?.id === sprint.id ? 'border-brand ring-1 ring-brand' : 'border-line'}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-soft text-brand"><Flag size={18} aria-hidden="true" /></div>
                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${statusStyles[sprint.status]}`}>{sprint.status.toLowerCase()}</span>
                </div>
                <h3 className="mt-4 font-bold">{sprint.name}</h3>
                <p className="mt-1 line-clamp-2 min-h-10 text-sm text-quiet">{sprint.goal || 'No sprint goal added.'}</p>
                <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-quiet">
                  <CalendarDays size={14} aria-hidden="true" />
                  <span>{dateLabel(sprint.startDate)} – {dateLabel(sprint.endDate)}</span>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs">
                  <span className="text-quiet">{sprint._count?.tasks ?? 0} tasks{sprintDays ? ` · ${sprintDays} ${sprintDays === 1 ? 'day' : 'days'}` : ''}</span>
                  <span className="font-semibold text-brand">View sprint <span aria-hidden="true">→</span></span>
                </div>
              </button>
            )
          })}
        </div>
      )}

      {selectedSprint && (
        <section className="overflow-hidden rounded-2xl border border-line bg-panel" aria-labelledby="selected-sprint-title">
          <div className="border-b border-line p-4 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 id="selected-sprint-title" className="text-xl font-bold">{selectedSprint.name}</h3>
                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${statusStyles[selectedSprint.status]}`}>{selectedSprint.status.toLowerCase()}</span>
                </div>
                <p className="mt-1 max-w-2xl whitespace-pre-wrap text-sm text-quiet">{selectedSprint.goal || 'No sprint goal added.'}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {selectedSprint.status === 'PLANNED' && <button type="button" onClick={() => void handleLifecycle('start')} disabled={actionLoading} className="flex items-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{actionLoading ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}{actionLoading ? 'Starting...' : 'Start sprint'}</button>}
                {selectedSprint.status === 'ACTIVE' && <button type="button" onClick={() => void handleLifecycle('complete')} disabled={actionLoading} className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{actionLoading ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : <Check size={14} aria-hidden="true" />}{actionLoading ? 'Completing...' : 'Complete sprint'}</button>}
                <button type="button" onClick={() => { setEditingSprint(selectedSprint); setShowForm(true) }} disabled={actionLoading} className="rounded-lg border border-line p-2 text-quiet hover:bg-canvas disabled:opacity-50" aria-label="Edit sprint" title="Edit sprint"><Edit2 size={15} aria-hidden="true" /></button>
                <button type="button" onClick={() => void handleDelete()} disabled={actionLoading} className="rounded-lg border border-line p-2 text-red-500 hover:bg-red-50 disabled:opacity-50 dark:hover:bg-red-950/30" aria-label="Delete sprint" title="Delete sprint"><Trash2 size={15} aria-hidden="true" /></button>
                <button type="button" onClick={() => { setSelectedSprint(null); setShowTaskPicker(false) }} className="rounded-lg border border-line p-2 text-quiet hover:bg-canvas" aria-label="Close sprint details" title="Close sprint details"><X size={15} aria-hidden="true" /></button>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-xl bg-canvas p-3"><div className="flex items-center gap-2 text-xs text-quiet"><ListChecks size={14} aria-hidden="true" />Total tasks</div><p className="mt-1 text-lg font-semibold">{detailLoading ? '...' : totalTasks}</p></div>
              <div className="rounded-xl bg-canvas p-3"><div className="flex items-center gap-2 text-xs text-quiet"><CheckCircle2 size={14} aria-hidden="true" />Completed</div><p className="mt-1 text-lg font-semibold">{detailLoading ? '...' : completedTasks}</p></div>
              <div className="rounded-xl bg-canvas p-3"><div className="flex items-center gap-2 text-xs text-quiet"><Activity size={14} aria-hidden="true" />In progress</div><p className="mt-1 text-lg font-semibold">{detailLoading ? '...' : inProgressTasks}</p></div>
              <div className="rounded-xl bg-canvas p-3" title="Tasks still in Todo status"><div className="flex items-center gap-2 text-xs text-quiet"><Hourglass size={14} aria-hidden="true" />Remaining</div><p className="mt-1 text-lg font-semibold">{detailLoading ? '...' : remainingTasks}</p></div>
            </div>

            <div className="mt-4 rounded-xl border border-line bg-canvas/60 p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold">Completion</span>
                <span className="text-quiet">{detailLoading ? 'Loading...' : `${progress}% · ${completedTasks} of ${totalTasks} tasks`}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-canvas" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Sprint task completion">
                <div className="h-full rounded-full bg-brand transition-[width] duration-200" style={{ width: `${progress}%` }} />
              </div>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-quiet">
                <span className="inline-flex items-center gap-1.5"><CalendarDays size={13} aria-hidden="true" />{dateLabel(selectedSprint.startDate)} – {dateLabel(selectedSprint.endDate)}</span>
                {durationDays !== null && <span>{durationDays} {durationDays === 1 ? 'day' : 'days'} duration</span>}
                {remainingLabel && <span>{remainingLabel}</span>}
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><h4 className="font-bold">Sprint backlog</h4><p className="mt-1 text-xs text-quiet">Tasks included in this sprint.</p></div>
              {selectedSprint.status !== 'COMPLETED' && <button type="button" onClick={() => void toggleTaskPicker()} disabled={actionLoading} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-xs font-semibold hover:bg-canvas disabled:opacity-50"><CirclePlus size={14} aria-hidden="true" />{showTaskPicker ? 'Close task picker' : 'Add tasks'}</button>}
            </div>

            {detailError && <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300" role="alert"><span>{detailError}</span><button type="button" onClick={() => { setDetailLoading(true); void refreshSelected().catch((err: unknown) => setDetailError(err instanceof Error ? err.message : 'Could not refresh sprint details.')).finally(() => setDetailLoading(false)) }} className="inline-flex items-center gap-1 font-semibold underline"><RotateCw size={13} aria-hidden="true" />Retry</button></div>}
            {taskStatusError && <p className="mt-3 text-sm text-red-600 dark:text-red-300" role="alert">{taskStatusError}</p>}

            {showTaskPicker && (
              <div className="mt-4 rounded-xl border border-line bg-canvas p-4">
                <div className="mb-3 flex items-center justify-between gap-3"><div><h5 className="text-sm font-semibold">Select project tasks</h5><p className="mt-0.5 text-xs text-quiet">Tasks already in another sprint are hidden.</p></div><button type="button" onClick={() => { setShowTaskPicker(false); setSelectedTaskIds([]) }} className="rounded-md p-1 text-quiet hover:bg-panel" aria-label="Close task picker"><X size={16} aria-hidden="true" /></button></div>
                {assignmentError && <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm text-red-600 dark:text-red-300" role="alert"><span>{assignmentError}</span><button type="button" onClick={() => void loadProjectSprintAssignments()} className="font-semibold underline">Retry</button></div>}
                {assignmentLoading ? <div className="grid min-h-24 place-items-center text-sm text-quiet" role="status"><span className="flex items-center gap-2"><Loader2 size={16} className="animate-spin" />Checking sprint assignments...</span></div> : (
                  <>
                    <div className="max-h-64 space-y-2 overflow-y-auto">
                      {assignableTasks.map((task) => <label key={task.id} className="flex cursor-pointer items-center gap-3 rounded-lg border border-line bg-panel p-3 text-sm hover:border-brand"><input type="checkbox" checked={selectedTaskIds.includes(task.id)} onChange={() => toggleTask(task.id)} className="accent-[var(--color-brand)]" /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{task.title}</span><span className="mt-0.5 block text-xs text-quiet">{taskStatusLabel(task.status)} · {task.priority.toLowerCase()} priority{task.dueDate ? ` · Due ${dateLabel(task.dueDate)}` : ''}</span></span></label>)}
                      {assignableTasks.length === 0 && <p className="py-5 text-center text-sm text-quiet">No unassigned tasks available in this project.</p>}
                    </div>
                    <div className="mt-3 flex justify-end"><button type="button" onClick={() => void handleAssignTasks()} disabled={selectedTaskIds.length === 0 || actionLoading || Boolean(assignmentError)} className="rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-white disabled:opacity-40">{actionLoading ? 'Assigning...' : `Assign ${selectedTaskIds.length || ''} task${selectedTaskIds.length === 1 ? '' : 's'}`}</button></div>
                  </>
                )}
              </div>
            )}

            {detailLoading ? <div className="grid min-h-32 place-items-center text-sm text-quiet" role="status"><span className="flex items-center gap-2"><Loader2 size={16} className="animate-spin" />Loading sprint tasks...</span></div> : (
              <div className="mt-4 space-y-2">
                {sprintTasks.map((task) => {
                  const assignees = task.assignees?.map(({ user }) => user) ?? []
                  const statusColor = task.status === 'DONE' ? 'bg-emerald-500' : task.status === 'IN_PROGRESS' ? 'bg-blue-500' : 'bg-slate-400'
                  return (
                    <article key={task.id} className="grid gap-3 rounded-xl border border-line p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-4">
                      <div className="flex min-w-0 items-start gap-3">
                        <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${statusColor}`} aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <p className="break-words text-sm font-semibold">{task.title}</p>
                          <div className="mt-1 flex flex-wrap gap-x-2 gap-y-1 text-xs text-quiet"><span>{task.priority.toLowerCase()} priority</span>{task.dueDate && <span>Due {dateLabel(task.dueDate)}</span>}</div>
                          {assignees.length > 0 ? <div className="mt-2 flex flex-wrap items-center gap-1.5" aria-label="Assignees"><Users size={13} className="text-quiet" aria-hidden="true" />{assignees.map((assignee) => <span key={assignee.id} className="max-w-48 truncate rounded-full bg-canvas px-2 py-1 text-[11px] text-quiet" title={assignee.email}>{assignee.displayName || assignee.email}</span>)}</div> : <p className="mt-2 text-[11px] text-quiet">Unassigned</p>}
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 sm:justify-end">
                        <label className="flex items-center gap-2 text-xs text-quiet"><span className="sm:sr-only">Status</span><select value={task.status} onChange={(event) => void handleTaskStatus(task.id, event.target.value as TaskStatus)} disabled={taskStatusSavingId !== null || actionLoading || selectedSprint.status === 'COMPLETED'} aria-label={`Change status for ${task.title}`} className="h-9 rounded-md border border-line bg-canvas px-2 text-xs text-ink disabled:opacity-60"><option value="TODO">Todo</option><option value="IN_PROGRESS">In Progress</option><option value="DONE">Done</option></select>{taskStatusSavingId === task.id && <Loader2 size={15} className="animate-spin" aria-label="Saving status" />}</label>
                        {selectedSprint.status !== 'COMPLETED' && <button type="button" onClick={() => void handleRemoveTask(task.id)} disabled={removingTaskId !== null || actionLoading} className="rounded-md p-2 text-quiet hover:bg-red-50 hover:text-red-500 disabled:opacity-50 dark:hover:bg-red-950/30" aria-label={`Remove ${task.title} from sprint`} title="Remove from sprint">{removingTaskId === task.id ? <Loader2 size={15} className="animate-spin" /> : <X size={15} aria-hidden="true" />}</button>}
                      </div>
                    </article>
                  )
                })}
                {sprintTasks.length === 0 && <div className="rounded-xl border border-dashed border-line py-10 text-center"><Flag size={22} className="mx-auto text-quiet" aria-hidden="true" /><p className="mt-2 text-sm font-semibold">Backlog is empty</p><p className="mt-1 text-xs text-quiet">Add project tasks to start planning this sprint.</p></div>}
              </div>
            )}
          </div>
        </section>
      )}

      {showForm && <SprintForm initial={editingSprint} loading={saving} onClose={() => { setShowForm(false); setEditingSprint(null) }} onSubmit={handleCreateOrUpdate} />}
    </section>
  )
}
