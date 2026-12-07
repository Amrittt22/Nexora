import { apiRequest } from '../lib/api'

export async function deleteProject(projectId: string): Promise<void> {
  await apiRequest<{ projectId: string }>(`/api/v1/projects/${projectId}`, {
    method: 'DELETE',
  })
}
