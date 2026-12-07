import { beforeEach, describe, expect, it, vi } from 'vitest'

const {
  emitTaskChangedMock,
  emitNotificationChangedMock,
  projectFindFirstMock,
  workspaceMemberFindManyMock,
  taskCreateMock,
  taskActivityCreateMock,
  notificationCreateManyMock,
} = vi.hoisted(() => ({
  emitTaskChangedMock: vi.fn(),
  emitNotificationChangedMock: vi.fn(),
  projectFindFirstMock: vi.fn(),
  workspaceMemberFindManyMock: vi.fn(),
  taskCreateMock: vi.fn(),
  taskActivityCreateMock: vi.fn(),
  notificationCreateManyMock: vi.fn(),
}))

vi.mock('../../config/prisma.js', () => ({
  prisma: {
    $transaction: async (fn: (tx: unknown) => Promise<unknown>) =>
      fn({
        project: { findFirst: projectFindFirstMock },
        workspaceMember: { findMany: workspaceMemberFindManyMock },
        task: { create: taskCreateMock },
        taskActivity: { create: taskActivityCreateMock },
        notification: { createMany: notificationCreateManyMock },
      }),
  },
}))

vi.mock('./task.realtime.js', () => ({
  emitTaskChanged: emitTaskChangedMock,
}))

vi.mock('../notifications/notification.realtime.js', () => ({
  emitNotificationChanged: emitNotificationChangedMock,
}))

import { createTaskForProject } from './task.service.js'

describe('createTaskForProject assignment notifications', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    projectFindFirstMock.mockResolvedValue({ id: 'proj-1', workspaceId: 'ws-1' })
    taskCreateMock.mockResolvedValue({
      id: 'task-1',
      title: 'Assigned Task',
      description: null,
      status: 'TODO',
      priority: 'MEDIUM',
      dueDate: null,
      projectId: 'proj-1',
      creatorId: 'user-a',
      sprintId: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      assignees: [],
      labels: [],
      _count: { comments: 0 },
    })
  })

  it('creates a TASK_ASSIGNED notification and emits realtime event when assigned to another member', async () => {
    workspaceMemberFindManyMock.mockResolvedValue([{ userId: 'user-b' }])

    await createTaskForProject('proj-1', 'user-a', {
      title: 'Assigned Task',
      assigneeId: 'user-b',
    })

    expect(notificationCreateManyMock).toHaveBeenCalledWith({
      data: [
        {
          type: 'TASK_ASSIGNED',
          message: 'You were assigned to "Assigned Task"',
          recipientId: 'user-b',
          actorId: 'user-a',
          taskId: 'task-1',
        },
      ],
    })
    expect(emitNotificationChangedMock).toHaveBeenCalledTimes(1)
    expect(emitNotificationChangedMock).toHaveBeenCalledWith('user-b', 'created')
  })

  it('does not create a notification when created without an assignee', async () => {
    await createTaskForProject('proj-1', 'user-a', {
      title: 'Unassigned Task',
    })

    expect(notificationCreateManyMock).not.toHaveBeenCalled()
    expect(emitNotificationChangedMock).not.toHaveBeenCalled()
  })

  it('does not self-notify when actor assigns task to themselves', async () => {
    workspaceMemberFindManyMock.mockResolvedValue([{ userId: 'user-a' }])

    await createTaskForProject('proj-1', 'user-a', {
      title: 'Self Task',
      assigneeId: 'user-a',
    })

    expect(notificationCreateManyMock).not.toHaveBeenCalled()
    expect(emitNotificationChangedMock).not.toHaveBeenCalled()
  })
})
