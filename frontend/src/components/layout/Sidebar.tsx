import {
  Activity,
  CalendarDays,
  Check,
  CirclePlus,
  Flag,
  FolderKanban,
  Home,
  Inbox,
  Settings2,
  Trash2,
  Users,
} from 'lucide-react'
import type { Workspace } from '../../services/api.service'

const navItems = [
  { label: 'Overview', icon: Home },
  { label: 'Task list', icon: Check },
  { label: 'Board', icon: FolderKanban },
  { label: 'Calendar', icon: CalendarDays },
  { label: 'Sprints', icon: Flag },
  { label: 'Timeline', icon: Activity },
  { label: 'Members', icon: Users },
  { label: 'Settings', icon: Settings2 },
]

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
}) {
  return (
    <aside className="app-sidebar sticky top-0 flex h-screen w-[248px] shrink-0 flex-col border-r border-line bg-panel px-3 py-4 max-[680px]:w-[64px] max-[680px]:px-2">
      <a
        href="/"
        className="mb-6 flex h-11 items-center gap-2.5 rounded-lg px-2 text-ink no-underline max-[680px]:justify-center"
      >
        <span className="brand-mark grid h-8 w-8 place-items-center rounded-lg font-display text-base font-extrabold text-white">
          N
        </span>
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
          <option value="" disabled>
            Select workspace
          </option>
          {workspaces.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </div>

      <nav className="space-y-1" aria-label="Workspace navigation">
        {navItems.map(({ label, icon: Icon }) => {
          const targetTab = label === 'Task list' ? 'List' : label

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
          className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-xs font-medium text-quiet transition hover:bg-canvas hover:text-ink max-[680px]:justify-center max-[680px]:px-1"
        >
          <Inbox size={16} aria-hidden="true" />
          <span className="max-[680px]:hidden">Inbox</span>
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
                <FolderKanban size={14} aria-hidden="true" />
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
