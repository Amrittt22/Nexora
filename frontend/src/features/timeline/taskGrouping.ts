import type { Task, TaskStatus } from '../../app/types'

export function getTimelineTaskGroups(
  tasks: Task[],
  sprintId: string,
  taskFilter: TaskStatus | 'ALL',
) {
  const assignedTasks = tasks.filter((task) => task.sprintId === sprintId)
  const matchesFilter = (task: Task) =>
    taskFilter === 'ALL' || task.status === taskFilter

  return {
    assignedTasks,
    visibleAssignedTasks: assignedTasks.filter(matchesFilter),
    unassignedTasks: tasks.filter(
      (task) => task.sprintId == null && matchesFilter(task),
    ),
    completed: assignedTasks.filter((task) => task.status === 'DONE').length,
    total: assignedTasks.length,
  }
}
