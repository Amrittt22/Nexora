import type { TaskStatus } from '../../app/types'
import type { SprintStatus } from '../../services/sprint.service'

export const sprintStatusStyles: Record<SprintStatus, string> = {
  PLANNED: 'bg-slate-100 text-slate-700 dark:bg-slate-700/40 dark:text-slate-200',
  ACTIVE: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  COMPLETED: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
}

export function dateLabel(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date unavailable'

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function dateInput(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 16)
}

export function toIso(value: string) {
  return new Date(value).toISOString()
}

export function sprintDuration(startDate: string, endDate: string) {
  const start = new Date(startDate).getTime()
  const end = new Date(endDate).getTime()
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return null
  }
  return Math.max(1, Math.ceil((end - start) / 86_400_000))
}

export function daysRemaining(endDate: string, status: SprintStatus) {
  if (status === 'COMPLETED') return null
  const end = new Date(endDate).getTime()
  if (!Number.isFinite(end)) return null
  const days = Math.ceil((end - Date.now()) / 86_400_000)
  if (days < 0) return 'Past end date'
  return days === 0 ? 'Ends today' : `${days} ${days === 1 ? 'day' : 'days'} left`
}

export function taskStatusLabel(status: TaskStatus) {
  return status === 'IN_PROGRESS' ? 'In progress' : status === 'DONE' ? 'Done' : 'Todo'
}
