import { useCallback, useState, type Dispatch, type SetStateAction } from 'react'
import type { Task, TaskUpdateInput } from '../app/types'

type UseTaskEditorStateParams = {
  updateTask: (id: string, input: TaskUpdateInput) => Promise<Task>
  deleteTask: (task: Task) => Promise<void>
  createLabel: (name: string, color: string) => Promise<{ id: string }>
  notify: (message: string) => void
}

function toggleId(id: string, setIds: Dispatch<SetStateAction<string[]>>) {
  setIds((current) =>
    current.includes(id)
      ? current.filter((item) => item !== id)
      : [...current, id],
  )
}

export function useTaskEditorState({
  updateTask,
  deleteTask,
  createLabel,
  notify,
}: UseTaskEditorStateParams) {
  const [taskModalOpen, setTaskModalOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [editingTaskSection, setEditingTaskSection] = useState<
    'details' | 'activity'
  >('details')
  const [createTaskLabelIds, setCreateTaskLabelIds] = useState<string[]>([])
  const [editTaskLabelIds, setEditTaskLabelIds] = useState<string[]>([])
  const [createTaskAssigneeIds, setCreateTaskAssigneeIds] = useState<string[]>([])
  const [editTaskAssigneeIds, setEditTaskAssigneeIds] = useState<string[]>([])
  const [newLabelName, setNewLabelName] = useState('')
  const [newLabelColor, setNewLabelColor] = useState('#7967FF')

  const openTaskEditor = useCallback(
    (
      selectedTask: Task,
      initialSection: 'details' | 'activity' = 'details',
    ) => {
      setEditingTask(selectedTask)
      setEditingTaskSection(initialSection)
      setEditTaskLabelIds(selectedTask.labels.map((label) => label.id))
      setEditTaskAssigneeIds(
        selectedTask.assignees.map((assignee) => assignee.id),
      )
    },
    [],
  )

  const reloadEditingTask = useCallback((task: Task) => {
    setEditingTask(task)
    setEditTaskLabelIds(task.labels.map(label => label.id))
    setEditTaskAssigneeIds(task.assignees.map(assignee => assignee.id))
  }, [])

  const closeCreateTaskModal = useCallback(() => {
    setTaskModalOpen(false)
    setCreateTaskLabelIds([])
    setCreateTaskAssigneeIds([])
  }, [])

  const handleCreateLabel = useCallback(
    async (target: 'create' | 'edit') => {
      try {
        const created = await createLabel(newLabelName, newLabelColor)
        const setter =
          target === 'create' ? setCreateTaskLabelIds : setEditTaskLabelIds
        setter((current) => [...current, created.id])
        setNewLabelName('')
        setNewLabelColor('#7967FF')
      } catch (error) {
        notify(error instanceof Error ? error.message : 'Could not create label')
      }
    },
    [createLabel, newLabelColor, newLabelName, notify],
  )

  const updateEditingTask = useCallback(
    async (input: TaskUpdateInput) => {
      if (!editingTask) return

      try {
        const updated = await updateTask(editingTask.id, input)
        notify(`Task "${updated.title}" updated`)
      } catch (error) {
        notify(error instanceof Error ? error.message : 'Could not update task')
        throw error
      }
    },
    [editingTask, notify, updateTask],
  )

  const deleteEditingTask = useCallback(async () => {
    if (!editingTask) return
    if (
      !window.confirm(
        `Delete "${editingTask.title}"? This action cannot be undone.`,
      )
    ) {
      return
    }

    try {
      await deleteTask(editingTask)
      setEditingTask(null)
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Could not delete task')
      throw error
    }
  }, [deleteTask, editingTask, notify])

  return {
    taskModalOpen,
    setTaskModalOpen,
    editingTask,
    setEditingTask,
    editingTaskSection,
    createTaskLabelIds,
    setCreateTaskLabelIds,
    editTaskLabelIds,
    createTaskAssigneeIds,
    setCreateTaskAssigneeIds,
    editTaskAssigneeIds,
    newLabelName,
    setNewLabelName,
    newLabelColor,
    setNewLabelColor,
    openTaskEditor,
    reloadEditingTask,
    closeCreateTaskModal,
    toggleCreateLabel: (id: string) => toggleId(id, setCreateTaskLabelIds),
    toggleEditLabel: (id: string) => toggleId(id, setEditTaskLabelIds),
    toggleCreateAssignee: (id: string) =>
      toggleId(id, setCreateTaskAssigneeIds),
    toggleEditAssignee: (id: string) => toggleId(id, setEditTaskAssigneeIds),
    handleCreateLabel,
    updateEditingTask,
    deleteEditingTask,
  }
}
