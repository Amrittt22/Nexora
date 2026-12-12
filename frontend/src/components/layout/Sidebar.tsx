import { useEffect, useRef, useState } from 'react'
import {
  Activity,
  CalendarDays,
  CheckCheck,
  ChevronDown,
  CirclePlus,
  Flag,
  FolderKanban,
  Home,
  Inbox,
  Settings2,
  LogOut,
  List,
  Trash2,
  Users,
} from 'lucide-react'
import type { Workspace } from '../../services/api.service'
import { BrandMark } from '../brand/BrandMark'
import { ProjectIcon, UserAvatar, WorkspaceIcon } from '../ui/EntityIcons'
import { useDismissibleDetails } from '../../hooks/useDismissibleDetails'
import { useAuth } from '../../features/auth/AuthContext'

const navItems = [
  { label: 'Overview', icon: Home },
  { label: 'My Tasks', icon: CheckCheck },
  { label: 'Task List', tab: 'List', icon: List },
  { label: 'Task Board', tab: 'Board', icon: FolderKanban },
  { label: 'Sprints', icon: Flag },
  { label: 'Timeline', icon: Activity },
  { label: 'Calendar', icon: CalendarDays },
  { label: 'Members', icon: Users },
  { label: 'Settings', icon: Settings2 },
]

