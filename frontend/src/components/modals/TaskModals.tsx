import { useEffect, useState, type FormEvent } from 'react'
import { ApiRequestError, apiRequest } from '../../lib/api'
import type { Label, Task, TaskPriority, TaskStatus, TaskUpdateInput } from '../../app/types'
import { useCommentData } from '../../hooks/useCommentData'
import { useCommentRealtime } from '../../hooks/useCommentRealtime'
import TaskActivityTimeline from '../tasks/TaskActivityTimeline'
import TaskComments from '../tasks/TaskComments'
import {
  AssigneePicker,
  LabelPicker,
  TaskStatusPriorityChoices,
  type TaskFormAssignees,
  type TaskFormLabels,
} from '../tasks/TaskFormPickers'
import { Modal, ModalActions, ModalHeader } from '../ui/Modal'

export function CreateTaskModal({
  open,
  loading,
  projectName,
  labels,
  selectedLabelIds,
  onToggleLabel,
  members,
  selectedAssigneeIds,
  onToggleAssignee,
  isLoadingMembers,
  onClose,
  onSubmit,
  ...labelProps
}: {
  open: boolean
  loading: boolean
  projectName?: string
  labels: Label[]
  selectedLabelIds: string[]
  onToggleLabel: (id: string) => void
  onClose: () => void
  onSubmit: (input: {
    title: string
    description: string
    status: TaskStatus
    priority: TaskPriority
    labelIds: string[]
    assigneeIds: string[]
  }) => Promise<void>
} & TaskFormLabels &
  TaskFormAssignees) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState<TaskStatus>('TODO')
  const [priority, setPriority] = useState<TaskPriority>('MEDIUM')
  const [error, setError] = useState('')

  if (!open) return null

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (loading) return
    setError('')
    try {
      await onSubmit({
        title,
        description,
        status,
        priority,
        labelIds: selectedLabelIds,
        assigneeIds: selectedAssigneeIds,
      })

      setTitle('')
      setDescription('')
      setStatus('TODO')
      setPriority('MEDIUM')
      onClose()
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Could not create task.')
    }
  }

  return (
    <Modal title="Create a task" onClose={onClose}>
      <form
        onSubmit={(event) => void submit(event)}
        className="w-full max-w-md rounded-xl border border-line bg-panel p-5 shadow-xl"
      >
        <ModalHeader
          title="Create a task"
          subtitle={`Add work to ${projectName ?? 'your project'}.`}
          onClose={onClose}
        />
        {error && <p className="mt-3 text-sm text-rose-600" role="alert">{error}</p>}
        <label className="mt-5 block text-sm font-medium">
          Task title
          <input
            autoFocus
            minLength={2}
            maxLength={160}
            required
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="mt-2 h-10 w-full rounded-md border border-line bg-canvas px-3 text-sm outline-none focus:border-brand"
          />
        </label>
        <label className="mt-4 block text-sm font-medium">
          Description
          <textarea
            maxLength={2000}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className="mt-2 min-h-20 w-full resize-y rounded-md border border-line bg-canvas px-3 py-2 text-sm outline-none focus:border-brand"
          />
        </label>
        <TaskStatusPriorityChoices
          status={status}
          priority={priority}
          onStatus={setStatus}
          onPriority={setPriority}
        />
        <LabelPicker
          labels={labels}
          selectedLabelIds={selectedLabelIds}
          onToggle={onToggleLabel}
          {...labelProps}
        />
        <AssigneePicker
          members={members}
          selectedUserIds={selectedAssigneeIds}
          onToggle={onToggleAssignee}
          isLoading={isLoadingMembers}
        />
        <ModalActions
          loading={loading}
          label="Create task"
          onCancel={onClose}
        />
      </form>
    </Modal>
  )
}

