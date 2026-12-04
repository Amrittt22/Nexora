import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { Activity, ArrowRight, CalendarDays, Check, Flag, ChevronDown, CirclePlus, ClipboardList, FolderKanban, Home, Inbox, LayoutGrid, List, LogOut, Moon, Settings2, Sun, Users } from 'lucide-react'
import AuthPage from '../features/auth/AuthPage'
import ResetPasswordPage from '../features/auth/ResetPasswordPage'
import { useAuth } from '../features/auth/AuthContext'
import { signOut } from '../services/auth.service'
import { type Workspace } from '../services/api.service'
import { useWorkspaceData } from '../hooks/useWorkspaceData'
import { useRealtime } from '../hooks/useRealtime'
import { useTaskData } from '../hooks/useTaskData'
import { useTaskRealtime } from '../hooks/useTaskRealtime'
import { useSprintData } from '../hooks/useSprintData'
import { useLabelData } from '../hooks/useLabelData'
import { useWorkspaceMembers } from '../hooks/useWorkspaceMembers'
import { useWorkspaceInvites } from '../hooks/useWorkspaceInvites'
import type { Task, TaskStatus, WorkspaceMember } from './types'
import { TaskBoard, TaskCalendar, TaskFilterBar, TaskList, TaskLoadError } from '../components/tasks/TaskViews'
import WorkspaceMembersPanel from '../components/workspaces/WorkspaceMembersPanel'
import { CreateTaskModal, EditTaskModal, InvitationLinkModal, ProjectModal, WorkspaceModal, InviteMemberModal, WorkspaceInvitesModal } from '../components/modals/TaskModals'
import InvitePage from '../features/invites/InvitePage'
import { apiRequest } from '../lib/api'
import { Bell } from 'lucide-react'
import SprintPage from '../features/sprints/SprintPage'
import { useNotificationData } from '../hooks/useNotificationData'
import type { Notification } from '../services/notification.service'
import NotificationDropdown from '../components/notifications/NotificationDropdown'
import LandingPage from '../features/landing/LandingPage'
import { useTheme } from '../hooks/useTheme'
import ProjectTimeline from '../features/timeline/ProjectTimeline'

const tabs = [
  { label: 'Overview', icon: LayoutGrid },
  { label: 'List', icon: List },
  { label: 'Board', icon: FolderKanban },
  { label: 'Calendar', icon: CalendarDays },
  { label: 'Sprints', icon: Flag },
  { label: 'Timeline', icon: Activity },
  { label: 'Members', icon: Users },
  { label: 'Settings', icon: Settings2 },
]

