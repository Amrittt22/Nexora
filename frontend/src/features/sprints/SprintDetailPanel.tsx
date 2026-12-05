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
import type { Task, TaskStatus } from '../../app/types'
import type { Sprint } from '../../services/sprint.service'
import {
  dateLabel,
  daysRemaining,
  sprintDuration,
  sprintStatusStyles,
  taskStatusLabel,
} from './sprintUtils'

type SprintDetailPanelProps = {
  sprint: Sprint
  detailLoading: boolean
  detailError: string | null
  actionLoading: boolean
  showTaskPicker: boolean
  assignableTasks: Task[]
  selectedTaskIds: string[]
  assignmentLoading: boolean
  assignmentError: string | null
  taskStatusSavingId: string | null
  taskStatusError: string | null
  removingTaskId: string | null
  onLifecycle: (action: 'start' | 'complete') => void
  onEdit: () => void
  onDelete: () => void
  onClose: () => void
  onRetryDetail: () => void
  onToggleTaskPicker: () => void
  onCloseTaskPicker: () => void
  onToggleTask: (taskId: string) => void
  onRetryAssignments: () => void
  onAssignTasks: () => void
  onTaskStatus: (taskId: string, status: TaskStatus) => void
  onRemoveTask: (taskId: string) => void
}

export function SprintDetailPanel({
  sprint,
  detailLoading,
  detailError,
  actionLoading,
  showTaskPicker,
  assignableTasks,
  selectedTaskIds,
  assignmentLoading,
  assignmentError,
  taskStatusSavingId,
  taskStatusError,
  removingTaskId,
  onLifecycle,
  onEdit,
  onDelete,
  onClose,
  onRetryDetail,
  onToggleTaskPicker,
  onCloseTaskPicker,
  onToggleTask,
  onRetryAssignments,
  onAssignTasks,
  onTaskStatus,
  onRemoveTask,
}: SprintDetailPanelProps) {
  const sprintTasks = sprint.tasks ?? []
  const totalTasks = sprintTasks.length
  const completedTasks = sprintTasks.filter((task) => task.status === 'DONE').length
  const inProgressTasks = sprintTasks.filter(
    (task) => task.status === 'IN_PROGRESS',
  ).length
  const remainingTasks = Math.max(0, totalTasks - completedTasks - inProgressTasks)
  const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0
  const durationDays = sprintDuration(sprint.startDate, sprint.endDate)
  const remainingLabel = daysRemaining(sprint.endDate, sprint.status)

  return (
    <section
      className="overflow-hidden rounded-2xl border border-line bg-panel"
      aria-labelledby="selected-sprint-title"
    >
      <div className="border-b border-line p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 id="selected-sprint-title" className="text-xl font-bold">
                {sprint.name}
              </h3>
              <span
                className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${sprintStatusStyles[sprint.status]}`}
              >
                {sprint.status.toLowerCase()}
              </span>
            </div>
            <p className="mt-1 max-w-2xl whitespace-pre-wrap text-sm text-quiet">
              {sprint.goal || 'No sprint goal added.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {sprint.status === 'PLANNED' && (
              <button
                type="button"
                onClick={() => onLifecycle('start')}
                disabled={actionLoading}
                className="flex items-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                {actionLoading ? (
                  <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                ) : (
                  <Play size={14} aria-hidden="true" />
                )}
                {actionLoading ? 'Starting...' : 'Start sprint'}
              </button>
            )}
            {sprint.status === 'ACTIVE' && (
              <button
                type="button"
                onClick={() => onLifecycle('complete')}
                disabled={actionLoading}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                {actionLoading ? (
                  <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                ) : (
                  <Check size={14} aria-hidden="true" />
                )}
                {actionLoading ? 'Completing...' : 'Complete sprint'}
              </button>
            )}
            <button
              type="button"
              onClick={onEdit}
              disabled={actionLoading}
              className="rounded-lg border border-line p-2 text-quiet hover:bg-canvas disabled:opacity-50"
              aria-label="Edit sprint"
              title="Edit sprint"
            >
              <Edit2 size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onDelete}
              disabled={actionLoading}
              className="rounded-lg border border-line p-2 text-red-500 hover:bg-red-50 disabled:opacity-50 dark:hover:bg-red-950/30"
              aria-label="Delete sprint"
              title="Delete sprint"
            >
              <Trash2 size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-line p-2 text-quiet hover:bg-canvas"
              aria-label="Close sprint details"
              title="Close sprint details"
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-xl bg-canvas p-3">
            <div className="flex items-center gap-2 text-xs text-quiet">
              <ListChecks size={14} aria-hidden="true" />
              Total tasks
            </div>
            <p className="mt-1 text-lg font-semibold">
              {detailLoading ? '...' : totalTasks}
            </p>
          </div>
          <div className="rounded-xl bg-canvas p-3">
            <div className="flex items-center gap-2 text-xs text-quiet">
              <CheckCircle2 size={14} aria-hidden="true" />
              Completed
            </div>
            <p className="mt-1 text-lg font-semibold">
              {detailLoading ? '...' : completedTasks}
            </p>
          </div>
          <div className="rounded-xl bg-canvas p-3">
            <div className="flex items-center gap-2 text-xs text-quiet">
              <Activity size={14} aria-hidden="true" />
              In progress
            </div>
            <p className="mt-1 text-lg font-semibold">
              {detailLoading ? '...' : inProgressTasks}
            </p>
          </div>
          <div className="rounded-xl bg-canvas p-3" title="Tasks still in Todo status">
            <div className="flex items-center gap-2 text-xs text-quiet">
              <Hourglass size={14} aria-hidden="true" />
              Remaining
            </div>
            <p className="mt-1 text-lg font-semibold">
              {detailLoading ? '...' : remainingTasks}
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-line bg-canvas/60 p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold">Completion</span>
            <span className="text-quiet">
              {detailLoading
                ? 'Loading...'
                : `${progress}% · ${completedTasks} of ${totalTasks} tasks`}
            </span>
          </div>
          <div
            className="h-2 overflow-hidden rounded-full bg-canvas"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Sprint task completion"
          >
            <div
              className="h-full rounded-full bg-brand transition-[width] duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-quiet">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays size={13} aria-hidden="true" />
              {dateLabel(sprint.startDate)} – {dateLabel(sprint.endDate)}
            </span>
            {durationDays !== null && (
              <span>
                {durationDays} {durationDays === 1 ? 'day' : 'days'} duration
              </span>
            )}
            {remainingLabel && <span>{remainingLabel}</span>}
          </div>
        </div>
      </div>

      <div className="p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="font-bold">Sprint backlog</h4>
            <p className="mt-1 text-xs text-quiet">Tasks included in this sprint.</p>
          </div>
          {sprint.status !== 'COMPLETED' && (
            <button
              type="button"
              onClick={onToggleTaskPicker}
              disabled={actionLoading}
              className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-xs font-semibold hover:bg-canvas disabled:opacity-50"
            >
              <CirclePlus size={14} aria-hidden="true" />
              {showTaskPicker ? 'Close task picker' : 'Add tasks'}
            </button>
          )}
        </div>

        {detailError && (
          <div
            className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
            role="alert"
          >
            <span>{detailError}</span>
            <button
              type="button"
              onClick={onRetryDetail}
              className="inline-flex items-center gap-1 font-semibold underline"
            >
              <RotateCw size={13} aria-hidden="true" />
              Retry
            </button>
          </div>
        )}
        {taskStatusError && (
          <p className="mt-3 text-sm text-red-600 dark:text-red-300" role="alert">
            {taskStatusError}
          </p>
        )}

        {showTaskPicker && (
          <div className="mt-4 rounded-xl border border-line bg-canvas p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h5 className="text-sm font-semibold">Select project tasks</h5>
                <p className="mt-0.5 text-xs text-quiet">
                  Tasks already in another sprint are hidden.
                </p>
              </div>
              <button
                type="button"
                onClick={onCloseTaskPicker}
                className="rounded-md p-1 text-quiet hover:bg-panel"
                aria-label="Close task picker"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            {assignmentError && (
              <div
                className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm text-red-600 dark:text-red-300"
                role="alert"
              >
                <span>{assignmentError}</span>
                <button
                  type="button"
                  onClick={onRetryAssignments}
                  className="font-semibold underline"
                >
                  Retry
                </button>
              </div>
            )}
            {assignmentLoading ? (
              <div
                className="grid min-h-24 place-items-center text-sm text-quiet"
                role="status"
              >
                <span className="flex items-center gap-2">
                  <Loader2 size={16} className="animate-spin" />
                  Checking sprint assignments...
                </span>
              </div>
            ) : (
              <>
                <div className="max-h-64 space-y-2 overflow-y-auto">
                  {assignableTasks.map((task) => (
                    <label
                      key={task.id}
                      className="flex cursor-pointer items-center gap-3 rounded-lg border border-line bg-panel p-3 text-sm hover:border-brand"
                    >
                      <input
                        type="checkbox"
                        checked={selectedTaskIds.includes(task.id)}
                        onChange={() => onToggleTask(task.id)}
                        className="accent-[var(--color-brand)]"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{task.title}</span>
                        <span className="mt-0.5 block text-xs text-quiet">
                          {taskStatusLabel(task.status)} · {task.priority.toLowerCase()} priority
                          {task.dueDate ? ` · Due ${dateLabel(task.dueDate)}` : ''}
                        </span>
                      </span>
                    </label>
                  ))}
                  {assignableTasks.length === 0 && (
                    <p className="py-5 text-center text-sm text-quiet">
                      No unassigned tasks available in this project.
                    </p>
                  )}
                </div>
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={onAssignTasks}
                    disabled={
                      selectedTaskIds.length === 0 ||
                      actionLoading ||
                      Boolean(assignmentError)
                    }
                    className="rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
                  >
                    {actionLoading
                      ? 'Assigning...'
                      : `Assign ${selectedTaskIds.length || ''} task${selectedTaskIds.length === 1 ? '' : 's'}`}
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {detailLoading ? (
          <div
            className="grid min-h-32 place-items-center text-sm text-quiet"
            role="status"
          >
            <span className="flex items-center gap-2">
              <Loader2 size={16} className="animate-spin" />
              Loading sprint tasks...
            </span>
          </div>
        ) : (
          <div className="mt-4 space-y-2">
            {sprintTasks.map((task) => {
              const assignees = task.assignees?.map(({ user }) => user) ?? []
              const statusColor =
                task.status === 'DONE'
                  ? 'bg-emerald-500'
                  : task.status === 'IN_PROGRESS'
                    ? 'bg-blue-500'
                    : 'bg-slate-400'
              return (
                <article
                  key={task.id}
                  className="grid gap-3 rounded-xl border border-line p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-4"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${statusColor}`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm font-semibold">{task.title}</p>
                      <div className="mt-1 flex flex-wrap gap-x-2 gap-y-1 text-xs text-quiet">
                        <span>{task.priority.toLowerCase()} priority</span>
                        {task.dueDate && <span>Due {dateLabel(task.dueDate)}</span>}
                      </div>
                      {assignees.length > 0 ? (
                        <div
                          className="mt-2 flex flex-wrap items-center gap-1.5"
                          aria-label="Assignees"
                        >
                          <Users size={13} className="text-quiet" aria-hidden="true" />
                          {assignees.map((assignee) => (
                            <span
                              key={assignee.id}
                              className="max-w-48 truncate rounded-full bg-canvas px-2 py-1 text-[11px] text-quiet"
                              title={assignee.email}
                            >
                              {assignee.displayName || assignee.email}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-2 text-[11px] text-quiet">Unassigned</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 sm:justify-end">
                    <label className="flex items-center gap-2 text-xs text-quiet">
                      <span className="sm:sr-only">Status</span>
                      <select
                        value={task.status}
                        onChange={(event) =>
                          onTaskStatus(task.id, event.target.value as TaskStatus)
                        }
                        disabled={
                          taskStatusSavingId !== null ||
                          actionLoading ||
                          sprint.status === 'COMPLETED'
                        }
                        aria-label={`Change status for ${task.title}`}
                        className="h-9 rounded-md border border-line bg-canvas px-2 text-xs text-ink disabled:opacity-60"
                      >
                        <option value="TODO">Todo</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="DONE">Done</option>
                      </select>
                      {taskStatusSavingId === task.id && (
                        <Loader2
                          size={15}
                          className="animate-spin"
                          aria-label="Saving status"
                        />
                      )}
                    </label>
                    {sprint.status !== 'COMPLETED' && (
                      <button
                        type="button"
                        onClick={() => onRemoveTask(task.id)}
                        disabled={removingTaskId !== null || actionLoading}
                        className="rounded-md p-2 text-quiet hover:bg-red-50 hover:text-red-500 disabled:opacity-50 dark:hover:bg-red-950/30"
                        aria-label={`Remove ${task.title} from sprint`}
                        title="Remove from sprint"
                      >
                        {removingTaskId === task.id ? (
                          <Loader2 size={15} className="animate-spin" />
                        ) : (
                          <X size={15} aria-hidden="true" />
                        )}
                      </button>
                    )}
                  </div>
                </article>
              )
            })}
            {sprintTasks.length === 0 && (
              <div className="rounded-xl border border-dashed border-line py-10 text-center">
                <Flag size={22} className="mx-auto text-quiet" aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold">Backlog is empty</p>
                <p className="mt-1 text-xs text-quiet">
                  Add project tasks to start planning this sprint.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
