import { useEffect, useState } from 'react'
import {
  createWorkspaceInBackend,
  fetchWorkspacesFromBackend,
  type Workspace,
} from '../services/api.service'
import { apiRequest } from '../lib/api'
import type { Project } from '../app/types'

function projectStorageKey(workspaceId: string) {
  return `nexora-active-project:${workspaceId}`
}

function legacyProjectStorageKey(workspaceId: string) {
  return `devflow-active-project:${workspaceId}`
}

function getStoredWorkspaceId() {
  return localStorage.getItem('nexora-active-workspace') ?? localStorage.getItem('devflow-active-workspace') ?? ''
}

export function useWorkspaceData(
  isLoadingAuth: boolean,
  userId: string | undefined,
  notify: (message: string) => void,
) {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([])
  const [activeWorkspaceId, setActiveWorkspaceId] = useState(
    () => getStoredWorkspaceId(),
  )
  const [projects, setProjects] = useState<Project[]>([])
  const [loadedProjectsWorkspaceId, setLoadedProjectsWorkspaceId] =
    useState('')
  const [activeProjectId, setActiveProjectId] = useState(() => {
    const workspaceId = getStoredWorkspaceId()
    return workspaceId
      ? localStorage.getItem(projectStorageKey(workspaceId)) ??
          localStorage.getItem(legacyProjectStorageKey(workspaceId)) ??
          ''
      : ''
  })
  const [isLoadingWorkspaces, setIsLoadingWorkspaces] = useState(true)
  const [isLoadingProjects, setIsLoadingProjects] = useState(false)
  const [workspacesError, setWorkspacesError] = useState<string | null>(null)
  const [projectsError, setProjectsError] = useState<string | null>(null)
  const [workspacesRefreshKey, setWorkspacesRefreshKey] = useState(0)
  const [projectsRefreshKey, setProjectsRefreshKey] = useState(0)
  const [isCreatingWorkspace, setIsCreatingWorkspace] = useState(false)
  const [isCreatingProject, setIsCreatingProject] = useState(false)

  useEffect(() => {
    if (isLoadingAuth) return
    if (!userId) {
      setWorkspaces([])
      setActiveWorkspaceId('')
      setActiveProjectId('')
      setWorkspacesError(null)
      setIsLoadingWorkspaces(false)
      return
    }
    let cancelled = false
    setIsLoadingWorkspaces(true)
    setWorkspacesError(null)

    fetchWorkspacesFromBackend()
      .then((loaded) => {
        if (cancelled) return
        const saved = getStoredWorkspaceId()
        const selected = loaded.some((workspace) => workspace.id === saved)
          ? saved!
          : loaded[0]?.id ?? ''
        setWorkspaces(loaded)
        setActiveWorkspaceId(selected)
        if (selected) localStorage.setItem('nexora-active-workspace', selected)
        else localStorage.removeItem('nexora-active-workspace')
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          const message = error instanceof Error ? error.message : 'Could not load workspaces'
          setWorkspacesError(message)
          notify(message)
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingWorkspaces(false)
      })

    return () => {
      cancelled = true
    }
  }, [isLoadingAuth, notify, userId, workspacesRefreshKey])

  useEffect(() => {
    if (!activeWorkspaceId) {
      setProjects([])
      setActiveProjectId('')
      setLoadedProjectsWorkspaceId('')
      setProjectsError(null)
      setIsLoadingProjects(false)
      return
    }
    let cancelled = false
    setIsLoadingProjects(true)
    setProjectsError(null)
    setProjects([])
    setLoadedProjectsWorkspaceId('')

    apiRequest<{ projects: Project[] }>(
      `/api/v1/workspaces/${activeWorkspaceId}/projects`,
    )
      .then(({ projects: loaded }) => {
        if (!cancelled) {
          setProjects(loaded)
          setLoadedProjectsWorkspaceId(activeWorkspaceId)
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setProjects([])
          setLoadedProjectsWorkspaceId('')
          const message = error instanceof Error ? error.message : 'Could not load projects'
          setProjectsError(message)
          notify(message)
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingProjects(false)
      })

    return () => {
      cancelled = true
    }
  }, [activeWorkspaceId, notify, projectsRefreshKey])

  useEffect(() => {
    if (
      !activeWorkspaceId ||
      loadedProjectsWorkspaceId !== activeWorkspaceId
    ) {
      return
    }

    const key = projectStorageKey(activeWorkspaceId)
    const saved = localStorage.getItem(key)
    const selected = projects.some((project) => project.id === saved)
      ? saved!
      : projects[0]?.id ?? ''
    setActiveProjectId(selected)
    if (selected) localStorage.setItem(key, selected)
    else localStorage.removeItem(key)
  }, [activeWorkspaceId, loadedProjectsWorkspaceId, projects])

  async function createWorkspace(name: string) {
    setIsCreatingWorkspace(true)
    try {
      const workspace = await createWorkspaceInBackend(name)
      setWorkspaces((current) => [...current, workspace])
      setActiveWorkspaceId(workspace.id)
      localStorage.setItem('nexora-active-workspace', workspace.id)
      notify(`Workspace "${workspace.name}" created`)
      return workspace
    } finally {
      setIsCreatingWorkspace(false)
    }
  }

  async function createProject(name: string, description: string) {
    if (!activeWorkspaceId) throw new Error('Create a workspace before creating a project')
    setIsCreatingProject(true)
    try {
      const { project } = await apiRequest<{ project: Project }>(
        `/api/v1/workspaces/${activeWorkspaceId}/projects`,
        { method: 'POST', body: JSON.stringify({ name, description: description || undefined }) },
      )
      setProjects((current) => [project, ...current])
      setActiveProjectId(project.id)
      localStorage.setItem(projectStorageKey(activeWorkspaceId), project.id)
      notify(`Project "${project.name}" created`)
      return project
    } finally {
      setIsCreatingProject(false)
    }
  }

  function removeProject(projectId: string) {
    const remaining = projects.filter((project) => project.id !== projectId)
    setProjects(remaining)

    if (activeProjectId !== projectId) return

    const fallbackProjectId = remaining[0]?.id ?? ''
    setActiveProjectId(fallbackProjectId)
    if (fallbackProjectId && activeWorkspaceId) {
      localStorage.setItem(
        projectStorageKey(activeWorkspaceId),
        fallbackProjectId,
      )
    } else if (activeWorkspaceId) {
      localStorage.removeItem(projectStorageKey(activeWorkspaceId))
    }
  }

  return {
    workspaces,
    projects,
    activeWorkspaceId,
    activeProjectId,
    activeWorkspace: workspaces.find((workspace) => workspace.id === activeWorkspaceId),
    activeProject: projects.find((project) => project.id === activeProjectId),
    isLoadingWorkspaces,
    isLoadingProjects,
    workspacesError,
    projectsError,
    refreshWorkspaces: () => setWorkspacesRefreshKey((current) => current + 1),
    refreshProjects: () => setProjectsRefreshKey((current) => current + 1),
    isCreatingWorkspace,
    isCreatingProject,
    setActiveWorkspaceId: (id: string) => {
      setActiveWorkspaceId(id)
      localStorage.setItem('nexora-active-workspace', id)
    },
    setActiveProjectId: (id: string) => {
      setActiveProjectId(id)
      if (activeWorkspaceId) localStorage.setItem(projectStorageKey(activeWorkspaceId), id)
    },
    createWorkspace,
    createProject,
    removeProject,
  }
}