export default function App() {
  const { user, isLoading: isLoadingAuth } = useAuth()
  const isInvitePage = window.location.pathname === '/invite'
  const isResetPasswordPage = window.location.pathname === '/reset-password'
  const { theme, toggleTheme, setTheme } = useTheme()
  const dark = theme === 'dark'

  const [activeTab, setActiveTab] = useState(() => {
    const savedTab = localStorage.getItem('nexora-active-tab') ?? localStorage.getItem('devflow-active-tab')

    return tabs.some((tab) => tab.label === savedTab)
      ? savedTab!
      : 'Overview'
  })

  const [notice, setNotice] = useState('')
  const [workspaceModalOpen, setWorkspaceModalOpen] = useState(false)
  const [projectModalOpen, setProjectModalOpen] = useState(false)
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

  const notify = useCallback((message: string) => setNotice(message), [])
  const workspace = useWorkspaceData(isLoadingAuth, user?.id, notify)
  const projectId = workspace.activeProject?.id
  const task = useTaskData(projectId, notify)
  const sprint = useSprintData(projectId)
  const label = useLabelData(workspace.activeWorkspaceId, notify)
  const member = useWorkspaceMembers(workspace.activeWorkspaceId, notify)
  useRealtime(workspace.activeWorkspace?.id ?? null)
  const refreshTasks = useCallback(async () => {
    task.refreshTasks()
    task.refreshPaginatedTasks()
  }, [task.refreshTasks, task.refreshPaginatedTasks])
  useTaskRealtime({ projectId, onTaskChanged: refreshTasks })

  const [inviteModalOpen, setInviteModalOpen] = useState(false)
  const [invitesModalOpen, setInvitesModalOpen] = useState(false)
  const [invitationLink, setInvitationLink] = useState<{
    email: string
    url: string
  } | null>(null)
  const [isInvitingMember, setIsInvitingMember] = useState(false)

  const canInviteMembers =
    workspace.activeWorkspace?.role === 'OWNER' ||
    workspace.activeWorkspace?.role === 'ADMIN'

  const invitation = useWorkspaceInvites(
    workspace.activeWorkspaceId,
    canInviteMembers,
    notify,
  )

  const notificationData = useNotificationData(true)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const notificationButtonRef = useRef<HTMLButtonElement>(null)

  const closeNotifications = useCallback(() => {
    setNotificationsOpen(false)
    notificationButtonRef.current?.focus()
  }, [])

  async function markNotificationRead(id: string) {
    try {
      await notificationData.markAsRead(id)
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Could not mark notification as read')
    }
  }

  async function markAllNotificationsRead() {
    try {
      await notificationData.markAllAsRead()
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Could not mark notifications as read')
    }
  }

  async function handleNotificationClick(notification: Notification) {
    try {
      await notificationData.markAsRead(notification.id)
      setNotificationsOpen(false)

      if (!notification.taskId) {
        notificationButtonRef.current?.focus()
        return
      }

      const selectedTask = task.tasks.find(
        (item) => item.id === notification.taskId,
      )

      if (selectedTask) {
        setActiveTab('Board')
        openTaskEditor(selectedTask)
      } else {
        notify('Task is not available in the currently selected project')
        notificationButtonRef.current?.focus()
      }
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : 'Could not open notification',
      )
    }
  }

  useEffect(() => {
    localStorage.setItem('nexora-active-tab', activeTab)
  }, [activeTab])

  useEffect(() => {
    if (!notice) return
    const timeout = window.setTimeout(() => setNotice(''), 4000)
    return () => window.clearTimeout(timeout)
  }, [notice])

  async function handleSignOut() {
    const { error } = await signOut()
    if (error) notify(error.message)
  }

  async function inviteWorkspaceMember(
    email: string,
    role: 'ADMIN' | 'MEMBER',
  ) {
    if (!workspace.activeWorkspaceId) {
      throw new Error('Select a workspace before sending an invitation.')
    }

    setIsInvitingMember(true)

    try {
      const result = await apiRequest<{
        invite: {
          email: string
        }
        emailSent: boolean
        inviteUrl: string
      }>(`/api/v1/workspaces/${workspace.activeWorkspaceId}/invites`, {
        method: 'POST',
        body: JSON.stringify({ email, role }),
      })

      invitation.refreshInvites()
      if (result.emailSent) {
        notify(`Invitation sent to ${result.invite.email}`)
      } else {
        setInvitationLink({
          email: result.invite.email,
          url: result.inviteUrl,
        })
      }
    } finally {
      setIsInvitingMember(false)
    }
  }

  async function saveTaskStatus(id: string, status: TaskStatus) {
    const updated = await task.updateTask(id, { status })
    notify(`Task moved to ${status.replace('_', ' ').toLowerCase()}`)
    return updated
  }

  async function updateStatus(id: string, status: TaskStatus) {
    try {
      await saveTaskStatus(id, status)
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Could not update task')
    }
  }

  async function changeMemberRole(
    userId: string,
    role: 'ADMIN' | 'MEMBER',
  ) {
    try {
      const updated = await member.updateMemberRole(userId, role)
      notify(
        `${updated.displayName || updated.email} is now ${role.toLowerCase()}`,
      )
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : 'Could not update member role',
      )
      await member.refreshMembers()
    }
  }

  async function removeWorkspaceMember(target: WorkspaceMember) {
    const confirmed = window.confirm(
      `Remove ${target.displayName || target.email} from this workspace? ` +
      'Their assignments in this workspace will also be cleared.',
    )

    if (!confirmed) return

    try {
      await member.removeMember(target.id)
      notify(`${target.email} was removed from the workspace`)
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : 'Could not remove workspace member',
      )
    }
  }

  async function updateEditingTask(input: Partial<Task>) {
    if (!editingTask) return

    try {
      const updated = await task.updateTask(editingTask.id, input)
      notify(`Task "${updated.title}" updated`)
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Could not update task')
      throw error
    }
  }

  function toggleLabel(id: string, setIds: Dispatch<SetStateAction<string[]>>) {
    setIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])
  }

  function openTaskEditor(
    selectedTask: Task,
    initialSection: 'details' | 'activity' = 'details',
  ) {
    setEditingTask(selectedTask)
    setEditingTaskSection(initialSection)
    setEditTaskLabelIds(selectedTask.labels.map((label) => label.id))
    setEditTaskAssigneeIds(
      selectedTask.assignees.map((assignee) => assignee.id),
    )
  }

  async function createLabel(target: 'create' | 'edit') {
    try {
      const created = await label.createLabel(newLabelName, newLabelColor)
      const setter = target === 'create' ? setCreateTaskLabelIds : setEditTaskLabelIds
      setter((current) => [...current, created.id])
      setNewLabelName('')
      setNewLabelColor('#7967FF')
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Could not create label')
    }
  }

  async function deleteEditingTask() {
    if (!editingTask) return
    if (!window.confirm(`Delete "${editingTask.title}"? This action cannot be undone.`)) return

    try {
      await task.deleteTask(editingTask)
      setEditingTask(null)
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Could not delete task')
      throw error
    }
  }

  function closeCreateTaskModal() {
    setTaskModalOpen(false)
    setCreateTaskLabelIds([])
    setCreateTaskAssigneeIds([])
  }

  if (isLoadingAuth) return <div className={`${dark ? 'dark' : ''} grid min-h-screen place-items-center bg-canvas text-ink`} role="status" aria-live="polite">Checking your session…</div>

  if (isResetPasswordPage) {
    return (
      <div className={`${dark ? 'dark' : ''} min-h-screen`}>
        <ResetPasswordPage />
      </div>
    )
  }

  if (!user) {
    if (window.location.pathname === '/') return <LandingPage />
    return (
      <div className={`${dark ? 'dark' : ''} min-h-screen`}>
        <AuthPage initialMode={window.location.pathname === '/signup' ? 'signup' : 'login'} />
      </div>
    )
  }

  if (isInvitePage) {
    return (
      <div className={`${dark ? 'dark' : ''} min-h-screen`}>
        <InvitePage user={user} />
      </div>
    )
  }

  return <div className={`${dark ? 'dark' : ''} app-shell min-h-screen bg-canvas text-ink`}>
    <div className="flex min-h-screen">
      <Sidebar
        workspaces={workspace.workspaces}
        projects={workspace.projects}
        activeWorkspaceId={workspace.activeWorkspaceId}
        activeProjectId={workspace.activeProjectId}
        activeTab={activeTab}
        isLoading={workspace.isLoadingWorkspaces}
        onWorkspace={workspace.setActiveWorkspaceId}
        onProject={workspace.setActiveProjectId}
        onAddWorkspace={() => setWorkspaceModalOpen(true)}
        onAddProject={() => workspace.activeWorkspaceId ? setProjectModalOpen(true) : notify('Create a workspace first')}
        onTab={setActiveTab}
        onInbox={() => setNotificationsOpen(true)}
      />

      <main className="min-w-0 flex-1">
        <header className="app-header flex min-h-[76px] items-center justify-between border-b border-line bg-panel px-6 max-[680px]:px-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[.12em] text-quiet">Workspace</p>
            <h1 className="font-display text-xl font-bold">{workspace.activeProject?.name ?? workspace.activeWorkspace?.name ?? 'Nexora'}</h1>
          </div>

          <div className="flex items-center gap-3">
            {canInviteMembers && workspace.activeWorkspace && (
              <>
                <button type="button" onClick={() => setInvitesModalOpen(true)} className="hidden items-center gap-1.5 rounded-md border border-line px-3 py-2 text-xs font-semibold text-quiet hover:bg-black/[.04] sm:flex dark:hover:bg-white/[.05]">
                  <Users size={15} />Manage invitations
                </button>
                <button type="button" onClick={() => setInviteModalOpen(true)} className="hidden items-center gap-1.5 rounded-md border border-line px-3 py-2 text-xs font-semibold text-quiet hover:bg-black/[.04] sm:flex dark:hover:bg-white/[.05]">
                  <Users size={15} />Invite member
                </button>
              </>
            )}

            <div className="relative">
              <button
                ref={notificationButtonRef}
                type="button"
                onClick={() => setNotificationsOpen((current) => !current)}
                aria-label={notificationData.unreadCount > 0
                  ? `Notifications, ${notificationData.unreadCount} unread`
                  : 'Notifications'}
                aria-expanded={notificationsOpen}
                aria-controls="notifications-panel"
                className="relative rounded-lg p-2 text-quiet transition hover:bg-black/[.05] dark:hover:bg-white/[.05]"
              >
                <Bell size={19} />

                {notificationData.unreadCount > 0 && (
                  <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
                    {notificationData.unreadCount > 99
                      ? '99+'
                      : notificationData.unreadCount}
                  </span>
                )}
              </button>

              <span className="sr-only" aria-live="polite" aria-atomic="true">
                {notificationData.unreadCount} unread notifications
              </span>

              {notificationsOpen && (
                <NotificationDropdown
                  notifications={notificationData.notifications}
                  unreadCount={notificationData.unreadCount}
                  loading={notificationData.loading}
                  error={notificationData.error}
                  isMarkingAllRead={notificationData.isMarkingAllRead}
                  markingNotificationIds={notificationData.markingNotificationIds}
                  anchorRef={notificationButtonRef}
                  onMarkAsRead={markNotificationRead}
                  onMarkAllAsRead={markAllNotificationsRead}
                  onRetry={() => void notificationData.refreshNotifications()}
                  onNotificationClick={handleNotificationClick}
                  onClose={closeNotifications}
                />
              )}
            </div>

            <button type="button" onClick={toggleTheme} className="shell-icon-button" aria-label={`Switch to ${dark ? 'light' : 'night'} mode`} title={`${dark ? 'Light' : 'Night'} mode`}>
              {dark ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            <details className="profile-menu">
              <summary aria-label="Account menu">
                <span className="profile-avatar" aria-hidden="true">
                  {String(user?.user_metadata?.full_name || user?.email || 'N').split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}
                </span>
                <span className="profile-label">{String(user?.user_metadata?.full_name || user?.email || 'Account')}</span>
                <ChevronDown size={13} aria-hidden="true" />
              </summary>
              <div className="profile-dropdown">
                <strong>{String(user?.user_metadata?.full_name || 'Nexora member')}</strong>
                <small>{user?.email}</small>
                <button type="button" onClick={() => void handleSignOut()}>
                  <LogOut size={14} aria-hidden="true" />Sign out
                </button>
              </div>
            </details>
          </div>
        </header>

        <div className="mx-auto max-w-[1200px] px-6 py-5 max-[680px]:px-4">
          <nav className="flex gap-1 overflow-x-auto border-b border-line" aria-label="Project views">
            {tabs.map(({ label, icon: Icon }) => (
              <button
                type="button"
                key={label}
                aria-current={activeTab === label ? 'page' : undefined}
                onClick={() => setActiveTab(label)}
                className={`flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-semibold ${activeTab === label ? 'border-brand text-brand' : 'border-transparent text-quiet'}`}
              >
                <Icon size={14} aria-hidden="true" />
                {label}
              </button>
            ))}
          </nav>

          {workspace.workspacesError && (
            <div className="mt-4">
              <TaskLoadError
                error={workspace.workspacesError}
                onRetry={workspace.refreshWorkspaces}
              />
            </div>
          )}

          {workspace.projectsError && (
            <div className="mt-4">
              <TaskLoadError
                error={workspace.projectsError}
                onRetry={workspace.refreshProjects}
              />
            </div>
          )}

          {['Board', 'List', 'Calendar'].includes(activeTab) && (
            <TaskFilterBar
              search={task.search}
              status={task.status}
              priority={task.priority}
              dueDate={task.dueDate}
              onSearch={task.setSearch}
              onStatus={task.setStatus}
              onPriority={task.setPriority}
              onDueDate={task.setDueDate}
              onClear={task.clearFilters}
            />
          )}

          {activeTab === 'Board' && (
            <TaskBoard
              tasks={task.tasks}
              loading={task.isLoadingTasks}
              hasProject={Boolean(workspace.activeProject)}
              error={task.taskLoadError}
              onRetry={task.refreshTasks}
              onCreate={() => setTaskModalOpen(true)}
              onStatus={(id, status) => void updateStatus(id, status)}
              onEdit={openTaskEditor}
              onActivity={(selectedTask) => openTaskEditor(selectedTask, 'activity')}
            />
          )}

          {activeTab === 'List' && (
            <TaskList
              tasks={task.paginatedTasks}
              loading={task.isLoadingPage}
              hasProject={Boolean(workspace.activeProject)}
              hasFilters={Boolean(task.search.trim()) || task.status !== 'ALL' || task.priority !== 'ALL' || task.dueDate !== 'ALL'}
              error={task.paginatedLoadError}
              onRetry={task.refreshPaginatedTasks}
              onEdit={openTaskEditor}
              onActivity={(selectedTask) => openTaskEditor(selectedTask, 'activity')}
            />
          )}

          {activeTab === 'List' && workspace.activeProject && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-sm text-quiet">
                <span>
                  {task.totalTasks === 0
                    ? 'No tasks'
                    : `Showing ${(task.page - 1) * task.pageSize + 1}–${Math.min(
                      task.page * task.pageSize,
                      task.totalTasks,
                    )} of ${task.totalTasks}`}
                </span>

                <select
                  aria-label="Tasks per page"
                  value={task.pageSize}
                  onChange={(event) => {
                    task.setPageSize(Number(event.target.value))
                    task.setPage(1)
                  }}
                  className="rounded-md border border-line bg-panel px-2 py-1"
                >
                  <option value={10}>10 per page</option>
                  <option value={20}>20 per page</option>
                  <option value={50}>50 per page</option>
                  <option value={100}>100 per page</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-sm text-quiet" htmlFor="task-sort">
                  Sort:
                </label>

                <select
                  id="task-sort"
                  value={task.sortBy}
                  onChange={(event) => {
                    task.setSortBy(event.target.value as typeof task.sortBy)
                    task.setPage(1)
                  }}
                  className="rounded-md border border-line bg-panel px-2 py-1 text-sm"
                >
                  <option value="createdAt">Created date</option>
                  <option value="updatedAt">Updated date</option>
                  <option value="dueDate">Due date</option>
                  <option value="title">Title</option>
                  <option value="priority">Priority</option>
                </select>

                <button
                  type="button"
                  onClick={() => {
                    task.setSortOrder((current) =>
                      current === 'asc' ? 'desc' : 'asc',
                    )
                    task.setPage(1)
                  }}
                  className="rounded-md border border-line px-3 py-1 text-sm"
                  aria-label={`Sort ${task.sortOrder === 'asc' ? 'descending' : 'ascending'}`}
                >
                  {task.sortOrder === 'asc' ? 'Ascending ↑' : 'Descending ↓'}
                </button>

                <button
                  type="button"
                  disabled={task.page <= 1 || task.isLoadingPage}
                  onClick={() => task.setPage((current) => current - 1)}
                  className="rounded-md border border-line px-3 py-1 text-sm disabled:opacity-40"
                >
                  Previous
                </button>

                <span className="text-sm text-quiet" role="status" aria-live="polite" aria-atomic="true">
                  Page {task.page} of {Math.max(1, task.totalPages)}
                </span>

                <button
                  type="button"
                  disabled={task.page >= task.totalPages || task.isLoadingPage}
                  onClick={() => task.setPage((current) => current + 1)}
                  className="rounded-md border border-line px-3 py-1 text-sm disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}

          {activeTab === 'Calendar' && (
            <TaskCalendar
              tasks={task.tasks}
              loading={task.isLoadingTasks}
              hasProject={Boolean(workspace.activeProject)}
              error={task.taskLoadError}
              onRetry={task.refreshTasks}
              onEdit={openTaskEditor}
            />
          )}

          {activeTab === 'Sprints' && (
            <SprintPage
              projectId={workspace.activeProject?.id}
              projectName={workspace.activeProject?.name}
              tasks={task.allTasks}
              onTaskStatus={saveTaskStatus}
              onNotice={notify}
              onTasksChanged={task.refreshTasks}
            />
          )}

          {activeTab === 'Timeline' && (
            <ProjectTimeline
              projectName={workspace.activeProject?.name ?? 'Project'}
              sprints={sprint.sprints}
              tasks={task.allTasks}
              loading={sprint.loading || task.isLoadingTasks}
              error={sprint.error || task.taskLoadError}
              onRetry={() => {
                sprint.refresh()
                task.refreshTasks()
              }}
              onOpenSprint={() => setActiveTab('Sprints')}
              onEditTask={openTaskEditor}
            />
          )}

          {activeTab === 'Overview' && (
            <>
              {task.taskLoadError && (
                <TaskLoadError error={task.taskLoadError} onRetry={task.refreshTasks} />
              )}
              <Overview
                tasks={task.allTasks}
                workspaceName={workspace.activeWorkspace?.name}
                projects={workspace.projects}
                activeProjectId={workspace.activeProjectId}
                loading={task.isLoadingTasks || workspace.isLoadingProjects}
                onProject={workspace.setActiveProjectId}
                onCreate={() => setTaskModalOpen(true)}
                onNewProject={() => workspace.activeWorkspaceId ? setProjectModalOpen(true) : setWorkspaceModalOpen(true)}
                onBoard={() => setActiveTab('Board')}
              />
            </>
          )}

          {activeTab === 'Members' && (
            <WorkspaceMembersPanel
              workspaceName={workspace.activeWorkspace?.name}
              actorRole={workspace.activeWorkspace?.role}
              members={member.members}
              loading={member.isLoadingMembers}
              error={member.error}
              updating={member.isUpdatingMember}
              onRetry={() => void member.refreshMembers()}
              onRoleChange={changeMemberRole}
              onRemove={removeWorkspaceMember}
            />
          )}

          {activeTab === 'Settings' && (
            <SettingsPage
              theme={theme}
              onTheme={setTheme}
              email={user.email ?? ''}
              workspaceName={workspace.activeWorkspace?.name}
              role={workspace.activeWorkspace?.role}
            />
          )}
        </div>
      </main>
    </div>

    {notice && (
      <div className="fixed bottom-5 right-5 z-40 rounded-lg border border-line bg-panel px-4 py-3 text-sm shadow-xl" role="status" aria-live="polite" aria-atomic="true">
        {notice}
      </div>
    )}

    <WorkspaceModal
      open={workspaceModalOpen}
      loading={workspace.isCreatingWorkspace}
      onClose={() => setWorkspaceModalOpen(false)}
      onSubmit={async (name) => {
        try {
          await workspace.createWorkspace(name)
        } catch (error) {
          notify(error instanceof Error ? error.message : 'Could not create workspace')
          throw error
        }
      }}
    />

    <ProjectModal
      open={projectModalOpen}
      loading={workspace.isCreatingProject}
      onClose={() => setProjectModalOpen(false)}
      onSubmit={async (name, description) => {
        try {
          await workspace.createProject(name, description)
        } catch (error) {
          notify(error instanceof Error ? error.message : 'Could not create project')
          throw error
        }
      }}
    />

    <CreateTaskModal
      open={taskModalOpen}
      loading={task.isCreatingTask}
      projectName={workspace.activeProject?.name}
      labels={label.labels}
      selectedLabelIds={createTaskLabelIds}
      onToggleLabel={(id) => toggleLabel(id, setCreateTaskLabelIds)}
      members={member.members}
      selectedAssigneeIds={createTaskAssigneeIds}
      onToggleAssignee={(id) => toggleLabel(id, setCreateTaskAssigneeIds)}
      isLoadingMembers={member.isLoadingMembers}
      newLabelName={newLabelName}
      newLabelColor={newLabelColor}
      onNewLabelNameChange={setNewLabelName}
      onNewLabelColorChange={setNewLabelColor}
      onCreateLabel={() => void createLabel('create')}
      isCreating={label.isCreating}
      isLoading={label.isLoading}
      error={label.error}
      onRetry={label.refreshLabels}
      onClose={closeCreateTaskModal}
      onSubmit={async (input) => {
        try {
          await task.createTask(input)
          setCreateTaskLabelIds([])
          setCreateTaskAssigneeIds([])
        } catch (error) {
          notify(error instanceof Error ? error.message : 'Could not create task')
          throw error
        }
      }}
    />

    <EditTaskModal
      initialSection={editingTaskSection}
      task={editingTask}
      updating={task.isUpdatingTask}
      deleting={task.isDeletingTask}
      labels={label.labels}
      selectedLabelIds={editTaskLabelIds}
      onToggleLabel={(id) => toggleLabel(id, setEditTaskLabelIds)}
      members={member.members}
      selectedAssigneeIds={editTaskAssigneeIds}
      onToggleAssignee={(id) => toggleLabel(id, setEditTaskAssigneeIds)}
      isLoadingMembers={member.isLoadingMembers}
      newLabelName={newLabelName}
      newLabelColor={newLabelColor}
      onNewLabelNameChange={setNewLabelName}
      onNewLabelColorChange={setNewLabelColor}
      onCreateLabel={() => void createLabel('edit')}
      isCreating={label.isCreating}
      isLoading={label.isLoading}
      error={label.error}
      onRetry={label.refreshLabels}
      onClose={() => setEditingTask(null)}
      onUpdate={async (input) => {
        try {
          await updateEditingTask(input)
          await task.setTaskLabels(editingTask!.id, editTaskLabelIds)
          await task.setTaskAssignees(editingTask!.id, editTaskAssigneeIds)
        } catch (error) {
          notify(error instanceof Error ? error.message : 'Could not save task assignees')
          throw error
        }
      }}
      onDelete={deleteEditingTask}
    />

    <InvitationLinkModal
      open={Boolean(invitationLink)}
      email={invitationLink?.email ?? ''}
      inviteUrl={invitationLink?.url ?? ''}
      onClose={() => setInvitationLink(null)}
    />

    <WorkspaceInvitesModal
      open={invitesModalOpen}
      loading={invitation.isLoadingInvites}
      error={invitation.error}
      workspaceName={workspace.activeWorkspace?.name}
      invites={invitation.invites}
      actionInviteId={invitation.actionInviteId}
      onRevoke={invitation.revokeInvite}
      onResend={invitation.resendInvite}
      onRetry={invitation.refreshInvites}
      onClose={() => setInvitesModalOpen(false)}
    />

    <InviteMemberModal
      open={inviteModalOpen}
      loading={isInvitingMember}
      workspaceName={workspace.activeWorkspace?.name}
      onClose={() => setInviteModalOpen(false)}
      onSubmit={inviteWorkspaceMember}
    />
  </div>
}

function Sidebar({
  workspaces,
  projects,
  activeWorkspaceId,
  activeProjectId,
  activeTab,
  isLoading,
  onWorkspace,
  onProject,
  onAddWorkspace,
  onAddProject,
  onTab,
  onInbox,
}: {
  workspaces: Workspace[]
  projects: Array<{ id: string; name: string }>
  activeWorkspaceId: string
  activeProjectId: string
  activeTab: string
  isLoading: boolean
  onWorkspace: (id: string) => void
  onProject: (id: string) => void
  onAddWorkspace: () => void
  onAddProject: () => void
  onTab: (tab: string) => void
  onInbox: () => void
}) {
  const nav = [
    { label: 'Overview', icon: Home },
    { label: 'Task list', icon: Check },
    { label: 'Board', icon: FolderKanban },
    { label: 'Calendar', icon: CalendarDays },
    { label: 'Sprints', icon: Flag },
    { label: 'Timeline', icon: Activity },
    { label: 'Members', icon: Users },
    { label: 'Settings', icon: Settings2 },
  ]

  return (
    <aside className="app-sidebar sticky top-0 flex h-screen w-[248px] shrink-0 flex-col border-r border-line bg-panel px-3 py-4 max-[680px]:w-[64px] max-[680px]:px-2">
      <a href="/" className="mb-6 flex h-11 items-center gap-2.5 rounded-lg px-2 text-ink no-underline max-[680px]:justify-center">
        <span className="brand-mark grid h-8 w-8 place-items-center rounded-lg font-display text-base font-extrabold text-white">N</span>
        <strong className="text-sm max-[680px]:hidden">Nexora</strong>
      </a>

      <div className="workspace-switcher mb-4 rounded-xl border border-line bg-canvas p-2">
        <label className="mb-1 block px-1 text-[9px] font-bold uppercase tracking-[.1em] text-quiet max-[680px]:sr-only">
          Workspace
        </label>
        <select
          aria-label="Select workspace"
          value={activeWorkspaceId}
          onChange={(event) => onWorkspace(event.target.value)}
          className="workspace-select w-full truncate bg-transparent px-1 py-1 text-xs font-semibold outline-none"
        >
          <option value="" disabled>Select workspace</option>
          {workspaces.map((item) => (
            <option key={item.id} value={item.id}>{item.name}</option>
          ))}
        </select>
      </div>

      <nav className="space-y-1" aria-label="Workspace navigation">
        {nav.map(({ label, icon: Icon }) => {
          const targetTab = label === 'Task list' ? 'List' : label

          return (
            <button
              type="button"
              key={label}
              onClick={() => onTab(targetTab)}
              aria-label={label}
              aria-current={activeTab === targetTab ? 'page' : undefined}
              className={`flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-xs font-medium transition max-[680px]:justify-center max-[680px]:px-1 ${activeTab === targetTab ? 'bg-brand-soft text-brand' : 'text-quiet hover:bg-canvas hover:text-ink'}`}
            >
              <Icon size={16} aria-hidden="true" />
              <span className="max-[680px]:hidden">{label}</span>
            </button>
          )
        })}

        <button
          type="button"
          onClick={onInbox}
          aria-label="Notifications"
          className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-xs font-medium text-quiet transition hover:bg-canvas hover:text-ink max-[680px]:justify-center max-[680px]:px-1"
        >
          <Inbox size={16} aria-hidden="true" />
          <span className="max-[680px]:hidden">Inbox</span>
        </button>
      </nav>

      <div className="mt-6 border-t border-line pt-4">
        <div className="mb-2 flex items-center justify-between px-2">
          <span className="text-[9px] font-bold uppercase tracking-[.1em] text-quiet max-[680px]:hidden">Projects</span>
          <button
            type="button"
            onClick={onAddProject}
            aria-label="Add project"
            className="text-quiet hover:text-brand"
          >
            <CirclePlus size={15} />
          </button>
        </div>

        {isLoading ? (
          <p className="px-2 py-2 text-[10px] text-quiet" role="status">Loading projects…</p>
        ) : (
          projects.map((item) => (
            <button
              type="button"
              key={item.id}
              onClick={() => onProject(item.id)}
              aria-label={`Open ${item.name} project`}
              aria-pressed={activeProjectId === item.id}
              className={`flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-xs max-[680px]:justify-center ${activeProjectId === item.id ? 'bg-brand-soft font-semibold text-brand' : 'text-quiet hover:bg-canvas'}`}
            >
              <FolderKanban size={14} aria-hidden="true" />
              <span className="truncate max-[680px]:hidden">{item.name}</span>
            </button>
          ))
        )}
      </div>

      <button
        type="button"
        onClick={onAddWorkspace}
        className="mt-auto flex items-center gap-2 rounded-lg border border-line px-2.5 py-2 text-left text-[11px] font-semibold text-quiet hover:bg-canvas max-[680px]:justify-center max-[680px]:px-0"
        aria-label="Add workspace"
      >
        <Users size={14} aria-hidden="true" />
        <span className="max-[680px]:hidden">Add workspace</span>
      </button>
    </aside>
  )
}

function Overview({
  tasks,
  workspaceName,
  projects,
  activeProjectId,
  loading,
  onProject,
  onCreate,
  onNewProject,
  onBoard,
}: {
  tasks: Task[]
  workspaceName?: string
  projects: Array<{ id: string; name: string; description?: string | null }>
  activeProjectId: string
  loading: boolean
  onProject: (id: string) => void
  onCreate: () => void
  onNewProject: () => void
  onBoard: () => void
}) {
  const completed = tasks.filter((item) => item.status === 'DONE').length
  const inProgress = tasks.filter((item) => item.status === 'IN_PROGRESS').length
  const overdue = tasks.filter((item) => item.dueDate && new Date(item.dueDate) < new Date() && item.status !== 'DONE').length
  const upcoming = tasks.filter((item) => item.dueDate && item.status !== 'DONE').sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime()).slice(0, 4)
  const recent = [...tasks].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()).slice(0, 4)

  const metrics = [
    { label: 'Total tasks', value: tasks.length, icon: ClipboardList, tint: 'metric-violet' },
    { label: 'In progress', value: inProgress, icon: Activity, tint: 'metric-blue' },
    { label: 'Completed', value: completed, icon: Check, tint: 'metric-green' },
    { label: 'Overdue', value: overdue, icon: CalendarDays, tint: 'metric-amber' },
  ]

  return (
    <section className="dashboard-page pt-7 pb-12">
      <header className="dashboard-welcome">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.13em] text-brand">{workspaceName || 'Your workspace'}</p>
          <h2 className="mt-2 font-display text-[26px] font-bold tracking-tight">Good to see you again</h2>
          <p className="mt-1 text-sm text-quiet">Here’s a clear view of the work moving across your team.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={onNewProject} className="secondary-action"><FolderKanban size={15} />New project</button>
          <button onClick={onCreate} className="primary-action"><CirclePlus size={15} />New task</button>
        </div>
      </header>

      <div className="dashboard-metrics">
        {metrics.map(({ label, value, icon: Icon, tint }) => (
          <article className="metric-card" key={label}>
            <div className={`metric-icon ${tint}`}><Icon size={17} /></div>
            <p>{label}</p>
            <strong>{loading ? '—' : value}</strong>
            <small>{activeProjectId ? 'In selected project' : 'Select a project to see tasks'}</small>
          </article>
        ))}
      </div>

      <div className="dashboard-grid">
        <section className="dashboard-panel projects-panel">
          <header className="dashboard-panel-head">
            <div><h3>Projects</h3><p>Choose a project to view its work.</p></div>
            <button onClick={onNewProject} aria-label="Create project"><CirclePlus size={16} /></button>
          </header>

          {projects.length ? (
            <div className="project-grid">
              {projects.slice(0, 4).map((project, index) => (
                <button
                  key={project.id}
                  onClick={() => onProject(project.id)}
                  className={`project-card ${project.id === activeProjectId ? 'selected' : ''}`}
                >
                  <span className={`project-glyph project-glyph-${index % 4}`}><FolderKanban size={17} /></span>
                  <span className="project-card-title">{project.name}</span>
                  <span className="project-card-description">{project.description || 'Open project workspace'}</span>
                  <span className="project-card-footer">Open project <ArrowRight size={12} /></span>
                </button>
              ))}
            </div>
          ) : (
            <div className="dashboard-empty">
              <FolderKanban size={21} />
              <b>No projects yet</b>
              <span>Create a project to start organizing team tasks.</span>
              <button onClick={onNewProject}>Create a project</button>
            </div>
          )}

          {projects.length > 4 && <p className="project-count">Showing 4 of {projects.length} projects</p>}
        </section>

        <section className="dashboard-panel status-panel">
          <header className="dashboard-panel-head">
            <div><h3>Task status</h3><p>{activeProjectId ? 'Progress in this project' : 'Select a project to see task progress'}</p></div>
            <button className="text-link" onClick={onBoard}>View board <ArrowRight size={12} /></button>
          </header>
          <div className="status-total"><strong>{loading ? '—' : tasks.length}</strong><span>tasks in view</span></div>
          <div className="status-bars">
            {[
              { name: 'To do', count: tasks.filter(t => t.status === 'TODO').length, style: 'bar-todo' },
              { name: 'In progress', count: inProgress, style: 'bar-progress' },
              { name: 'Done', count: completed, style: 'bar-done' },
            ].map((row) => (
              <div className="status-row" key={row.name}>
                <div><span>{row.name}</span><b>{loading ? '—' : row.count}</b></div>
                <i><em className={row.style} style={{ width: `${tasks.length ? (row.count / tasks.length) * 100 : 0}%` }} /></i>
              </div>
            ))}
          </div>
        </section>

        <section className="dashboard-panel">
          <header className="dashboard-panel-head">
            <div><h3>Recently updated</h3><p>Tasks with the latest changes.</p></div>
            <Activity size={16} className="text-quiet" />
          </header>
          {recent.length ? (
            <div className="dashboard-task-list">
              {recent.map((item) => (
                <div className="dashboard-task-row" key={item.id}>
                  <span className={`task-status-dot ${item.status.toLowerCase()}`} />
                  <span className="dashboard-task-name">
                    {item.title}
                    <small>Updated {new Date(item.updatedAt).toLocaleDateString()}</small>
                  </span>
                  <span className={`priority-pill ${item.priority.toLowerCase()}`}>{item.priority.toLowerCase()}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="dashboard-muted">{loading ? 'Loading project tasks…' : 'No updated tasks to show.'}</p>
          )}
        </section>

        <section className="dashboard-panel">
          <header className="dashboard-panel-head">
            <div><h3>Upcoming</h3><p>Tasks with a due date.</p></div>
            <CalendarDays size={16} className="text-quiet" />
          </header>
          {upcoming.length ? (
            <div className="dashboard-task-list">
              {upcoming.map((item) => (
                <div className="dashboard-task-row" key={item.id}>
                  <CalendarDays size={14} className="text-quiet" />
                  <span className="dashboard-task-name">
                    {item.title}
                    <small>{new Date(item.dueDate!).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</small>
                  </span>
                  <span className={`priority-pill ${item.status === 'DONE' ? 'done' : 'due'}`}>{item.status.replace('_', ' ').toLowerCase()}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="dashboard-muted">{loading ? 'Loading due dates…' : 'No upcoming due dates in this project.'}</p>
          )}
        </section>
      </div>
    </section>
  )
}

function SettingsPage({
  theme,
  onTheme,
  email,
  workspaceName,
  role,
}: {
  theme: 'light' | 'dark'
  onTheme: (theme: 'light' | 'dark') => void
  email: string
  workspaceName?: string
  role?: string
}) {
  return (
    <section className="settings-page pt-7 pb-12">
      <header className="mb-6">
        <p className="text-[10px] font-bold uppercase tracking-[.13em] text-brand">Preferences</p>
        <h2 className="mt-2 font-display text-2xl font-bold">Settings</h2>
        <p className="mt-1 text-sm text-quiet">Manage your appearance and review your current account context.</p>
      </header>

      <div className="settings-layout">
        <section className="settings-card">
          <div className="settings-card-title">
            <div><h3>Appearance</h3><p>Choose how Nexora looks across the landing page and workspace.</p></div>
            <Sun size={17} />
          </div>

          <div className="theme-options">
            {([
              { value: 'light', title: 'Light mode', description: 'Soft surfaces and bright workspace', icon: Sun },
              { value: 'dark', title: 'Night mode', description: 'Dark surfaces with calm contrast', icon: Moon },
            ] as const).map(({ value, title, description, icon: Icon }) => (
              <button
                key={value}
                onClick={() => onTheme(value)}
                aria-pressed={theme === value}
                className={`theme-option ${theme === value ? 'selected' : ''}`}
              >
                <span className={`theme-option-art ${value}`}><Icon size={18} /><i /><i /><i /></span>
                <span><b>{title}</b><small>{description}</small></span>
                <span className="theme-radio" />
              </button>
            ))}
          </div>

          <p className="settings-hint">Your choice is saved to this browser and follows you between Nexora pages.</p>
        </section>

        <section className="settings-card">
          <div className="settings-card-title">
            <div><h3>Account</h3><p>Signed-in identity for this session.</p></div>
            <Users size={17} />
          </div>
          <dl className="settings-facts">
            <div><dt>Email</dt><dd>{email || 'No email available'}</dd></div>
            <div><dt>Active workspace</dt><dd>{workspaceName || 'No workspace selected'}</dd></div>
            <div><dt>Your role</dt><dd>{role?.toLowerCase() || 'Not available'}</dd></div>
          </dl>
        </section>
      </div>
    </section>
  )
}
