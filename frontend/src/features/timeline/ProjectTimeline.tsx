import { useMemo, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Clock3,
  ListFilter,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'

import type { Sprint, SprintStatus } from '../../services/sprint.service'
import type { Task, TaskStatus } from '../../app/types'
import { getTimelineTaskGroups } from './taskGrouping'

type ZoomLevel = 'week' | 'month'

type Props = {
  projectName: string
  sprints: Sprint[]
  tasks: Task[]
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  onOpenSprint?: (sprint: Sprint) => void
  onEditTask?: (task: Task) => void
}

type TimelineDay = {
  date: Date
  key: string
}

const DAY_MS = 24 * 60 * 60 * 1000

const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate())

const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)

const differenceInDays = (a: Date, b: Date) =>
  Math.round((startOfDay(a).getTime() - startOfDay(b).getTime()) / DAY_MS)

const formatDate = (date: string | Date) =>
  new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  })

const dateKey = (date: Date) =>
  `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`

const statusStyles: Record<SprintStatus, string> = {
  PLANNED: 'bg-slate-400/20 text-slate-600 dark:text-slate-300',
  ACTIVE: 'bg-violet-500/15 text-violet-600 dark:text-violet-300',
  COMPLETED: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
}

const taskStatusStyles: Record<TaskStatus, string> = {
  TODO: 'bg-slate-400',
  IN_PROGRESS: 'bg-amber-400',
  DONE: 'bg-emerald-500',
}

const taskStatusLabels: Record<TaskStatus, string> = {
  TODO: 'Todo',
  IN_PROGRESS: 'In progress',
  DONE: 'Done',
}

