import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Activity,
  CalendarDays,
  Check,
  Flag,
  FolderKanban,
  LayoutGrid,
  List,
  Settings2,
  Users,
} from 'lucide-react'
import AuthPage from '../features/auth/AuthPage'
import ResetPasswordPage from '../features/auth/ResetPasswordPage'
import { useAuth } from '../features/auth/AuthContext'
import { signOut } from '../services/auth.service'
import { sendWorkspaceMemberInvite } from '../services/workspace-invite.service'
import { useWorkspaceData } from '../hooks/useWorkspaceData'
import { useRealtime } from '../hooks/useRealtime'
import { useTaskData } from '../hooks/useTaskData'
import { useTaskRealtime } from '../hooks/useTaskRealtime'
import { useProjectSprintRealtime } from '../hooks/useProjectSprintRealtime'
import { useSprintData } from '../hooks/useSprintData'
import { useLabelData } from '../hooks/useLabelData'
import { useWorkspaceMembers } from '../hooks/useWorkspaceMembers'
import { useWorkspaceInvites } from '../hooks/useWorkspaceInvites'
import { useTaskEditorState } from '../hooks/useTaskEditorState'
import type { Project, TaskStatus, WorkspaceMember } from './types'
import { useWorkspacePresence } from '../hooks/useWorkspacePresence'
import {
  TaskBoard,
  TaskCalendar,
  TaskFilterBar,
  TaskList,
  TaskLoadError,
} from '../components/tasks/TaskViews'
import { TaskPaginationBar } from '../components/tasks/TaskPaginationBar'
import WorkspaceMembersPanel from '../components/workspaces/WorkspaceMembersPanel'
import { CreateTaskModal, EditTaskModal } from '../components/modals/TaskModals'
import {
  ProjectDeletionModal,
  ProjectModal,
  WorkspaceModal,
} from '../components/workspaces/WorkspaceModals'
import {
  InvitationLinkModal,
  InviteMemberModal,
  WorkspaceInvitesModal,
} from '../components/workspaces/InviteModals'
import { Sidebar } from '../components/layout/Sidebar'
import { AppHeader } from '../components/layout/AppHeader'
import { OverviewPage } from '../features/dashboard/OverviewPage'
import { SettingsPage } from '../features/settings/SettingsPage'
import InvitePage from '../features/invites/InvitePage'
import SprintPage from '../features/sprints/SprintPage'
import { useNotificationData } from '../hooks/useNotificationData'
import type { Notification } from '../services/notification.service'
import LandingPage from '../features/landing/LandingPage'
import ProjectTimeline from '../features/timeline/ProjectTimeline'
import { deleteProject } from '../services/project.service'

const tabs = [
  { label: 'Overview', icon: LayoutGrid },
  { label: 'My Tasks', icon: Check },
  { label: 'List', icon: List },
  { label: 'Board', icon: FolderKanban },
  { label: 'Calendar', icon: CalendarDays },
  { label: 'Sprints', icon: Flag },
  { label: 'Timeline', icon: Activity },
  { label: 'Members', icon: Users },
  { label: 'Settings', icon: Settings2 },
]

const viewTabs = tabs.filter(({ label }) => ['List', 'Board', 'Calendar'].includes(label))

