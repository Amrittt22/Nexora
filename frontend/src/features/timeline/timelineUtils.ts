import type { TaskStatus } from '../../app/types'
import type { SprintStatus } from '../../services/sprint.service'

export type ZoomLevel = 'week' | 'month'

export type TimelineDay = {
  date: Date
  key: string
}

export const DAY_MS = 24 * 60 * 60 * 1000

export const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate())

export const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)

export const differenceInDays = (a: Date, b: Date) =>
  Math.round((startOfDay(a).getTime() - startOfDay(b).getTime()) / DAY_MS)

export const formatDate = (date: string | Date) =>
  new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  })

export const dateKey = (date: Date) =>
  `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`

export const sprintStatusStyles: Record<SprintStatus, string> = {
  PLANNED: 'bg-slate-400/20 text-slate-600 dark:text-slate-300',
  ACTIVE: 'bg-violet-500/15 text-violet-600 dark:text-violet-300',
  COMPLETED: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
}

export const taskStatusStyles: Record<TaskStatus, string> = {
  TODO: 'bg-slate-400',
  IN_PROGRESS: 'bg-amber-400',
  DONE: 'bg-emerald-500',
}

export const taskStatusLabels: Record<TaskStatus, string> = {
  TODO: 'Todo',
  IN_PROGRESS: 'In progress',
  DONE: 'Done',
}
