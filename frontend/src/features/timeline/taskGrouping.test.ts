declare const describe: (name: string, run: () => void) => void
declare const it: (name: string, run: () => void) => void
declare const expect: (value: unknown) => any

import type { Task } from '../../app/types'
import { getTimelineTaskGroups } from './taskGrouping'

const task = (id: string, sprintId: string | null, status: Task['status'] = 'TODO'): Task => ({
  id,
  title: id,
  description: null,
  status,
  priority: 'MEDIUM',
  version: 1,
  dueDate: null,
  sprintId,
  projectId: 'project-1',
  createdAt: '',
  updatedAt: '',
  labels: [],
  assignees: [],
})

describe('timeline task grouping', () => {
  it('shows an assigned task inside its sprint', () => {
    const groups = getTimelineTaskGroups([task('a', 'sprint-1')], 'sprint-1', 'ALL')
    expect(groups.visibleAssignedTasks.map(({ id }) => id)).toEqual(['a'])
  })

  it('does not show an assigned task in unassigned tasks', () => {
    const groups = getTimelineTaskGroups([task('a', 'sprint-1')], 'sprint-1', 'ALL')
    expect(groups.unassignedTasks).toEqual([])
  })

  it('includes null and undefined sprint assignments in unassigned tasks', () => {
    const groups = getTimelineTaskGroups(
      [task('null', null), { ...task('undefined', null), sprintId: undefined }],
      'sprint-1',
      'ALL',
    )
    expect(groups.unassignedTasks.map(({ id }) => id)).toEqual(['null', 'undefined'])
  })

  it('reports 50 percent completion with one of two tasks done', () => {
    const groups = getTimelineTaskGroups(
      [task('done', 'sprint-1', 'DONE'), task('todo', 'sprint-1')],
      'sprint-1',
      'ALL',
    )
    expect(Math.round((groups.completed / groups.total) * 100)).toBe(50)
  })

  it('reports 100 percent after the second task is done', () => {
    const groups = getTimelineTaskGroups(
      [task('one', 'sprint-1', 'DONE'), task('two', 'sprint-1', 'DONE')],
      'sprint-1',
      'ALL',
    )
    expect(Math.round((groups.completed / groups.total) * 100)).toBe(100)
  })

  it('moves a removed task into unassigned tasks', () => {
    const groups = getTimelineTaskGroups([task('removed', null)], 'sprint-1', 'ALL')
    expect(groups.visibleAssignedTasks).toEqual([])
    expect(groups.unassignedTasks.map(({ id }) => id)).toEqual(['removed'])
  })

  it('excludes tasks assigned to another sprint from progress', () => {
    const groups = getTimelineTaskGroups(
      [task('done-here', 'sprint-1', 'DONE'), task('there', 'sprint-2')],
      'sprint-1',
      'ALL',
    )
    expect(groups.total).toBe(1)
    expect(groups.completed).toBe(1)
  })

  it('reports zero total and completion for an empty sprint', () => {
    const groups = getTimelineTaskGroups([], 'sprint-1', 'ALL')
    expect(groups.total).toBe(0)
    expect(groups.completed).toBe(0)
  })

  it('applies task status filters to assigned and unassigned tasks', () => {
    const groups = getTimelineTaskGroups(
      [task('assigned-done', 'sprint-1', 'DONE'), task('assigned-todo', 'sprint-1'), task('free-done', null, 'DONE'), task('free-todo', null)],
      'sprint-1',
      'DONE',
    )
    expect(groups.visibleAssignedTasks.map(({ id }) => id)).toEqual(['assigned-done'])
    expect(groups.unassignedTasks.map(({ id }) => id)).toEqual(['free-done'])
  })
})