type EditTaskModalProps = {
  task: Task | null
  initialSection?: 'details' | 'activity'
  updating: boolean
  deleting: boolean
  labels: Label[]
  selectedLabelIds: string[]
  onToggleLabel: (id: string) => void
  onClose: () => void
  onUpdate: (input: TaskUpdateInput) => Promise<void>
  onReloadLatest: (task: Task) => void
  onDelete: () => Promise<void>
} & TaskFormLabels &
  TaskFormAssignees

export function EditTaskModal({
  task,
  initialSection = 'details',
  updating,
  deleting,
  labels,
  selectedLabelIds,
  onToggleLabel,
  members,
  selectedAssigneeIds,
  onToggleAssignee,
  isLoadingMembers,
  onClose,
  onUpdate,
  onReloadLatest,
  onDelete,
  ...labelProps
}: EditTaskModalProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState<TaskStatus>('TODO')
  const [priority, setPriority] = useState<TaskPriority>('MEDIUM')
  const [dueDate, setDueDate] = useState('')
  const [section, setSection] = useState<
    'details' | 'activity' | 'comments'
  >('details')
  const [error, setError] = useState('')
  const [versionConflict, setVersionConflict] = useState(false)
  const [draftCopied, setDraftCopied] = useState(false)
  const sections = ['details', 'activity', 'comments'] as const
  const commentData = useCommentData(task?.id ?? null)

  useCommentRealtime({
    projectId: task?.projectId,
    taskId: task?.id,
    onCommentChanged: commentData.loadComments,
  })

  useEffect(() => {
    if (!task) return
    setSection(initialSection)
    setError('')
    setVersionConflict(false)
    setDraftCopied(false)
    setTitle(task.title)
    setDescription(task.description ?? '')
    setStatus(task.status)
    setPriority(task.priority)
    setDueDate(
      task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 16) : '',
    )
  }, [initialSection, task])

  if (!task) return null

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (updating) return
    setError('')
    try {
      await onUpdate({
        title,
        description: description || null,
        status,
        priority,
        dueDate: dueDate ? new Date(dueDate).toISOString() : null,
      })
      onClose()
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Could not update task.')
      setVersionConflict(submitError instanceof ApiRequestError && submitError.code === 'TASK_VERSION_CONFLICT')
    }
  }

  async function reloadLatest() {
    const taskId = task?.id
    const projectId = task?.projectId
    if (!taskId || !projectId) return
    const response = await apiRequest<{ tasks: Task[] }>(`/api/v1/projects/${projectId}/tasks`)
    const latest = response.tasks.find(candidate => candidate.id === taskId)
    if (!latest) {
      setError('This task is no longer available in the project.')
      return
    }
    onReloadLatest(latest)
  }

  async function copyDraft() {
    const draft = JSON.stringify({
      title,
      description,
      status,
      priority,
      dueDate,
      labelIds: selectedLabelIds,
      assigneeIds: selectedAssigneeIds,
    }, null, 2)
    try {
      await navigator.clipboard.writeText(draft)
      setDraftCopied(true)
    } catch {
      setError('Could not copy the draft. Select and copy the edited fields manually before loading the latest version.')
    }
  }

  return (
    <Modal title="Edit task" onClose={onClose}>
      <form
        onSubmit={(event) => void submit(event)}
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl border border-line bg-panel p-5 shadow-xl"
      >
        <ModalHeader
          title="Edit task"
          subtitle="Update the task details and progress."
          onClose={onClose}
        />
        {error && <p className="mt-3 text-sm text-rose-600" role="alert">{error}</p>}
        {versionConflict && (
          <div className="mt-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900" role="alert">
            <p>Another update was saved while you were editing. Your draft is still here.</p>
            <div className="mt-2 flex gap-3">
              <button type="button" className="underline" onClick={() => void copyDraft()}>
                {draftCopied ? 'Draft copied' : 'Copy unsaved draft'}
              </button>
              <button type="button" className="underline" onClick={() => void reloadLatest().catch(loadError => setError(loadError instanceof Error ? loadError.message : 'Could not reload latest task.'))}>Load latest version</button>
            </div>
          </div>
        )}
        <div
          className="mt-5 flex border-b border-line"
          role="tablist"
          aria-label="Task editor sections"
        >
          {sections.map((item, index) => (
            <button
              key={item}
              type="button"
              id={`edit-task-tab-${item}-${task.id}`}
              role="tab"
              aria-selected={section === item}
              aria-controls={`edit-task-panel-${task.id}`}
              tabIndex={section === item ? 0 : -1}
              onClick={() => setSection(item)}
              onKeyDown={(event) => {
                let nextIndex: number | null = null
                if (event.key === 'ArrowRight') {
                  nextIndex = (index + 1) % sections.length
                } else if (event.key === 'ArrowLeft') {
                  nextIndex = (index + sections.length - 1) % sections.length
                } else if (event.key === 'Home') {
                  nextIndex = 0
                } else if (event.key === 'End') {
                  nextIndex = sections.length - 1
                }

                if (nextIndex === null) return
                event.preventDefault()
                setSection(sections[nextIndex])
                const tabs =
                  event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(
                    '[role="tab"]',
                  )
                tabs?.[nextIndex]?.focus()
              }}
              className={`border-b-2 px-3 py-2 text-xs font-semibold capitalize ${section === item
                  ? 'border-brand text-brand'
                  : 'border-transparent text-quiet'
                }`}
            >
              {item}
            </button>
          ))}
        </div>

        <div
          id={`edit-task-panel-${task.id}`}
          role="tabpanel"
          aria-labelledby={`edit-task-tab-${section}-${task.id}`}
          tabIndex={0}
          className="mt-5"
        >
          {section === 'details' ? (
            <>
              <label className="block text-sm font-medium">
                Task title
                <input
                  autoFocus
                  minLength={2}
                  maxLength={160}
                  required
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  className="mt-2 h-10 w-full rounded-md border border-line bg-canvas px-3 text-sm outline-none focus:border-brand"
                />
              </label>
              <label className="mt-4 block text-sm font-medium">
                Description
                <textarea
                  maxLength={2000}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  className="mt-2 min-h-20 w-full resize-y rounded-md border border-line bg-canvas px-3 py-2 text-sm outline-none focus:border-brand"
                />
              </label>
              <TaskStatusPriorityChoices
                status={status}
                priority={priority}
                onStatus={setStatus}
                onPriority={setPriority}
              />
              <label className="mt-4 block text-sm font-medium">
                Due date
                <input
                  type="datetime-local"
                  value={dueDate}
                  onChange={(event) => setDueDate(event.target.value)}
                  className="mt-2 h-10 w-full rounded-md border border-line bg-canvas px-3 text-sm outline-none focus:border-brand"
                />
              </label>
              <LabelPicker
                labels={labels}
                selectedLabelIds={selectedLabelIds}
                onToggle={onToggleLabel}
                {...labelProps}
              />
              <AssigneePicker
                members={members}
                selectedUserIds={selectedAssigneeIds}
                onToggle={onToggleAssignee}
                isLoading={isLoadingMembers}
              />
              <div className="mt-5 flex justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setError('')
                    void onDelete().catch((deleteError: unknown) => {
                      setError(deleteError instanceof Error ? deleteError.message : 'Could not delete task.')
                    })
                  }}
                  disabled={deleting}
                  className="text-sm font-semibold text-rose-600"
                >
                  {deleting ? 'Deleting…' : 'Delete task'}
                </button>
                <ModalActions
                  loading={updating}
                  label="Save changes"
                  onCancel={onClose}
                />
              </div>
            </>
          ) : section === 'activity' ? (
            <TaskActivityTimeline
              taskId={task.id}
              labels={labels}
              members={members}
            />
          ) : (
            <TaskComments commentData={commentData} />
          )}
        </div>
      </form>
    </Modal>
  )
}
