import { randomUUID } from 'node:crypto'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { getTestDatabaseUrl } from '../../config/test-database.js'

// This integration suite performs permanent deletes. Enforce localhost/devflow_test
// before constructing fixtures so it can never target Supabase or production.
getTestDatabaseUrl()

const { getUser, inviteUserByEmail } = vi.hoisted(() => ({
  getUser: vi.fn(),
  inviteUserByEmail: vi.fn(),
}))

vi.mock('../../config/supabase.js', () => ({
  supabase: { auth: { getUser } },
}))

vi.mock('../../config/supabase-admin.js', () => ({
  supabaseAdmin: { auth: { admin: { inviteUserByEmail } } },
}))

import app from '../../app.js'
import { prisma } from '../../config/prisma.js'

type UserFixture = { id: string; email: string }
type Fixture = {
  owner: UserFixture
  admin: UserFixture
  member: UserFixture
  outsider: UserFixture
  workspaceId: string
  otherWorkspaceId: string
  integrityProjectId: string
  adminProjectId: string
  memberProjectId: string
  otherProjectId: string
  crossWorkspaceProjectId: string
  otherWorkspaceProjectId: string
  unrelatedTaskId: string
  memberTaskId: string
  labelId: string
  taskIds: string[]
}

let fixture: Fixture
let workspaceIds: string[] = []
let userIds: string[] = []

function authAs(user: UserFixture) {
  getUser.mockResolvedValue({
    data: { user: { id: user.id, email: user.email, user_metadata: {} } },
    error: null,
  })
}

function tokenFor(user: UserFixture) {
  return `Bearer ${user.id}-token`
}

async function createUser(role: string): Promise<UserFixture> {
  const suffix = randomUUID()
  const user = {
    id: `project-delete-${role.toLowerCase()}-${suffix}`,
    email: `${role.toLowerCase()}-${suffix}@example.test`,
  }
  await prisma.user.create({ data: user })
  userIds.push(user.id)
  return user
}

async function createProject(workspaceId: string, name: string) {
  return prisma.project.create({
    data: {
      name,
      slug: `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${randomUUID()}`,
      workspaceId,
    },
  })
}

beforeAll(async () => {
  const [owner, admin, member, outsider] = await Promise.all([
    createUser('owner'),
    createUser('admin'),
    createUser('member'),
    createUser('outsider'),
  ])

  const workspace = await prisma.workspace.create({
    data: {
      name: `Project deletion ${randomUUID()}`,
      slug: `project-deletion-${randomUUID()}`,
      members: {
        create: [
          { userId: owner.id, role: 'OWNER' },
          { userId: admin.id, role: 'ADMIN' },
          { userId: member.id, role: 'MEMBER' },
        ],
      },
    },
  })
  const otherWorkspace = await prisma.workspace.create({
    data: {
      name: `Other project deletion ${randomUUID()}`,
      slug: `other-project-deletion-${randomUUID()}`,
      members: { create: { userId: outsider.id, role: 'OWNER' } },
    },
  })
  workspaceIds = [workspace.id, otherWorkspace.id]

  const [integrityProject, adminProject, memberProject, otherProject, crossWorkspaceProject, otherWorkspaceProject] = await Promise.all([
    createProject(workspace.id, 'Cascade Target'),
    createProject(workspace.id, 'Admin Target'),
    createProject(workspace.id, 'Member Target'),
    createProject(workspace.id, 'Keep Target'),
    createProject(workspace.id, 'Cross Workspace Target'),
    createProject(otherWorkspace.id, 'Other Workspace Target'),
  ])

  const label = await prisma.label.create({
    data: { name: `Preserved label ${randomUUID()}`, workspaceId: workspace.id },
  })
  const sprints = await Promise.all([
    prisma.sprint.create({
      data: {
        name: 'Sprint One',
        startDate: new Date('2026-01-01'),
        endDate: new Date('2026-01-14'),
        projectId: integrityProject.id,
      },
    }),
    prisma.sprint.create({
      data: {
        name: 'Sprint Two',
        startDate: new Date('2026-01-15'),
        endDate: new Date('2026-01-28'),
        projectId: integrityProject.id,
      },
    }),
  ])
  const tasks = await Promise.all(
    sprints.map((sprint, index) =>
      prisma.task.create({
        data: {
          title: `Cascade task ${index + 1}`,
          projectId: integrityProject.id,
          sprintId: sprint.id,
          creatorId: owner.id,
          assignees: {
            create: [
              { userId: owner.id },
              { userId: member.id },
            ],
          },
          labels: { create: { labelId: label.id } },
          comments: {
            create: {
              content: `Cascade comment ${index + 1}`,
              authorId: admin.id,
            },
          },
          activities: {
            create: {
              projectId: integrityProject.id,
              actorId: owner.id,
              type: 'TASK_CREATED',
              details: { source: 'project-deletion-integration' },
            },
          },
          notifications: {
            create: {
              type: 'TASK_ASSIGNED',
              message: `Cascade notification ${index + 1}`,
              recipientId: member.id,
              actorId: owner.id,
            },
          },
        },
      }),
    ),
  )
  const unrelatedTask = await prisma.task.create({
    data: { title: 'Unrelated task', projectId: otherProject.id },
  })
  const memberTask = await prisma.task.create({
    data: { title: 'Member project task', projectId: memberProject.id },
  })

  fixture = {
    owner,
    admin,
    member,
    outsider,
    workspaceId: workspace.id,
    otherWorkspaceId: otherWorkspace.id,
    integrityProjectId: integrityProject.id,
    adminProjectId: adminProject.id,
    memberProjectId: memberProject.id,
    otherProjectId: otherProject.id,
    crossWorkspaceProjectId: crossWorkspaceProject.id,
    otherWorkspaceProjectId: otherWorkspaceProject.id,
    unrelatedTaskId: unrelatedTask.id,
    memberTaskId: memberTask.id,
    labelId: label.id,
    taskIds: tasks.map((task) => task.id),
  }
})

