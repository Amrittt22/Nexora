import express from 'express'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const {
  emitProjectChangedMock,
  emitSprintChangedMock,
  createProjectForWorkspaceMock,
  listProjectsForWorkspaceMock,
  createSprintForProjectMock,
  getSprintMock,
  updateSprintMock,
  deleteSprintMock,
  startSprintMock,
  completeSprintMock,
  setSprintTasksMock,
  removeTaskFromSprintMock,
} = vi.hoisted(() => ({
  emitProjectChangedMock: vi.fn(),
  emitSprintChangedMock: vi.fn(),
  createProjectForWorkspaceMock: vi.fn(),
  listProjectsForWorkspaceMock: vi.fn(),
  createSprintForProjectMock: vi.fn(),
  getSprintMock: vi.fn(),
  updateSprintMock: vi.fn(),
  deleteSprintMock: vi.fn(),
  startSprintMock: vi.fn(),
  completeSprintMock: vi.fn(),
  setSprintTasksMock: vi.fn(),
  removeTaskFromSprintMock: vi.fn(),
}))

vi.mock('../middleware/auth.middleware.js', () => ({
  requireAuth: (
    _req: express.Request,
    res: express.Response,
    next: express.NextFunction,
  ) => {
    res.locals.authUser = { id: 'user-1', email: 'user@example.com' }
    next()
  },
}))

vi.mock('../config/realtime.js', () => ({
  emitProjectChanged: emitProjectChangedMock,
  emitSprintChanged: emitSprintChangedMock,
}))

vi.mock('../modules/projects/project.service.js', () => ({
  createProjectForWorkspace: createProjectForWorkspaceMock,
  listProjectsForWorkspace: listProjectsForWorkspaceMock,
}))

vi.mock('../modules/sprints/sprint.service.js', () => ({
  createSprintForProject: createSprintForProjectMock,
  listSprintsForProject: vi.fn(),
  getSprint: getSprintMock,
  updateSprint: updateSprintMock,
  deleteSprint: deleteSprintMock,
  startSprint: startSprintMock,
  completeSprint: completeSprintMock,
  setSprintTasks: setSprintTasksMock,
  removeTaskFromSprint: removeTaskFromSprintMock,
}))

import projectRouter from './project.routes.js'
import sprintRouter from './sprint.routes.js'

function createTestApp() {
  const app = express()
  app.use(express.json())
  app.use('/api/v1/workspaces/:workspaceId/projects', projectRouter)
  app.use('/api/v1/projects/:projectId/sprints', sprintRouter)
  return app
}

