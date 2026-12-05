import type { Label, TaskPriority, TaskStatus, WorkspaceMember } from '../../app/types'

export type LabelPickerProps = {
  labels: Label[]
  selectedLabelIds: string[]
  onToggle: (labelId: string) => void
  newLabelName: string
  newLabelColor: string
  onNewLabelNameChange: (value: string) => void
  onNewLabelColorChange: (value: string) => void
  onCreateLabel: () => void
  isCreating: boolean
  isLoading: boolean
  error: string | null
  onRetry: () => void
}

export type TaskFormLabels = Pick<
  LabelPickerProps,
  | 'labels'
  | 'newLabelName'
  | 'newLabelColor'
  | 'onNewLabelNameChange'
  | 'onNewLabelColorChange'
  | 'onCreateLabel'
  | 'isCreating'
  | 'isLoading'
  | 'error'
  | 'onRetry'
>

export type TaskFormAssignees = {
  members: WorkspaceMember[]
  selectedAssigneeIds: string[]
  onToggleAssignee: (userId: string) => void
  isLoadingMembers: boolean
}

export function LabelPicker({
  labels,
  selectedLabelIds,
  onToggle,
  newLabelName,
  newLabelColor,
  onNewLabelNameChange,
  onNewLabelColorChange,
  onCreateLabel,
  isCreating,
  isLoading,
  error,
  onRetry,
}: LabelPickerProps) {
  return (
    <section className="mt-4 space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-quiet">
          Labels
        </p>
        <span className="text-xs text-quiet">{selectedLabelIds.length} selected</span>
      </div>
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-2" role="alert">
          <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
          <button type="button" onClick={onRetry} className="text-sm font-semibold text-brand">
            Retry
          </button>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {isLoading ? (
          <span className="text-sm text-quiet" role="status">Loading labels…</span>
        ) : error ? null : labels.length === 0 ? (
          <span className="text-sm text-quiet">Create your first label below.</span>
        ) : labels.map((label) => {
          const selected = selectedLabelIds.includes(label.id)
          return (
            <button
              key={label.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onToggle(label.id)}
              className={`flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${selected ? 'bg-black/[.05] dark:bg-white/[.1]' : 'border-transparent bg-black/[.03] dark:bg-white/[.05]'}`}
              style={{ borderColor: selected ? label.color : undefined, color: label.color }}
            >
              <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ backgroundColor: label.color }} />
              {label.name}
            </button>
          )
        })}
      </div>
      <div className="flex items-center gap-2">
        <input aria-label="New label name" value={newLabelName} onChange={(event) => onNewLabelNameChange(event.target.value)} placeholder="New label" maxLength={40} className="min-w-0 flex-1 rounded-md border border-line bg-transparent px-3 py-2 text-sm outline-none focus:border-brand" />
        <input type="color" value={newLabelColor} onChange={(event) => onNewLabelColorChange(event.target.value)} aria-label="Label color" className="h-9 w-10 cursor-pointer rounded border border-line bg-transparent p-1" />
        <button type="button" onClick={onCreateLabel} disabled={isCreating || newLabelName.trim().length < 2} className="rounded-md bg-brand px-3 py-2 text-sm font-medium text-white disabled:opacity-50">{isCreating ? 'Adding…' : 'Add'}</button>
      </div>
    </section>
  )
}

export function AssigneePicker({
  members,
  selectedUserIds,
  onToggle,
  isLoading,
}: {
  members: WorkspaceMember[]
  selectedUserIds: string[]
  onToggle: (userId: string) => void
  isLoading: boolean
}) {
  return (
    <section className="mt-4 space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-quiet">
          Assignees
        </p>

        <span className="text-xs text-quiet">
          {selectedUserIds.length} selected
        </span>
      </div>

      {isLoading ? (
        <p className="text-sm text-quiet" role="status">Loading workspace members…</p>
      ) : members.length === 0 ? (
        <p className="text-sm text-quiet">
          No workspace members are available.
        </p>
      ) : (
        <div className="max-h-40 space-y-1 overflow-y-auto rounded-md border border-line bg-canvas p-1">
          {members.map((member) => {
            const isSelected = selectedUserIds.includes(member.id)
            const name = member.displayName?.trim() || member.email

            return (
              <button
                key={member.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onToggle(member.id)}
                className={`flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left transition ${isSelected
                    ? 'bg-brand-soft text-brand'
                    : 'hover:bg-black/[.04] dark:hover:bg-white/[.05]'
                  }`}
              >
                <span
                  aria-hidden="true"
                  className={`grid h-4 w-4 shrink-0 place-items-center rounded border ${isSelected
                      ? 'border-brand bg-brand text-white'
                      : 'border-line'
                    }`}
                >
                  {isSelected ? '✓' : ''}
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {name}
                  </span>

                  {member.displayName && (
                    <span className="block truncate text-xs text-quiet">
                      {member.email}
                    </span>
                  )}
                </span>

                <span className="text-[10px] font-semibold uppercase text-quiet">
                  {member.role.toLowerCase()}
                </span>
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}

export function TaskStatusPriorityChoices({
  status,
  priority,
  onStatus,
  onPriority,
}: {
  status: TaskStatus
  priority: TaskPriority
  onStatus: (value: TaskStatus) => void
  onPriority: (value: TaskPriority) => void
}) {
  return (
    <div className="mt-4 grid grid-cols-2 gap-3">
      <label className="text-sm font-medium">
        Status
        <select
          value={status}
          onChange={(event) => onStatus(event.target.value as TaskStatus)}
          className="mt-2 h-10 w-full rounded-md border border-line bg-canvas px-2 text-sm"
        >
          <option value="TODO">Todo</option>
          <option value="IN_PROGRESS">In progress</option>
          <option value="DONE">Done</option>
        </select>
      </label>
      <label className="text-sm font-medium">
        Priority
        <select
          value={priority}
          onChange={(event) => onPriority(event.target.value as TaskPriority)}
          className="mt-2 h-10 w-full rounded-md border border-line bg-canvas px-2 text-sm"
        >
          <option value="LOW">Low</option>
          <option value="MEDIUM">Medium</option>
          <option value="HIGH">High</option>
        </select>
      </label>
    </div>
  )
}
