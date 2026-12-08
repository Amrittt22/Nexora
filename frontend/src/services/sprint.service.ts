import { apiRequest } from '../lib/api'
import type { TaskPriority, TaskStatus } from '../app/types'

export type SprintStatus = 'PLANNED' | 'ACTIVE' | 'COMPLETED'

export type SprintTask = {
  id: string
  title: string
  status: TaskStatus
  priority: TaskPriority
  dueDate: string | null
  assignees?: {
    user: {
      id: string
      email: string
      displayName: string | null
    }
  }[]
}

export type Sprint = {
  id: string
  name: string
  goal: string | null
  startDate: string
  endDate: string
  status: SprintStatus
  projectId: string
  tasks?: SprintTask[]
  _count?: {
    tasks: number
  }
}

export type SprintInput = {
  name: string
  goal?: string
  startDate: string
  endDate: string
}

const base = (projectId: string) =>
  `/api/v1/projects/${projectId}/sprints`

export async function fetchSprints(projectId: string) {
  const response = await apiRequest<{ sprints: Sprint[] }>(base(projectId))
  return response.sprints
}

export async function createSprint(projectId: string, input: SprintInput) {
  const response = await apiRequest<{ sprint: Sprint }>(base(projectId), {
    method: 'POST',
    body: JSON.stringify(input),
  })
  return response.sprint
}

export async function fetchSprint(projectId: string, sprintId: string) {
  const response = await apiRequest<{ sprint: Sprint }>(
    `${base(projectId)}/${sprintId}`,
  )
  return response.sprint
}

export async function updateSprint(
  projectId: string,
  sprintId: string,
  input: Partial<SprintInput>,
) {
  const response = await apiRequest<{ sprint: Sprint }>(
    `${base(projectId)}/${sprintId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(input),
    },
  )
  return response.sprint
}

export async function deleteSprint(projectId: string, sprintId: string) {
  return apiRequest<{ message: string }>(
    `${base(projectId)}/${sprintId}`,
    { method: 'DELETE' },
  )
}

export async function startSprint(projectId: string, sprintId: string) {
  const response = await apiRequest<{ sprint: Sprint }>(
    `${base(projectId)}/${sprintId}/start`,
    { method: 'PATCH' },
  )
  return response.sprint
}

export async function completeSprint(projectId: string, sprintId: string) {
  const response = await apiRequest<{ sprint: Sprint }>(
    `${base(projectId)}/${sprintId}/complete`,
    { method: 'PATCH' },
  )
  return response.sprint
}

export async function setSprintTasks(
  projectId: string,
  sprintId: string,
  taskIds: string[],
  taskVersions: Record<string, number>,
) {
  const response = await apiRequest<{ sprint: Sprint }>(
    `${base(projectId)}/${sprintId}/tasks`,
    {
      method: 'PUT',
      body: JSON.stringify({ taskIds, taskVersions }),
    },
  )
  return response.sprint
}

export async function removeSprintTask(
  projectId: string,
  sprintId: string,
  taskId: string,
  version: number,
) {
  return apiRequest<{ message: string }>(
    `${base(projectId)}/${sprintId}/tasks/${taskId}`,
    { method: 'DELETE', body: JSON.stringify({ version }) },
  )
}