beforeEach(() => getUser.mockReset())

afterAll(async () => {
  if (workspaceIds.length) {
    await prisma.workspace.deleteMany({ where: { id: { in: workspaceIds } } })
  }
  if (userIds.length) {
    await prisma.user.deleteMany({ where: { id: { in: userIds } } })
  }
  await prisma.$disconnect()
})

describe('project deletion authorization and database integrity', () => {
  it('rejects unauthenticated deletion', async () => {
    await request(app)
      .delete(`/api/v1/projects/${fixture.integrityProjectId}`)
      .expect(401)
  })

  it('returns 404 for nonexistent projects and users in another workspace', async () => {
    authAs(fixture.outsider)

    await request(app)
      .delete(`/api/v1/projects/${fixture.crossWorkspaceProjectId}`)
      .set('Authorization', tokenFor(fixture.outsider))
      .expect(404)

    authAs(fixture.owner)
    await request(app)
      .delete('/api/v1/projects/nonexistent-project-id')
      .set('Authorization', tokenFor(fixture.owner))
      .expect(404)

    expect(await prisma.project.findUnique({ where: { id: fixture.crossWorkspaceProjectId } })).not.toBeNull()
  })

  it('rejects MEMBER deletion without changing the project or its tasks', async () => {
    authAs(fixture.member)

    await request(app)
      .delete(`/api/v1/projects/${fixture.memberProjectId}`)
      .set('Authorization', tokenFor(fixture.member))
      .expect(403)

    expect(await prisma.project.findUnique({ where: { id: fixture.memberProjectId } })).not.toBeNull()
    expect(await prisma.task.findUnique({ where: { id: fixture.memberTaskId } })).not.toBeNull()
  })

  it('allows ADMIN deletion and preserves other projects in the workspace', async () => {
    authAs(fixture.admin)

    await request(app)
      .delete(`/api/v1/projects/${fixture.adminProjectId}`)
      .set('Authorization', tokenFor(fixture.admin))
      .expect(200)

    expect(await prisma.project.findUnique({ where: { id: fixture.adminProjectId } })).toBeNull()
    expect(await prisma.project.findUnique({ where: { id: fixture.otherProjectId } })).not.toBeNull()
    expect(await prisma.task.findUnique({ where: { id: fixture.unrelatedTaskId } })).not.toBeNull()
  })

  it('allows OWNER deletion and cascades only project-owned records', async () => {
    authAs(fixture.owner)

    await request(app)
      .delete(`/api/v1/projects/${fixture.integrityProjectId}`)
      .set('Authorization', tokenFor(fixture.owner))
      .expect(200)

    expect(await prisma.project.findUnique({ where: { id: fixture.integrityProjectId } })).toBeNull()
    expect(await prisma.task.count({ where: { id: { in: fixture.taskIds } } })).toBe(0)
    expect(await prisma.sprint.count({ where: { projectId: fixture.integrityProjectId } })).toBe(0)
    expect(await prisma.comment.count({ where: { taskId: { in: fixture.taskIds } } })).toBe(0)
    expect(await prisma.taskAssignee.count({ where: { taskId: { in: fixture.taskIds } } })).toBe(0)
    expect(await prisma.taskLabel.count({ where: { taskId: { in: fixture.taskIds } } })).toBe(0)
    expect(await prisma.taskActivity.count({ where: { projectId: fixture.integrityProjectId } })).toBe(0)
    expect(await prisma.notification.count({ where: { taskId: { in: fixture.taskIds } } })).toBe(0)

    expect(await prisma.label.findUnique({ where: { id: fixture.labelId } })).not.toBeNull()
    expect(await prisma.workspaceMember.count({ where: { workspaceId: fixture.workspaceId } })).toBe(3)
    expect(await prisma.project.findUnique({ where: { id: fixture.otherProjectId } })).not.toBeNull()
    expect(await prisma.project.findUnique({ where: { id: fixture.crossWorkspaceProjectId } })).not.toBeNull()
    expect(await prisma.project.findUnique({ where: { id: fixture.otherWorkspaceProjectId } })).not.toBeNull()
    expect(await prisma.workspaceMember.count({ where: { workspaceId: fixture.otherWorkspaceId } })).toBe(1)
  })
})
