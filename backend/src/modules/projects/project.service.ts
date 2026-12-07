import { randomUUID } from 'node:crypto'
import { prisma } from '../../config/prisma.js'
import type { CreateProjectInput } from './project.schemas.js'

export async function listProjectsForWorkspace(
  workspaceId: string,
  userId: string,
) {
  const membership = await prisma.workspaceMember.findUnique({
    where: {
      userId_workspaceId: { userId, workspaceId },
    },
    select: { id: true },
  })

  if (!membership) {
    return null
  }

  return prisma.project.findMany({
    where: { workspaceId },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      createdAt: true,
      updatedAt: true,
    },
  })
}

export async function createProjectForWorkspace(
  workspaceId: string,
  userId: string,
  input: CreateProjectInput,
) {
  return prisma.$transaction(async (transaction) => {
    const membership = await transaction.workspaceMember.findUnique({
      where: {
        userId_workspaceId: { userId, workspaceId },
      },
      select: { id: true },
    })

    if (!membership) {
      return null
    }

    const slugBase =
      input.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'project'
    const slug = `${slugBase}-${randomUUID().slice(0, 8)}`

    return transaction.project.create({
      data: {
        name: input.name,
        description: input.description || null,
        slug,
        workspaceId,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        createdAt: true,
        updatedAt: true,
      },
    })
  })
}

export class ProjectDeletionPermissionError extends Error {
  constructor() {
    super('Only workspace owners and administrators can delete projects')
    this.name = 'ProjectDeletionPermissionError'
  }
}

export async function deleteProjectForUser(
  projectId: string,
  userId: string,
) {
  return prisma.$transaction(async (transaction) => {
    const project = await transaction.project.findUnique({
      where: { id: projectId },
      select: { id: true, workspaceId: true },
    })

    if (!project) return null

    const membership = await transaction.workspaceMember.findUnique({
      where: {
        userId_workspaceId: {
          userId,
          workspaceId: project.workspaceId,
        },
      },
      select: { role: true },
    })

    // Treat projects outside the actor's workspaces as unavailable.
    if (!membership) return null
    if (membership.role === 'MEMBER') {
      throw new ProjectDeletionPermissionError()
    }

    await transaction.project.delete({ where: { id: project.id } })

    return project
  })
}
