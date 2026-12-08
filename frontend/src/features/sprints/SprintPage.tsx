import { useEffect, useMemo, useRef, useState } from 'react'
import { CalendarDays, CirclePlus, Flag, Loader2 } from 'lucide-react'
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
} from '../../services/sprint.service'
import { SprintDetailPanel } from './SprintDetailPanel'
import { SprintFormModal } from './SprintFormModal'
import { dateLabel, sprintDuration, sprintStatusStyles } from './sprintUtils'

type Props = {
  projectId?: string
  projectName?: string
  tasks: Task[]
  onTaskStatus: (taskId: string, status: TaskStatus) => Promise<unknown>
  onNotice: (message: string) => void
  onTasksChanged: () => void
  sprintData?: ReturnType<typeof useSprintData>
}

export default function SprintPage({
  projectId,
  projectName,
  tasks,
  onTaskStatus,
  onNotice,
  onTasksChanged,
  sprintData,
}: Props) {
  const localSprintData = useSprintData(sprintData ? undefined : projectId)
  const { sprints, loading, error, refresh } = sprintData ?? localSprintData
  const [selectedSprint, setSelectedSprint] = useState<Sprint | null>(null)

  useEffect(() => {
    setSelectedSprint((current) => {
      if (!current) return null
      const updated = sprints.find((s) => s.id === current.id)
      if (!updated) return null
      return { ...updated, tasks: updated.tasks ?? current.tasks }
    })
  }, [sprints])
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
  }, [projectId, selectedSprintId, sprints])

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
        setDetailError(
          'Sprint status changed, but details could not refresh. Retry to reload.',
        )
      }

      onNotice(
        action === 'start'
          ? 'Sprint started successfully.'
          : 'Sprint completed successfully.',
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
      const message =
        err instanceof Error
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
      !projectId ||
      !selectedSprint ||
      selectedTaskIds.length === 0 ||
      assignmentLoading ||
      assignmentError ||
      actionLoading
    ) {
      return
    }

    setActionLoading(true)
    try {
      const taskVersions = Object.fromEntries(
        selectedTaskIds.map(id => [id, tasks.find(task => task.id === id)?.version]),
      ) as Record<string, number>
      await setSprintTasks(projectId, selectedSprint.id, selectedTaskIds, taskVersions)
      onTasksChanged()
      setSelectedTaskIds([])
      setShowTaskPicker(false)
      refresh()
      try {
        await refreshSelected()
      } catch {
        setDetailError(
          'Tasks were assigned, but sprint details could not refresh. Retry to reload.',
        )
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
      const version = tasks.find(task => task.id === taskId)?.version
      if (version === undefined) throw new Error('Task is no longer available. Refresh and try again.')
      await removeSprintTask(projectId, selectedSprint.id, taskId, version)
      onTasksChanged()
      refresh()
      try {
        await refreshSelected()
      } catch {
        setDetailError(
          'Task was removed, but sprint details could not refresh. Retry to reload.',
        )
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
      setSelectedSprint((current) =>
        current?.id === sprintId
          ? {
              ...current,
              tasks: current.tasks?.map((task) =>
                task.id === taskId ? { ...task, status } : task,
              ),
            }
          : current,
      )
      try {
        await refreshSelected()
      } catch {
        setDetailError(
          'Task status was saved, but sprint details could not refresh.',
        )
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Could not update task status.'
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
        <p className="mt-1 text-sm text-quiet">
          Choose a project to manage its sprints.
        </p>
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
            Plan work into focused development cycles
            {projectName ? ` for ${projectName}` : ''}.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingSprint(null)
            setShowForm(true)
          }}
          className="flex items-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <CirclePlus size={16} aria-hidden="true" /> Create sprint
        </button>
      </header>

      {error && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
          role="alert"
        >
          <span>{error}</span>
          <button type="button" onClick={refresh} className="font-semibold underline">
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div
          className="grid min-h-40 place-items-center text-sm text-quiet"
          role="status"
        >
          <span className="flex items-center gap-2">
            <Loader2 size={18} className="animate-spin" />
            Loading sprints...
          </span>
        </div>
      ) : sprints.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-panel px-5 py-12 text-center sm:px-6 sm:py-16">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-brand-soft text-brand">
            <Flag size={22} aria-hidden="true" />
          </div>
          <h3 className="mt-4 font-bold">No sprints yet</h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-quiet">
            Create your first sprint to organize tasks into a focused delivery cycle.
          </p>
          <button
            type="button"
            onClick={() => {
              setEditingSprint(null)
              setShowForm(true)
            }}
            className="mt-5 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white"
          >
            Create your first sprint
          </button>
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
                className={`rounded-2xl border bg-panel p-4 text-left transition hover:border-brand hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:p-5 ${
                  selectedSprint?.id === sprint.id
                    ? 'border-brand ring-1 ring-brand'
                    : 'border-line'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-soft text-brand">
                    <Flag size={18} aria-hidden="true" />
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${sprintStatusStyles[sprint.status]}`}
                  >
                    {sprint.status.toLowerCase()}
                  </span>
                </div>
                <h3 className="mt-4 font-bold">{sprint.name}</h3>
                <p className="mt-1 line-clamp-2 min-h-10 text-sm text-quiet">
                  {sprint.goal || 'No sprint goal added.'}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-quiet">
                  <CalendarDays size={14} aria-hidden="true" />
                  <span>
                    {dateLabel(sprint.startDate)} – {dateLabel(sprint.endDate)}
                  </span>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs">
                  <span className="text-quiet">
                    {sprint._count?.tasks ?? 0} tasks
                    {sprintDays
                      ? ` · ${sprintDays} ${sprintDays === 1 ? 'day' : 'days'}`
                      : ''}
                  </span>
                  <span className="font-semibold text-brand">
                    View sprint <span aria-hidden="true">→</span>
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      )}

      {selectedSprint && (
        <SprintDetailPanel
          sprint={selectedSprint}
          detailLoading={detailLoading}
          detailError={detailError}
          actionLoading={actionLoading}
          showTaskPicker={showTaskPicker}
          assignableTasks={assignableTasks}
          selectedTaskIds={selectedTaskIds}
          assignmentLoading={assignmentLoading}
          assignmentError={assignmentError}
          taskStatusSavingId={taskStatusSavingId}
          taskStatusError={taskStatusError}
          removingTaskId={removingTaskId}
          onLifecycle={(action) => void handleLifecycle(action)}
          onEdit={() => {
            setEditingSprint(selectedSprint)
            setShowForm(true)
          }}
          onDelete={() => void handleDelete()}
          onClose={() => {
            setSelectedSprint(null)
            setShowTaskPicker(false)
          }}
          onRetryDetail={() => {
            setDetailLoading(true)
            void refreshSelected()
              .catch((err: unknown) =>
                setDetailError(
                  err instanceof Error
                    ? err.message
                    : 'Could not refresh sprint details.',
                ),
              )
              .finally(() => setDetailLoading(false))
          }}
          onToggleTaskPicker={() => void toggleTaskPicker()}
          onCloseTaskPicker={() => {
            setShowTaskPicker(false)
            setSelectedTaskIds([])
          }}
          onToggleTask={toggleTask}
          onRetryAssignments={() => void loadProjectSprintAssignments()}
          onAssignTasks={() => void handleAssignTasks()}
          onTaskStatus={(taskId, status) => void handleTaskStatus(taskId, status)}
          onRemoveTask={(taskId) => void handleRemoveTask(taskId)}
        />
      )}

      {showForm && (
        <SprintFormModal
          initial={editingSprint}
          loading={saving}
          onClose={() => {
            setShowForm(false)
            setEditingSprint(null)
          }}
          onSubmit={handleCreateOrUpdate}
        />
      )}
    </section>
  )
}
