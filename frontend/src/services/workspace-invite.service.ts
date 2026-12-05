import { apiRequest } from '../lib/api'

export type SendWorkspaceInviteResponse = {
  invite: {
    email: string
  }
  emailSent: boolean
  inviteUrl: string
}

export function sendWorkspaceMemberInvite(
  workspaceId: string,
  email: string,
  role: 'ADMIN' | 'MEMBER',
) {
  return apiRequest<SendWorkspaceInviteResponse>(
    `/api/v1/workspaces/${workspaceId}/invites`,
    {
      method: 'POST',
      body: JSON.stringify({ email, role }),
    },
  )
}