export default function ProjectTimeline({
  projectName,
  sprints,
  tasks,
  loading = false,
  error = null,
  onRetry,
  onOpenSprint,
  onEditTask,
}: Props) {
  const [zoom, setZoom] = useState<ZoomLevel>('month')
  const [offset, setOffset] = useState(0)
  const [sprintFilter, setSprintFilter] = useState<SprintStatus | 'ALL'>('ALL')
  const [taskFilter, setTaskFilter] = useState<TaskStatus | 'ALL'>('ALL')

  const today = startOfDay(new Date())

  const visibleSprints = useMemo(() => {
    return sprints
      .filter((sprint) =>
        sprintFilter === 'ALL' ? true : sprint.status === sprintFilter,
      )
      .sort(
        (a, b) =>
          new Date(a.startDate).getTime() -
          new Date(b.startDate).getTime(),
      )
  }, [sprints, sprintFilter])

  const totalTasks = tasks.length
  const completedTasks = tasks.filter((task) => task.status === 'DONE').length
  const activeSprints = sprints.filter((s) => s.status === 'ACTIVE').length
  const completedSprints = sprints.filter((s) => s.status === 'COMPLETED').length

  const range = useMemo(() => {
    const duration = zoom === 'week' ? 21 : 90
    const allDates = sprints.flatMap((sprint) => [
      startOfDay(new Date(sprint.startDate)).getTime(),
      startOfDay(new Date(sprint.endDate)).getTime(),
    ])

    let start = addDays(today, -14)
    let end = addDays(today, duration - 15)

    if (allDates.length) {
      const earliest = new Date(Math.min(...allDates))
      const latest = new Date(Math.max(...allDates))

      start = new Date(Math.min(start.getTime(), earliest.getTime()))
      end = new Date(Math.max(end.getTime(), latest.getTime()))
    }

    if (offset !== 0) {
      const shift = zoom === 'week' ? 21 : 30
      start = addDays(start, offset * shift)
      end = addDays(end, offset * shift)
    }

    return { start, end }
  }, [sprints, today, zoom, offset])

  const days = useMemo<TimelineDay[]>(() => {
    const count = differenceInDays(range.end, range.start) + 1

    return Array.from({ length: count }, (_, index) => {
      const date = addDays(range.start, index)
      return { date, key: dateKey(date) }
    })
  }, [range])

  const totalDays = days.length
  const todayPosition = differenceInDays(today, range.start)
  const showToday = todayPosition >= 0 && todayPosition < totalDays

  const getPosition = (date: Date) =>
    differenceInDays(date, range.start)

  const getSprintBar = (sprint: Sprint) => {
    const sprintStart = startOfDay(new Date(sprint.startDate))
    const sprintEnd = startOfDay(new Date(sprint.endDate))

    const start = Math.max(0, getPosition(sprintStart))
    const end = Math.min(totalDays - 1, getPosition(sprintEnd))

    if (end < 0 || start >= totalDays || end < start) return null

    return {
      left: `${(start / totalDays) * 100}%`,
      width: `${((end - start + 1) / totalDays) * 100}%`,
    }
  }

  const getTaskPosition = (dueDate: string | null | undefined) => {
    if (!dueDate) return null

    const position = getPosition(startOfDay(new Date(dueDate)))

    if (position < 0 || position >= totalDays) return null

    return `${((position + 0.5) / totalDays) * 100}%`
  }

  const goToday = () => setOffset(0)

  const navigate = (direction: number) => {
    setOffset((current) => current + direction)
  }

  const standaloneTasks = getTimelineTaskGroups(tasks, '', taskFilter).unassignedTasks

  const monthGroups = useMemo(() => {
    const groups: { label: string; start: number; count: number }[] = []

    days.forEach((day, index) => {
      const label = day.date.toLocaleDateString('en-IN', {
        month: 'short',
        year: 'numeric',
      })

      const last = groups[groups.length - 1]

      if (last?.label === label) {
        last.count += 1
      } else {
        groups.push({ label, start: index, count: 1 })
      }
    })

    return groups
  }, [days])

  if (loading) {
    return (
      <div className="flex min-h-72 items-center justify-center text-sm text-quiet">
        Loading project timeline...
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-6">
        <p className="text-sm text-rose-500">{error}</p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="mt-3 rounded-lg border border-line px-3 py-2 text-xs"
          >
            Retry
          </button>
        )}
      </div>
    )
  }

  return (
    <section className="space-y-6 pt-6">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <CalendarDays size={19} className="text-brand" />
            <h2 className="font-display text-xl font-bold">
              Project Timeline
            </h2>
          </div>
          <p className="mt-1 text-xs text-quiet">
            Track {projectName}'s sprints and task deadlines.
          </p>
        </div>

        <button
          onClick={goToday}
          className="rounded-lg border border-line px-3 py-2 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5"
        >
          Today
        </button>
      </header>

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Total sprints" value={sprints.length} />
        <StatCard label="Active sprints" value={activeSprints} />
        <StatCard label="Completed sprints" value={completedSprints} />
        <StatCard
          label="Completed tasks"
          value={`${completedTasks}/${totalTasks}`}
        />
      </div>

      {/* Filters and controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-panel p-3">
        <div className="flex flex-wrap items-center gap-2">
          <ListFilter size={15} className="text-quiet" />

          <select
            value={sprintFilter}
            onChange={(e) =>
              setSprintFilter(e.target.value as SprintStatus | 'ALL')
            }
            className="h-9 rounded-lg border border-line bg-canvas px-2 text-xs"
            aria-label="Filter sprints"
          >
            <option value="ALL">All sprints</option>
            <option value="PLANNED">Planned</option>
            <option value="ACTIVE">Active</option>
            <option value="COMPLETED">Completed</option>
          </select>

          <select
            value={taskFilter}
            onChange={(e) =>
              setTaskFilter(e.target.value as TaskStatus | 'ALL')
            }
            className="h-9 rounded-lg border border-line bg-canvas px-2 text-xs"
            aria-label="Filter tasks"
          >
            <option value="ALL">All task statuses</option>
            <option value="TODO">Todo</option>
            <option value="IN_PROGRESS">In progress</option>
            <option value="DONE">Done</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setZoom('week')}
            className={`rounded-lg px-3 py-2 text-xs ${
              zoom === 'week'
                ? 'bg-brand text-white'
                : 'border border-line text-quiet'
            }`}
          >
            <ZoomIn size={13} className="mr-1 inline" />
            Week
          </button>

          <button
            onClick={() => setZoom('month')}
            className={`rounded-lg px-3 py-2 text-xs ${
              zoom === 'month'
                ? 'bg-brand text-white'
                : 'border border-line text-quiet'
            }`}
          >
            <ZoomOut size={13} className="mr-1 inline" />
            Month
          </button>

          <button
            onClick={() => navigate(-1)}
            className="grid h-9 w-9 place-items-center rounded-lg border border-line"
            aria-label="Previous timeline period"
          >
            <ChevronLeft size={16} />
          </button>

          <button
            onClick={() => navigate(1)}
            className="grid h-9 w-9 place-items-center rounded-lg border border-line"
            aria-label="Next timeline period"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-[11px] text-quiet">
        <Legend color="bg-slate-400" label="Todo" />
        <Legend color="bg-amber-400" label="In progress" />
        <Legend color="bg-emerald-500" label="Done" />
        <Legend color="bg-violet-500" label="Active sprint" />
      </div>

      {/* Timeline */}
      <div className="overflow-hidden rounded-xl border border-line bg-panel">
        <div className="overflow-x-auto">
          <div className="min-w-[900px]">
            {/* Timeline header */}
            <div className="sticky top-0 z-20 flex border-b border-line bg-panel">
              <div className="sticky left-0 z-30 flex w-64 shrink-0 items-center border-r border-line bg-panel px-4 py-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-quiet">
                  Sprint / Task
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex h-8 border-b border-line">
                  {monthGroups.map((group) => (
                    <div
                      key={`${group.label}-${group.start}`}
                      style={{ width: `${(group.count / totalDays) * 100}%` }}
                      className="truncate border-r border-line px-2 py-2 text-[10px] font-semibold text-quiet"
                    >
                      {group.label}
                    </div>
                  ))}
                </div>

                <div
                  className="grid h-9"
                  style={{ gridTemplateColumns: `repeat(${totalDays}, minmax(0, 1fr))` }}
                >
                  {days.map(({ date, key }) => (
                    <div
                      key={key}
                      className={`flex flex-col items-center justify-center border-r border-line/70 text-[9px] ${
                        date.toDateString() === today.toDateString()
                          ? 'bg-brand/10 text-brand'
                          : 'text-quiet'
                      }`}
                    >
                      <span>{date.toLocaleDateString('en-IN', { weekday: 'short' }).slice(0, 1)}</span>
                      <span className="font-semibold">{date.getDate()}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Sprint rows */}
            {visibleSprints.length === 0 && (
              <div className="p-12 text-center text-sm text-quiet">
                No sprints found for this filter.
              </div>
            )}

            {visibleSprints.map((sprint) => {
              const bar = getSprintBar(sprint)
              const taskGroups = getTimelineTaskGroups(tasks, sprint.id, taskFilter)
              const sprintTasks = taskGroups.visibleAssignedTasks
              const { completed, total } = taskGroups
              const progress = total ? Math.round((completed / total) * 100) : 0

              return (
                <div key={sprint.id}>
                  <div className="flex min-h-[76px] border-b border-line">
                    <div className="sticky left-0 z-10 flex w-64 shrink-0 items-center border-r border-line bg-panel px-4">
                      <button
                        type="button"
                        onClick={() => onOpenSprint?.(sprint)}
                        className="min-w-0 text-left"
                      >
                        <span className="block truncate text-xs font-semibold hover:text-brand">
                          {sprint.name}
                        </span>
                        <span className="mt-1 flex items-center gap-2">
                          <span className={`rounded px-1.5 py-0.5 text-[9px] font-semibold ${statusStyles[sprint.status]}`}>
                            {sprint.status}
                          </span>
                          <span className="text-[9px] text-quiet">
                            {progress}% complete
                          </span>
                        </span>
                        <span className="mt-1 block text-[9px] text-quiet">
                          {formatDate(sprint.startDate)} – {formatDate(sprint.endDate)}
                        </span>
                      </button>
                    </div>

                    <div className="relative min-h-[76px] flex-1">
                      <TimelineGrid days={days} />

                      {showToday && (
                        <TodayLine position={todayPosition} total={totalDays} />
                      )}

                      {bar && (
                        <button
                          type="button"
                          title={`${sprint.name}: ${progress}% complete`}
                          onClick={() => onOpenSprint?.(sprint)}
                          style={bar}
                          className={`absolute top-1/2 z-[2] h-7 -translate-y-1/2 overflow-hidden rounded-md ${
                            sprint.status === 'COMPLETED'
                              ? 'bg-emerald-500/20'
                              : sprint.status === 'ACTIVE'
                                ? 'bg-violet-500/20'
                                : 'bg-slate-400/20'
                          }`}
                        >
                          <span
                            className={`absolute inset-y-0 left-0 ${
                              sprint.status === 'COMPLETED'
                                ? 'bg-emerald-500'
                                : sprint.status === 'ACTIVE'
                                  ? 'bg-violet-500'
                                  : 'bg-slate-500'
                            }`}
                            style={{ width: `${progress}%` }}
                          />
                          <span className="relative z-10 truncate px-2 text-[9px] font-semibold text-ink">
                            {sprint.name}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  {sprintTasks.map((task) => {
                    const position = getTaskPosition(task.dueDate)

                    return (
                      <div
                        key={task.id}
                        className="flex min-h-[48px] border-b border-line/70 last:border-b-0"
                      >
                        <div className="sticky left-0 z-10 flex w-64 shrink-0 items-center gap-2 border-r border-line bg-panel px-4 pl-8">
                          <span className={`h-2 w-2 shrink-0 rounded-full ${taskStatusStyles[task.status]}`} />
                          <button
                            type="button"
                            onClick={() => {
                              const projectTask = tasks.find(
                                (projectTask) => projectTask.id === task.id,
                              )
                              if (projectTask) onEditTask?.(projectTask)
                            }}
                            className="min-w-0 truncate text-left text-[11px] text-quiet hover:text-brand"
                            aria-label={`${task.title} — ${taskStatusLabels[task.status]}`}
                          >
                            {task.title}
                          </button>
                        </div>

                        <div className="relative min-h-[48px] flex-1">
                          <TimelineGrid days={days} />

                          {showToday && (
                            <TodayLine position={todayPosition} total={totalDays} />
                          )}

                          {position && (
                            <button
                              type="button"
                              onClick={() => {
                                const projectTask = tasks.find(
                                  (projectTask) => projectTask.id === task.id,
                                )
                                if (projectTask) onEditTask?.(projectTask)
                              }}
                              title={`${task.title} — ${task.dueDate ? formatDate(task.dueDate) : ''}`}
                              style={{ left: position }}
                              className="absolute top-1/2 z-[3] flex -translate-x-1/2 -translate-y-1/2 items-center gap-1"
                            >
                              <span className={`h-3 w-3 rounded-full border-2 border-panel shadow ${taskStatusStyles[task.status]}`} />
                              <span className="whitespace-nowrap rounded bg-panel px-1.5 py-1 text-[9px] text-quiet shadow">
                                {formatDate(task.dueDate!)}
                              </span>
                            </button>
                          )}

                          {!position && task.dueDate && (
                            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[9px] text-quiet">
                              Outside visible range
                            </span>
                          )}

                          {!task.dueDate && (
                            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[9px] text-quiet">
                              No due date
                            </span>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
            })}

            {/* Unassigned tasks */}
            {standaloneTasks.length > 0 && (
              <>
                <div className="border-t border-line bg-black/[.025] px-4 py-3 dark:bg-white/[.025]">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-quiet">
                    Tasks not assigned to a sprint
                  </span>
                </div>

                {standaloneTasks.map((task) => {
                  const position = getTaskPosition(task.dueDate)

                  return (
                    <div key={task.id} className="flex min-h-[48px] border-b border-line/70">
                      <div className="sticky left-0 z-10 flex w-64 shrink-0 items-center gap-2 border-r border-line bg-panel px-4 pl-8">
                        <span className={`h-2 w-2 rounded-full ${taskStatusStyles[task.status]}`} />
                        <button
                          type="button"
                          onClick={() => onEditTask?.(task)}
                          className="truncate text-left text-[11px] text-quiet hover:text-brand"
                          aria-label={`${task.title} — ${taskStatusLabels[task.status]}`}
                        >
                          {task.title}
                        </button>
                      </div>

                      <div className="relative min-h-[48px] flex-1">
                        <TimelineGrid days={days} />
                        {showToday && (
                          <TodayLine position={todayPosition} total={totalDays} />
                        )}
                        {position && (
                          <button
                            type="button"
                            onClick={() => onEditTask?.(task)}
                            style={{ left: position }}
                            className="absolute top-1/2 z-[3] flex -translate-x-1/2 -translate-y-1/2 items-center gap-1"
                          >
                            <span className={`h-3 w-3 rounded-full border-2 border-panel ${taskStatusStyles[task.status]}`} />
                            <span className="whitespace-nowrap rounded bg-panel px-1.5 py-1 text-[9px] text-quiet shadow">
                              {formatDate(task.dueDate!)}
                            </span>
                          </button>
                        )}
                        {!task.dueDate && (
                          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[9px] text-quiet">
                            No due date
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-quiet">
        <span className="flex items-center gap-1">
          <Clock3 size={12} />
          Dates are displayed in your local timezone.
        </span>
        <span>
          {visibleSprints.length} sprints · {tasks.length} project tasks
        </span>
      </div>
    </section>
  )
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-line bg-panel p-4">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-quiet">
        {label}
      </p>
      <p className="mt-2 font-display text-2xl font-bold tabular-nums">
        {value}
      </p>
    </div>
  )
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`h-2 w-2 rounded-full ${color}`} />
      {label}
    </span>
  )
}

function TimelineGrid({ days }: { days: TimelineDay[] }) {
  return (
    <div
      className="pointer-events-none absolute inset-0 grid"
      style={{
        gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))`,
      }}
    >
      {days.map(({ key }) => (
        <div key={key} className="border-r border-line/40" />
      ))}
    </div>
  )
}

function TodayLine({
  position,
  total,
}: {
  position: number
  total: number
}) {
  return (
    <div
      className="pointer-events-none absolute inset-y-0 z-[4] border-l-2 border-rose-500"
      style={{ left: `${((position + 0.5) / total) * 100}%` }}
    >
      <span className="absolute left-1 top-1 whitespace-nowrap rounded bg-rose-500 px-1.5 py-0.5 text-[8px] font-bold text-white">
        Today
      </span>
    </div>
  )
}
