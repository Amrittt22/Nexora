import { useCallback, useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../lib/api'
import type { DueDateFilter, Task, TaskPriority, TaskStatus, TaskUpdateInput } from '../app/types'

export function useTaskData(
  projectId: string | undefined,
  notify: (message: string) => void,
) {
  const [tasks, setTasks] = useState<Task[]>([])
  const [isLoadingTasks, setIsLoadingTasks] = useState(false)
  const [taskLoadError, setTaskLoadError] = useState<string | null>(null)
  const [tasksRefreshKey, setTasksRefreshKey] = useState(0)
  const [isCreatingTask, setIsCreatingTask] = useState(false)
  const [isUpdatingTask, setIsUpdatingTask] = useState(false)
  const [isDeletingTask, setIsDeletingTask] = useState(false)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<TaskStatus | 'ALL'>('ALL')
  const [priority, setPriority] = useState<TaskPriority | 'ALL'>('ALL')
  const [dueDate, setDueDate] = useState<DueDateFilter>('ALL')
  const [paginatedTasks, setPaginatedTasks] = useState<Task[]>([])
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [sortBy, setSortBy] = useState<
    'createdAt' | 'updatedAt' | 'dueDate' | 'title' | 'priority'
  >('createdAt')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')
  const [totalPages, setTotalPages] = useState(0)
  const [totalTasks, setTotalTasks] = useState(0)
  const [isLoadingPage, setIsLoadingPage] = useState(false)
  const [paginatedLoadError, setPaginatedLoadError] = useState<string | null>(null)
  const [paginatedRefreshKey, setPaginatedRefreshKey] = useState(0)

  const refreshTasks = useCallback(() => {
    setTasksRefreshKey((current) => current + 1)
  }, [])

  const refreshPaginatedTasks = useCallback(() => {
    setPaginatedRefreshKey((current) => current + 1)
  }, [])

  useEffect(() => {
    if (!projectId) {
      setTasks([])
      setTaskLoadError(null)
      setIsLoadingTasks(false)
      return
    }
    let cancelled = false
    setIsLoadingTasks(true)
    setTaskLoadError(null)
    apiRequest<{ tasks: Task[] }>(`/api/v1/projects/${projectId}/tasks`)
      .then(({ tasks: loaded }) => {
        if (!cancelled) setTasks(loaded)
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          const message = error instanceof Error ? error.message : 'Could not load tasks'
          setTaskLoadError(message)
          notify(message)
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingTasks(false)
      })
    return () => {
      cancelled = true
    }
  }, [notify, projectId, tasksRefreshKey])
  useEffect(() => {
    if (!projectId) {
      setPaginatedTasks([])
      setTotalPages(0)
      setTotalTasks(0)
      setPaginatedLoadError(null)
      setIsLoadingPage(false)
      return
    }

    let cancelled = false
    const controller = new AbortController()

    async function loadPaginatedTasks() {
      setIsLoadingPage(true)
      setPaginatedLoadError(null)

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(pageSize),
          sortBy,
          order: sortOrder,
        })

        if (search.trim()) {
          params.set('search', search.trim())
        }

        if (status !== 'ALL') {
          params.set('status', status)
        }

        if (priority !== 'ALL') {
          params.set('priority', priority)
        }

        if (dueDate !== 'ALL') {
          params.set('dueDate', dueDate)
        }

        const response = await apiRequest<{
          tasks: Task[]
          pagination: {
            page: number
            limit: number
            total: number
            totalPages: number
            hasNextPage: boolean
            hasPreviousPage: boolean
          }
        }>(`/api/v1/projects/${projectId}/tasks/paginated?${params.toString()}`, {
          signal: controller.signal,
        })

        if (cancelled) return

        setPaginatedTasks(response.tasks)
        setTotalPages(response.pagination.totalPages)
        setTotalTasks(response.pagination.total)
      } catch (error) {
        if (!cancelled) {
          setPaginatedTasks([])
          setTotalPages(0)
          setTotalTasks(0)
          const message = error instanceof Error ? error.message : 'Could not load tasks'
          setPaginatedLoadError(message)
          notify(message)
        }
      } finally {
        if (!cancelled) setIsLoadingPage(false)
      }
    }

    void loadPaginatedTasks()

    return () => {
      cancelled = true
      controller.abort()
    }
  }, [
    projectId,
    page,
    pageSize,
    sortBy,
    sortOrder,
    search,
    status,
    priority,
    dueDate,
    paginatedRefreshKey,
    notify,
  ])

  const filteredTasks = useMemo(() => tasks.filter((task) => {
    const text = `${task.title} ${task.description ?? ''}`.toLowerCase()
    return (
      text.includes(search.trim().toLowerCase()) &&
      (status === 'ALL' || task.status === status) &&
      (priority === 'ALL' || task.priority === priority) &&
      (dueDate === 'ALL' ||
        (dueDate === 'WITH_DUE_DATE' && Boolean(task.dueDate)) ||
        (dueDate === 'WITHOUT_DUE_DATE' && !task.dueDate))
    )
  }), [dueDate, priority, search, status, tasks])

  function updateSearch(value: string) {
    setSearch(value)
    setPage(1)
  }

  function updateStatus(value: TaskStatus | 'ALL') {
    setStatus(value)
    setPage(1)
  }

  function updatePriority(value: TaskPriority | 'ALL') {
    setPriority(value)
    setPage(1)
  }

  function updateDueDate(value: DueDateFilter) {
    setDueDate(value)
    setPage(1)
  }

  async function createTask(input: {
    title: string
    description: string
    status: TaskStatus
    priority: TaskPriority
    labelIds: string[]
    assigneeIds: string[]
  }) {
    if (!projectId) throw new Error('Select a project before creating a task')
    setIsCreatingTask(true)
    const { labelIds, assigneeIds, ...taskInput } = input
    try {
      const { task } = await apiRequest<{ task: Task }>(`/api/v1/projects/${projectId}/tasks`, {
        method: 'POST',
        body: JSON.stringify({
          ...taskInput,
          description: taskInput.description || undefined,
        }),
      })
      let taskWithLabels = task
      if (labelIds.length > 0) {
        taskWithLabels = await setTaskLabels(task.id, labelIds, taskWithLabels.version)
      }
      if (assigneeIds.length > 0) {
        taskWithLabels = await setTaskAssignees(task.id, assigneeIds, taskWithLabels.version)
      }
      setTasks((current) => [taskWithLabels, ...current])
      refreshPaginatedTasks()
      notify(`Task "${taskWithLabels.title}" created`)
    } finally {
      setIsCreatingTask(false)
    }
  }

  async function updateTask(taskId: string, input: TaskUpdateInput) {
    setIsUpdatingTask(true)
    try {
      const { task } = await apiRequest<{ task: Task }>(`/api/v1/tasks/${taskId}`, {
        method: 'PATCH',
        body: JSON.stringify(input),
      })
      setTasks((current) => current.map((item) => item.id === task.id ? task : item))
      refreshPaginatedTasks()
      return task
    } finally {
      setIsUpdatingTask(false)
    }

  }

  async function setTaskLabels(taskId: string, labelIds: string[], expectedVersion?: number) {
    const current = tasks.find((item) => item.id === taskId)
    const version = expectedVersion ?? current?.version
    if (version === undefined) throw new Error('Task is no longer available')
    const { task } = await apiRequest<{ task: Task }>(
      `/api/v1/tasks/${taskId}/labels`,
      {
        method: 'PUT',
        body: JSON.stringify({ labelIds, version }),
      },
    )
    setTasks((current) => current.map((item) => item.id === task.id ? task : item))
    refreshPaginatedTasks()
    return task
  }
  async function setTaskAssignees(
    taskId: string,
    userIds: string[],
    expectedVersion?: number,
  ) {
    const current = tasks.find((item) => item.id === taskId)
    const version = expectedVersion ?? current?.version
    if (version === undefined) throw new Error('Task is no longer available')
    const { task } = await apiRequest<{ task: Task }>(
      `/api/v1/tasks/${taskId}/assignees`,
      {
        method: 'PUT',
        body: JSON.stringify({ userIds, version }),
      },
    )

    setTasks((current) =>
      current.map((item) => (item.id === task.id ? task : item)),
    )

    refreshPaginatedTasks()
    return task
  }
  async function deleteTask(task: Task) {
    setIsDeletingTask(true)
    try {
      await apiRequest<{ success: boolean }>(`/api/v1/tasks/${task.id}`, {
        method: 'DELETE',
        body: JSON.stringify({ version: task.version }),
      })
      setTasks((current) => current.filter((item) => item.id !== task.id))
      refreshPaginatedTasks()
      notify(`Task "${task.title}" deleted`)
    } finally {
      setIsDeletingTask(false)
    }
  }

  return {
    allTasks: tasks,
    tasks: filteredTasks,
    isLoadingTasks,
    taskLoadError,
    refreshTasks,
    isCreatingTask,
    isUpdatingTask,
    isDeletingTask,
    search,
    status,
    priority,
    dueDate,
    setSearch: updateSearch,
    setStatus: updateStatus,
    setPriority: updatePriority,
    setDueDate: updateDueDate,
    clearFilters: () => {
      setSearch('')
      setStatus('ALL')
      setPriority('ALL')
      setDueDate('ALL')
      setPage(1)
    },
    createTask,
    updateTask,
    setTaskLabels,
    setTaskAssignees,
    deleteTask,
    paginatedTasks,
    page,
    pageSize,
    sortBy,
    sortOrder,
    totalPages,
    totalTasks,
    isLoadingPage,
    paginatedLoadError,
    refreshPaginatedTasks,
    setPage,
    setPageSize,
    setSortBy,
    setSortOrder,
  }
}