function WorkspaceSwitcher({
  workspaces,
  activeWorkspaceId,
  workspaceRole,
  onlineCount,
  onWorkspace,
}: {
  workspaces: Workspace[]
  activeWorkspaceId: string
  workspaceRole?: string
  onlineCount: number
  onWorkspace: (id: string) => void
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([])
  const activeIndex = Math.max(0, workspaces.findIndex(({ id }) => id === activeWorkspaceId))
  const activeWorkspace = workspaces.find(({ id }) => id === activeWorkspaceId)

  useEffect(() => {
    if (open) optionRefs.current[activeIndex]?.focus()
  }, [activeIndex, open])

  useEffect(() => {
    if (!open) return
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false)
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      setOpen(false)
      triggerRef.current?.focus()
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  const moveFocus = (index: number) => {
    if (!workspaces.length) return
    const next = (index + workspaces.length) % workspaces.length
    optionRefs.current[next]?.focus()
  }

  return (
    <div ref={rootRef} className="app-workspace-switcher workspace-switcher mb-5">
      <button
        ref={triggerRef}
        type="button"
        className="workspace-switcher-trigger"
        aria-label={`Workspace: ${activeWorkspace?.name ?? 'Select workspace'}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls="workspace-switcher-options"
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            if (!open) {
              setOpen(true)
              return
            }
            const index = optionRefs.current.indexOf(document.activeElement as HTMLButtonElement)
            moveFocus(event.key === 'ArrowDown' ? index + 1 : index - 1)
          }
        }}
      >
        <span className="workspace-avatar"><WorkspaceIcon size={17} /></span>
        <span className="workspace-switch-copy">
          <span className="workspace-switch-label">Workspace</span>
          <span className="workspace-switch-name">{activeWorkspace?.name ?? 'Select workspace'}</span>
          <small>{workspaceRole ? workspaceRole.toLowerCase() : 'Team workspace'} · {onlineCount} online</small>
        </span>
        <ChevronDown className={`workspace-chevron${open ? ' is-open' : ''}`} size={14} aria-hidden="true" />
      </button>

      {open && (
        <div
          id="workspace-switcher-options"
          className="workspace-switcher-options"
          role="listbox"
          aria-label="Select workspace"
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault()
              const index = optionRefs.current.indexOf(document.activeElement as HTMLButtonElement)
              moveFocus(index + 1)
            } else if (event.key === 'ArrowUp') {
              event.preventDefault()
              const index = optionRefs.current.indexOf(document.activeElement as HTMLButtonElement)
              moveFocus(index - 1)
            } else if (event.key === 'Home') {
              event.preventDefault()
              moveFocus(0)
            } else if (event.key === 'End') {
              event.preventDefault()
              moveFocus(workspaces.length - 1)
            }
          }}
        >
          {workspaces.length ? workspaces.map((workspace, index) => (
            <button
              key={workspace.id}
              ref={(element) => { optionRefs.current[index] = element }}
              type="button"
              role="option"
              aria-selected={workspace.id === activeWorkspaceId}
              className="workspace-switcher-option"
              onClick={() => {
                onWorkspace(workspace.id)
                setOpen(false)
                triggerRef.current?.focus()
              }}
            >
              <WorkspaceIcon size={16} />
              <span>{workspace.name}</span>
            </button>
          )) : (
            <p className="workspace-switcher-empty">No workspaces available.</p>
          )}
        </div>
      )}
    </div>
  )
}

export function Sidebar({
  workspaces,
  projects,
  activeWorkspaceId,
  activeProjectId,
  activeTab,
  isLoading,
  onWorkspace,
  onProject,
  canDeleteProjects,
  onDeleteProject,
  onAddWorkspace,
  onAddProject,
  onTab,
  onInbox,
  unreadCount,
  workspaceRole,
  onlineCount,
  memberCount,
  onSignOut,
}: {
  workspaces: Workspace[]
  projects: Array<{ id: string; name: string }>
  activeWorkspaceId: string
  activeProjectId: string
  activeTab: string
  isLoading: boolean
  onWorkspace: (id: string) => void
  onProject: (id: string) => void
  canDeleteProjects: boolean
  onDeleteProject: (id: string) => void
  onAddWorkspace: () => void
  onAddProject: () => void
  onTab: (tab: string) => void
  onInbox: () => void
  unreadCount: number
  workspaceRole?: string
  onlineCount: number
  memberCount: number
  onSignOut: () => void
}) {
  const accountMenuRef = useDismissibleDetails()
  const { user, profile } = useAuth()
  const userName = profile?.displayName?.trim()
    || String(user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email || 'Nexora member')
  const userEmail = profile?.email || user?.email || undefined
  const userAvatarUrl = String(user?.user_metadata?.avatar_url || user?.user_metadata?.picture || '') || null

  return (
    <aside className="app-sidebar sticky top-0 flex h-screen w-[232px] shrink-0 flex-col border-r border-line bg-panel px-3 py-4 max-[680px]:w-[60px] max-[680px]:px-2">
      <a
        href="/"
        className="app-sidebar-brand mb-5 flex h-11 items-center gap-2.5 rounded-lg px-2 text-ink no-underline max-[680px]:justify-center"
      >
        <BrandMark size={32} />
        <strong className="text-sm max-[680px]:hidden">Nexora</strong>
      </a>

      <WorkspaceSwitcher
        workspaces={workspaces}
        activeWorkspaceId={activeWorkspaceId}
        workspaceRole={workspaceRole}
        onlineCount={onlineCount}
        onWorkspace={onWorkspace}
      />

      <nav className="space-y-1" aria-label="Workspace navigation">
        {navItems.map(({ label, tab = label, icon: Icon }) => {
          const targetTab = tab

          return (
            <button
              type="button"
              key={label}
              onClick={() => onTab(targetTab)}
              aria-label={label}
              aria-current={activeTab === targetTab ? 'page' : undefined}
              className={`flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-xs font-medium transition max-[680px]:justify-center max-[680px]:px-1 ${
                activeTab === targetTab
                  ? 'bg-brand-soft text-brand'
                  : 'text-quiet hover:bg-canvas hover:text-ink'
              }`}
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
          className={`app-sidebar-nav-item relative flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-xs font-medium transition hover:bg-canvas hover:text-ink max-[680px]:justify-center max-[680px]:px-1 ${activeTab === 'Inbox' ? 'active' : 'text-quiet'}`}
        >
          <Inbox size={16} aria-hidden="true" />
          <span className="max-[680px]:hidden">Inbox</span>
          {unreadCount > 0 && <span className="inbox-count" aria-label={`${unreadCount} unread`}>{unreadCount > 99 ? '99+' : unreadCount}</span>}
        </button>
      </nav>

      <div className="mt-6 border-t border-line pt-4">
        <div className="mb-2 flex items-center justify-between px-2">
          <span className="text-[9px] font-bold uppercase tracking-[.1em] text-quiet max-[680px]:hidden">
            Projects
          </span>
            <button
            type="button"
            onClick={onAddProject}
            aria-label="Add project"
            className="text-quiet hover:text-brand"
          >
            <CirclePlus size={15} />
          </button>
        </div>

        {!isLoading && <div className="sidebar-team-info max-[680px]:hidden"><Users size={13}/><span>{memberCount} members</span><span className="team-presence-dot"/>{onlineCount} online</div>}
        {isLoading ? (
          <p className="px-2 py-2 text-[10px] text-quiet" role="status">
            Loading projects…
          </p>
        ) : (
          projects.map((item) => (
            <div key={item.id} className="group flex items-center gap-1">
              <button
                type="button"
                onClick={() => onProject(item.id)}
                aria-label={`Open ${item.name} project`}
                aria-pressed={activeProjectId === item.id}
                className={`flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md px-2 text-left text-xs max-[680px]:justify-center ${
                  activeProjectId === item.id
                    ? 'bg-brand-soft font-semibold text-brand'
                    : 'text-quiet hover:bg-canvas'
                }`}
              >
                <ProjectIcon size={14} />
                <span className="truncate max-[680px]:hidden">{item.name}</span>
              </button>
              {canDeleteProjects && (
                <button
                  type="button"
                  onClick={() => onDeleteProject(item.id)}
                  aria-label={`Delete ${item.name} project`}
                  title={`Delete ${item.name}`}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-quiet hover:bg-rose-50 hover:text-rose-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand dark:hover:bg-rose-950/40"
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              )}
            </div>
          ))
        )}
      </div>

      <div className="mt-auto space-y-2">
        <button type="button" onClick={onAddWorkspace} className="add-workspace-button flex w-full items-center gap-2 rounded-lg border border-line px-2.5 py-2 text-left text-[11px] font-semibold text-quiet hover:bg-canvas max-[680px]:justify-center max-[680px]:px-0" aria-label="Add workspace"><Users size={14} aria-hidden="true" /><span className="max-[680px]:hidden">Add workspace</span></button>
        <details ref={accountMenuRef} className="sidebar-account"><summary aria-label="Account menu"><UserAvatar name={userName} avatarPath={profile?.avatarPath} imageUrl={userAvatarUrl} size={29}/><span className="sidebar-account-copy max-[680px]:hidden"><b>{userName}</b><small>{userEmail || 'Nexora member'}</small></span><ChevronDown size={13} aria-hidden="true"/></summary><div className="sidebar-account-menu"><b>{workspaceRole ? `${workspaceRole.toLowerCase()} · ${memberCount} members` : 'Account'}</b><button type="button" onClick={onSignOut}><LogOut size={14} aria-hidden="true"/>Sign out</button></div></details>
      </div>
    </aside>
  )
}
