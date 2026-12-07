import express from 'express'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { emitProjectChangedMock, deleteProjectForUserMock } = vi.hoisted(() => ({
  emitProjectChangedMock: vi.fn(),
  deleteProjectForUserMock: vi.fn(),
}))

vi.mock('../middleware/auth.middleware.js', () => ({
  requireAuth: (
    _req: express.Request,
    res: express.Response,
    next: express.NextFunction,
  ) => {
    res.locals.authUser = { id: 'owner-1', email: 'owner@example.com' }
    next()
  },
}))

vi.mock('../config/realtime.js', () => ({
  emitProjectChanged: emitProjectChangedMock,
}))

vi.mock('../modules/projects/project.service.js', () => ({
  deleteProjectForUser: deleteProjectForUserMock,
  ProjectDeletionPermissionError: class ProjectDeletionPermissionError extends Error {
    constructor() {
      super('Only workspace owners and administrators can delete projects')
      this.name = 'ProjectDeletionPermissionError'
    }
  },
}))

import projectDeletionRouter from './project-deletion.routes.js'
import { ProjectDeletionPermissionError } from '../modules/projects/project.service.js'

function createTestApp() {
  const app = express()
  app.use(express.json())
  app.use('/api/v1/projects', projectDeletionRouter)
  return app
}

describe('Project deletion route realtime emission', () => {
  const app = createTestApp()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('emits exactly one deleted event after successful deletion', async () => {
    deleteProjectForUserMock.mockResolvedValue({
      id: 'project-1',
      workspaceId: 'workspace-1',
    })

    const response = await request(app)
      .delete('/api/v1/projects/project-1')
      .expect(200)

    expect(response.body.projectId).toBe('project-1')
    expect(deleteProjectForUserMock).toHaveBeenCalledWith('project-1', 'owner-1')
    expect(emitProjectChangedMock).toHaveBeenCalledTimes(1)
    expect(emitProjectChangedMock).toHaveBeenCalledWith(
      'workspace-1',
      'project-1',
      'deleted',
    )
  })

  it('does not emit when the project is missing or inaccessible', async () => {
    deleteProjectForUserMock.mockResolvedValue(null)

    await request(app).delete('/api/v1/projects/missing').expect(404)

    expect(emitProjectChangedMock).not.toHaveBeenCalled()
  })

  it('returns forbidden for a workspace member without deletion permission', async () => {
    deleteProjectForUserMock.mockRejectedValue(new ProjectDeletionPermissionError())

    await request(app).delete('/api/v1/projects/project-1').expect(403)

    expect(emitProjectChangedMock).not.toHaveBeenCalled()
  })

  it('does not emit when deletion fails', async () => {
    deleteProjectForUserMock.mockRejectedValue(new Error('database failure'))

    await request(app).delete('/api/v1/projects/project-1').expect(500)

    expect(emitProjectChangedMock).not.toHaveBeenCalled()
  })
})