describe('Project and Sprint realtime route emissions', () => {
  const app = createTestApp()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('emits project:changed (created) after successful project creation', async () => {
    createProjectForWorkspaceMock.mockResolvedValue({
      id: 'proj-1',
      workspaceId: 'ws-1',
      name: 'Nexora',
    })

    const res = await request(app)
      .post('/api/v1/workspaces/ws-1/projects')
      .send({ name: 'Nexora', key: 'NEX' })

    expect(res.status).toBe(201)
    expect(emitProjectChangedMock).toHaveBeenCalledWith(
      'ws-1',
      'proj-1',
      'created',
    )
  })

  it('does not emit project:changed when project creation fails', async () => {
    createProjectForWorkspaceMock.mockResolvedValue(null)

    const res = await request(app)
      .post('/api/v1/workspaces/ws-1/projects')
      .send({ name: 'Nexora', key: 'NEX' })

    expect(res.status).toBe(403)
    expect(emitProjectChangedMock).not.toHaveBeenCalled()
  })

  it('emits sprint:changed (created) after sprint creation', async () => {
    createSprintForProjectMock.mockResolvedValue({
      id: 'sprint-1',
      projectId: 'proj-1',
      name: 'Sprint 1',
    })

    const res = await request(app)
      .post('/api/v1/projects/proj-1/sprints')
      .send({
        name: 'Sprint 1',
        startDate: '2026-01-01T00:00:00.000Z',
        endDate: '2026-01-14T00:00:00.000Z',
      })

    expect(res.status).toBe(201)
    expect(emitSprintChangedMock).toHaveBeenCalledWith(
      'proj-1',
      'sprint-1',
      'created',
    )
  })

  it('emits sprint:changed (updated) after sprint update', async () => {
    updateSprintMock.mockResolvedValue({
      id: 'sprint-1',
      projectId: 'proj-1',
      name: 'Sprint 1 Updated',
    })

    const res = await request(app)
      .patch('/api/v1/projects/proj-1/sprints/sprint-1')
      .send({ name: 'Sprint 1 Updated' })

    expect(res.status).toBe(200)
    expect(emitSprintChangedMock).toHaveBeenCalledWith(
      'proj-1',
      'sprint-1',
      'updated',
    )
  })

  it('does not emit sprint:changed when fetching sprint details', async () => {
    getSprintMock.mockResolvedValue({
      id: 'sprint-1',
      projectId: 'proj-1',
      status: 'ACTIVE',
    })

    const res = await request(app).get(
      '/api/v1/projects/proj-1/sprints/sprint-1',
    )

    expect(res.status).toBe(200)
    expect(emitSprintChangedMock).not.toHaveBeenCalled()
  })

  it('emits sprint:changed (started) and (completed) on lifecycle transitions', async () => {
    startSprintMock.mockResolvedValue({
      id: 'sprint-1',
      projectId: 'proj-1',
      status: 'ACTIVE',
    })
    completeSprintMock.mockResolvedValue({
      id: 'sprint-1',
      projectId: 'proj-1',
      status: 'COMPLETED',
    })

    const startRes = await request(app).patch(
      '/api/v1/projects/proj-1/sprints/sprint-1/start',
    )
    expect(startRes.status).toBe(200)
    expect(emitSprintChangedMock).toHaveBeenCalledWith(
      'proj-1',
      'sprint-1',
      'started',
    )
    expect(emitSprintChangedMock).toHaveBeenCalledTimes(1)

    const completeRes = await request(app).patch(
      '/api/v1/projects/proj-1/sprints/sprint-1/complete',
    )
    expect(completeRes.status).toBe(200)
    expect(emitSprintChangedMock).toHaveBeenCalledWith(
      'proj-1',
      'sprint-1',
      'completed',
    )
  })

  it('emits sprint:changed (deleted) with projectId and sprintId after deletion', async () => {
    deleteSprintMock.mockResolvedValue(true)

    const res = await request(app).delete(
      '/api/v1/projects/proj-1/sprints/sprint-1',
    )

    expect(res.status).toBe(200)
    expect(emitSprintChangedMock).toHaveBeenCalledWith(
      'proj-1',
      'sprint-1',
      'deleted',
    )
  })

  it('emits sprint:changed (tasks_assigned) and (task_removed)', async () => {
    setSprintTasksMock.mockResolvedValue({
      id: 'sprint-1',
      projectId: 'proj-1',
    })
    removeTaskFromSprintMock.mockResolvedValue(true)

    const assignRes = await request(app)
      .put('/api/v1/projects/proj-1/sprints/sprint-1/tasks')
      .send({ taskIds: ['ckl12345600000101abcdefgh'], taskVersions: { ckl12345600000101abcdefgh: 1 } })

    expect(assignRes.status).toBe(200)
    expect(emitSprintChangedMock).toHaveBeenCalledWith(
      'proj-1',
      'sprint-1',
      'tasks_assigned',
    )

    const removeRes = await request(app)
      .delete('/api/v1/projects/proj-1/sprints/sprint-1/tasks/task-1')
      .send({ version: 1 })

    expect(removeRes.status).toBe(200)
    expect(emitSprintChangedMock).toHaveBeenCalledWith(
      'proj-1',
      'sprint-1',
      'task_removed',
    )
  })

  it('does not emit sprint:changed when sprint mutation fails', async () => {
    deleteSprintMock.mockResolvedValue(false)

    const res = await request(app).delete(
      '/api/v1/projects/proj-1/sprints/sprint-1',
    )

    expect(res.status).toBe(404)
    expect(emitSprintChangedMock).not.toHaveBeenCalled()
  })
})