export default function App() {
  const { user, isLoading: isLoadingAuth } = useAuth()
  const isInvitePage = window.location.pathname === '/invite'
  const isResetPasswordPage = window.location.pathname === '/reset-password'

  const [activeTab, setActiveTab] = useState(() => {
    const routeView = new URLSearchParams(window.location.search).get('view')
    if (routeView && tabs.some((tab) => tab.label === routeView)) return routeView
    const savedTab =
      localStorage.getItem('nexora-active-tab') ??
      localStorage.getItem('devflow-active-tab')

    return tabs.some((tab) => tab.label === savedTab) ? savedTab! : 'Overview'
  })

  const [notice, setNotice] = useState('')
  const [workspaceModalOpen, setWorkspaceModalOpen] = useState(false)
  const [projectModalOpen, setProjectModalOpen] = useState(false)
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null)
  const [isDeletingProject, setIsDeletingProject] = useState(false)
  const deletingProjectRef = useRef(false)

  const notify = useCallback((message: string) => setNotice(message), [])
  const workspace = useWorkspaceData(isLoadingAuth, user?.id, notify)
  const navigateTab = useCallback((nextTab: string) => {
    setActiveTab(nextTab)
    const url = new URL(window.location.href)
    if (nextTab === 'Overview') url.searchParams.delete('view')
    else url.searchParams.set('view', nextTab)
    if (workspace.activeProjectId) url.searchParams.set('project', workspace.activeProjectId)
    window.history.pushState({}, '', `${url.pathname}${url.search}${url.hash}`)
  }, [workspace.activeProjectId])
  const navigateProject = useCallback((nextProjectId: string) => {
    workspace.setActiveProjectId(nextProjectId)
    const url = new URL(window.location.href)
    url.searchParams.set('project', nextProjectId)
    window.history.pushState({}, '', `${url.pathname}${url.search}${url.hash}`)
  }, [workspace.setActiveProjectId])
  const projectId = workspace.activeProject?.id
  const task = useTaskData(projectId, notify)
  const sprint = useSprintData(projectId)
  const label = useLabelData(workspace.activeWorkspaceId, notify)
  const member = useWorkspaceMembers(workspace.activeWorkspaceId, notify)

  useEffect(() => {
    const routeProjectId = new URLSearchParams(window.location.search).get('project')
    if (routeProjectId && workspace.projects.some((project) => project.id === routeProjectId) && workspace.activeProjectId !== routeProjectId) {
      workspace.setActiveProjectId(routeProjectId)
    }
  }, [workspace.activeProjectId, workspace.projects, workspace.setActiveProjectId])


  const isAuthenticated = !isLoadingAuth && Boolean(user?.id)
  useRealtime(workspace.activeWorkspace?.id ?? null, isAuthenticated, user?.id)
  const presence = useWorkspacePresence(
    workspace.activeWorkspaceId,
  )
  const refreshTasks = useCallback(async () => {
    task.refreshTasks()
    task.refreshPaginatedTasks()
  }, [task.refreshTasks, task.refreshPaginatedTasks])
  useTaskRealtime({ projectId, onTaskChanged: refreshTasks })

  function handleProjectDeleted(deletedProjectId: string) {
    const wasActiveProject = workspace.activeProjectId === deletedProjectId
    workspace.removeProject(deletedProjectId)
    if (wasActiveProject) {
      navigateTab('Overview')
      taskEditor.setEditingTask(null)
      taskEditor.closeCreateTaskModal()
    }
    if (projectToDelete?.id === deletedProjectId) {
      setProjectToDelete(null)
    }
  }

  useProjectSprintRealtime({
    workspaceId: workspace.activeWorkspaceId,
    projectId,
    onProjectsChanged: workspace.refreshProjects,
    onProjectDeleted: handleProjectDeleted,
    onSprintsChanged: sprint.refresh,
    onTasksChanged: refreshTasks,
  })

  const taskEditor = useTaskEditorState({
    updateTask: task.updateTask,
    deleteTask: task.deleteTask,
    createLabel: label.createLabel,
    notify,
  })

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

  const notificationData = useNotificationData(isLoadingAuth, user?.id)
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
      notify(
        error instanceof Error
          ? error.message
          : 'Could not mark notification as read',
      )
    }
  }

  async function confirmProjectDeletion() {
    const project = projectToDelete
    if (!project || deletingProjectRef.current) return

    deletingProjectRef.current = true
    setIsDeletingProject(true)
    try {
      await deleteProject(project.id)
      handleProjectDeleted(project.id)
      setProjectToDelete(null)
      notify(`Project "${project.name}" deleted`)
    } finally {
      deletingProjectRef.current = false
      setIsDeletingProject(false)
    }
  }

  async function markAllNotificationsRead() {
    try {
      await notificationData.markAllAsRead()
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : 'Could not mark notifications as read',
      )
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
        navigateTab('Board')
        taskEditor.openTaskEditor(selectedTask)
      } else {
        notify('Task is not available in the currently selected project')
        notificationButtonRef.current?.focus()
      }
    } catch (error) {
      notify(
        error instanceof Error ? error.message : 'Could not open notification',
      )
    }
  }

  useEffect(() => {
    localStorage.setItem('nexora-active-tab', activeTab)
  }, [activeTab])

  useEffect(() => {
    const syncView = () => {
      const routeView = new URLSearchParams(window.location.search).get('view')
      setActiveTab(routeView && tabs.some((tab) => tab.label === routeView) ? routeView : 'Overview')
      const routeProjectId = new URLSearchParams(window.location.search).get('project')
      if (routeProjectId && workspace.projects.some((project) => project.id === routeProjectId)) {
        workspace.setActiveProjectId(routeProjectId)
      }
    }
    window.addEventListener('popstate', syncView)
    return () => window.removeEventListener('popstate', syncView)
  }, [workspace.projects, workspace.setActiveProjectId])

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
      const result = await sendWorkspaceMemberInvite(
        workspace.activeWorkspaceId,
        email,
        role,
      )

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
    const current = task.allTasks.find((item) => item.id === id)
    if (!current) throw new Error('Task is no longer available')
    const updated = await task.updateTask(id, { status, version: current.version })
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

  if (isLoadingAuth) {
    return (
      <div
        className="dark grid min-h-screen place-items-center bg-canvas text-ink"
        role="status"
        aria-live="polite"
      >
        Checking your session…
      </div>
    )
  }

  if (isResetPasswordPage) {
    return (
      <div className="dark min-h-screen">
        <ResetPasswordPage />
      </div>
    )
  }

  if (!user) {
    if (window.location.pathname === '/') return <LandingPage />
    return (
      <div className="dark min-h-screen">
        <AuthPage
          initialMode={
            window.location.pathname === '/signup' ? 'signup' : 'login'
          }
        />
      </div>
    )
  }

  if (isInvitePage) {
    return (
      <div className="dark min-h-screen">
        <InvitePage user={user} />
      </div>
    )
  }

  return (
    <div className="dark app-shell min-h-screen bg-canvas text-ink">
      <div className="flex min-h-screen">
        <Sidebar
          workspaces={workspace.workspaces}
          projects={workspace.projects}
          activeWorkspaceId={workspace.activeWorkspaceId}
          activeProjectId={workspace.activeProjectId}
          activeTab={activeTab}
          isLoading={workspace.isLoadingWorkspaces}
          onWorkspace={workspace.setActiveWorkspaceId}
          onProject={navigateProject}
          canDeleteProjects={canInviteMembers}
          onDeleteProject={(id) => {
            const project = workspace.projects.find((item) => item.id === id)
            if (project) setProjectToDelete(project)
          }}
          onAddWorkspace={() => setWorkspaceModalOpen(true)}
          onAddProject={() =>
            workspace.activeWorkspaceId
              ? setProjectModalOpen(true)
              : notify('Create a workspace first')
          }
          onTab={navigateTab}
          onInbox={() => setNotificationsOpen(true)}
          unreadCount={notificationData.unreadCount}
          workspaceRole={workspace.activeWorkspace?.role}
          onlineCount={presence.onlineCount}
          memberCount={member.members.length}
          userName={String(user.user_metadata?.full_name || user.email || 'Nexora member')}
          userEmail={user.email ?? undefined}
          userAvatarUrl={String(user.user_metadata?.avatar_url || user.user_metadata?.picture || '') || null}
          onSignOut={() => void handleSignOut()}
        />

        <main className="min-w-0 flex-1">
          <AppHeader
            title={
              ['List', 'Board', 'Calendar'].includes(activeTab)
                ? workspace.activeProject?.name ?? activeTab
                : activeTab
            }
            user={user}
            searchValue={task.search}
            onSearch={(value) => {
              task.setSearch(value)
              if (value) navigateTab('List')
            }}
            onlineMembers={member.members.filter((item) => presence.onlineUserIds.has(item.id)).slice(0, 4)}
            canInviteMembers={canInviteMembers}
            hasActiveWorkspace={Boolean(workspace.activeWorkspace)}
            notificationsOpen={notificationsOpen}
            notificationButtonRef={notificationButtonRef}
            notifications={notificationData.notifications}
            unreadCount={notificationData.unreadCount}
            loadingNotifications={notificationData.loading}
            notificationsError={notificationData.error}
            notificationsAuthLoading={notificationData.authLoading}
            notificationsAuthenticated={notificationData.isAuthenticated}
            isMarkingAllRead={notificationData.isMarkingAllRead}
            markingNotificationIds={notificationData.markingNotificationIds}
            onOpenInvitesModal={() => setInvitesModalOpen(true)}
            onOpenInviteModal={() => setInviteModalOpen(true)}
            onToggleNotifications={() =>
              setNotificationsOpen((current) => !current)
            }
            onMarkNotificationRead={markNotificationRead}
            onMarkAllNotificationsRead={markAllNotificationsRead}
            onRetryNotifications={() =>
              void notificationData.refreshNotifications()
            }
            onNotificationClick={handleNotificationClick}
            onCloseNotifications={closeNotifications}
            onSignOut={() => void handleSignOut()}
          />

          <div className="mx-auto max-w-[1200px] px-6 py-5 max-[680px]:px-4">
            {['List', 'Board', 'Calendar'].includes(activeTab) && <nav
              className="flex gap-1 overflow-x-auto border-b border-line"
              aria-label="Project views"
            >
              {viewTabs.map(({ label: tabLabel, icon: Icon }) => (
                <button
                  type="button"
                  key={tabLabel}
                  aria-current={activeTab === tabLabel ? 'page' : undefined}
                  onClick={() => navigateTab(tabLabel)}
                  className={`flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-semibold ${activeTab === tabLabel ? 'border-brand text-brand' : 'border-transparent text-quiet'}`}
                ><Icon size={14} aria-hidden="true" />{tabLabel}</button>
              ))}
            </nav>}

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
                onCreate={() => taskEditor.setTaskModalOpen(true)}
                onStatus={(id, status) => void updateStatus(id, status)}
                onEdit={taskEditor.openTaskEditor}
                onActivity={(selectedTask) =>
                  taskEditor.openTaskEditor(selectedTask, 'activity')
                }
              />
            )}

            {activeTab === 'List' && (
              <TaskList
                tasks={task.paginatedTasks}
                loading={task.isLoadingPage}
                hasProject={Boolean(workspace.activeProject)}
                hasFilters={
                  Boolean(task.search.trim()) ||
                  task.status !== 'ALL' ||
                  task.priority !== 'ALL' ||
                  task.dueDate !== 'ALL'
                }
                error={task.paginatedLoadError}
                onRetry={task.refreshPaginatedTasks}
                onEdit={taskEditor.openTaskEditor}
                onActivity={(selectedTask) =>
                  taskEditor.openTaskEditor(selectedTask, 'activity')
                }
              />
            )}

            {activeTab === 'My Tasks' && (
              <section className="my-tasks-view">
                <div className="task-view-heading"><div><p className="page-eyebrow">PERSONAL WORK</p><h2>My Tasks</h2><p>Open tasks assigned to you in the selected project.</p></div></div>
                <TaskList
                  tasks={task.allTasks.filter((item) => item.assignees.some((assignee) => assignee.id === user.id))}
                  loading={task.isLoadingTasks}
                  hasProject={Boolean(workspace.activeProject)}
                  hasFilters={Boolean(task.search.trim()) || task.status !== 'ALL' || task.priority !== 'ALL' || task.dueDate !== 'ALL'}
                  error={task.taskLoadError}
                  onRetry={task.refreshTasks}
                  onEdit={taskEditor.openTaskEditor}
                  onActivity={(selectedTask) => taskEditor.openTaskEditor(selectedTask, 'activity')}
                />
              </section>
            )}

            {activeTab === 'List' && workspace.activeProject && (
              <TaskPaginationBar
                page={task.page}
                pageSize={task.pageSize}
                totalTasks={task.totalTasks}
                totalPages={task.totalPages}
                sortBy={task.sortBy}
                sortOrder={task.sortOrder}
                isLoadingPage={task.isLoadingPage}
                onPageChange={task.setPage}
                onPageSizeChange={task.setPageSize}
                onSortByChange={task.setSortBy}
                onSortOrderToggle={() =>
                  task.setSortOrder((current) =>
                    current === 'asc' ? 'desc' : 'asc',
                  )
                }
              />
            )}

            {activeTab === 'Calendar' && (
              <TaskCalendar
                tasks={task.tasks}
                loading={task.isLoadingTasks}
                hasProject={Boolean(workspace.activeProject)}
                error={task.taskLoadError}
                onRetry={task.refreshTasks}
                onEdit={taskEditor.openTaskEditor}
              />
            )}

            {activeTab === 'Sprints' && (
              <SprintPage
                projectId={workspace.activeProject?.id}
                projectName={workspace.activeProject?.name}
                tasks={task.allTasks}
                onTaskStatus={saveTaskStatus}
                onNotice={notify}
                sprintData={sprint}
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
                onOpenSprint={() => navigateTab('Sprints')}
                onEditTask={taskEditor.openTaskEditor}
              />
            )}

            {activeTab === 'Overview' && (
              <>
                {task.taskLoadError && (
                  <TaskLoadError
                    error={task.taskLoadError}
                    onRetry={task.refreshTasks}
                  />
                )}
                <OverviewPage
                  tasks={task.allTasks}
                  workspaceName={workspace.activeWorkspace?.name}
                  projects={workspace.projects}
                  activeProjectId={workspace.activeProjectId}
                  loading={task.isLoadingTasks || workspace.isLoadingProjects}
                  onProject={navigateProject}
                  onCreate={() => taskEditor.setTaskModalOpen(true)}
                  onNewProject={() =>
                    workspace.activeWorkspaceId
                      ? setProjectModalOpen(true)
                      : setWorkspaceModalOpen(true)
                  }
                  onBoard={() => navigateTab('Board')}
                  currentUserId={user.id}
                  activeSprint={sprint.sprints.find((item) => item.status === 'ACTIVE')}
                  notifications={notificationData.notifications}
                  onNotificationClick={handleNotificationClick}
                  onSprints={() => navigateTab('Sprints')}
                  onOpenTask={(selectedTask) => taskEditor.openTaskEditor(selectedTask)}
                />
              </>
            )}

            {activeTab === 'Members' && (
              <WorkspaceMembersPanel
                workspaceName={workspace.activeWorkspace?.name}
                actorRole={workspace.activeWorkspace?.role}
                members={member.members}
                onlineUserIds={presence.onlineUserIds}
                onlineCount={presence.onlineCount}
                loading={member.isLoadingMembers}
                error={member.error}
                updating={member.isUpdatingMember}
                onRetry={() => void member.refreshMembers()}
                canManageInvites={canInviteMembers}
                onOpenInvite={() => setInviteModalOpen(true)}
                onOpenInvites={() => setInvitesModalOpen(true)}
                onRoleChange={changeMemberRole}
                onRemove={removeWorkspaceMember}
              />
            )}
            {activeTab === 'Settings' && (
              <SettingsPage
                email={user.email ?? ''}
                workspaceName={workspace.activeWorkspace?.name}
                role={workspace.activeWorkspace?.role}
              />
            )}
          </div>
        </main>
      </div>

      {notice && (
        <div
          className="fixed bottom-5 right-5 z-40 rounded-lg border border-line bg-panel px-4 py-3 text-sm shadow-xl"
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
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
            notify(
              error instanceof Error
                ? error.message
                : 'Could not create workspace',
            )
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
            notify(
              error instanceof Error
                ? error.message
                : 'Could not create project',
            )
            throw error
          }
        }}
      />

      <ProjectDeletionModal
        key={projectToDelete?.id ?? 'no-project'}
        open={Boolean(projectToDelete)}
        projectName={projectToDelete?.name}
        loading={isDeletingProject}
        onClose={() => setProjectToDelete(null)}
        onSubmit={confirmProjectDeletion}
      />

      <CreateTaskModal
        open={taskEditor.taskModalOpen}
        loading={task.isCreatingTask}
        projectName={workspace.activeProject?.name}
        labels={label.labels}
        selectedLabelIds={taskEditor.createTaskLabelIds}
        onToggleLabel={taskEditor.toggleCreateLabel}
        members={member.members}
        selectedAssigneeIds={taskEditor.createTaskAssigneeIds}
        onToggleAssignee={taskEditor.toggleCreateAssignee}
        isLoadingMembers={member.isLoadingMembers}
        newLabelName={taskEditor.newLabelName}
        newLabelColor={taskEditor.newLabelColor}
        onNewLabelNameChange={taskEditor.setNewLabelName}
        onNewLabelColorChange={taskEditor.setNewLabelColor}
        onCreateLabel={() => void taskEditor.handleCreateLabel('create')}
        isCreating={label.isCreating}
        isLoading={label.isLoading}
        error={label.error}
        onRetry={label.refreshLabels}
        onClose={taskEditor.closeCreateTaskModal}
        onSubmit={async (input) => {
          try {
            await task.createTask(input)
            taskEditor.setCreateTaskLabelIds([])
            taskEditor.setCreateTaskAssigneeIds([])
          } catch (error) {
            notify(
              error instanceof Error ? error.message : 'Could not create task',
            )
            throw error
          }
        }}
      />

      <EditTaskModal
        initialSection={taskEditor.editingTaskSection}
        task={taskEditor.editingTask}
        updating={task.isUpdatingTask}
        deleting={task.isDeletingTask}
        labels={label.labels}
        selectedLabelIds={taskEditor.editTaskLabelIds}
        onToggleLabel={taskEditor.toggleEditLabel}
        members={member.members}
        selectedAssigneeIds={taskEditor.editTaskAssigneeIds}
        onToggleAssignee={taskEditor.toggleEditAssignee}
        isLoadingMembers={member.isLoadingMembers}
        newLabelName={taskEditor.newLabelName}
        newLabelColor={taskEditor.newLabelColor}
        onNewLabelNameChange={taskEditor.setNewLabelName}
        onNewLabelColorChange={taskEditor.setNewLabelColor}
        onCreateLabel={() => void taskEditor.handleCreateLabel('edit')}
        isCreating={label.isCreating}
        isLoading={label.isLoading}
        error={label.error}
        onRetry={label.refreshLabels}
        onClose={() => taskEditor.setEditingTask(null)}
        onUpdate={async (input) => {
          await taskEditor.updateEditingTask({
            ...input,
            version: taskEditor.editingTask!.version,
            labelIds: taskEditor.editTaskLabelIds,
            assigneeIds: taskEditor.editTaskAssigneeIds,
          })
        }}
        onReloadLatest={taskEditor.reloadEditingTask}
        onDelete={taskEditor.deleteEditingTask}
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
  )
}
