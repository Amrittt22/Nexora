import {
  Activity,
  ArrowRight,
  CalendarDays,
  Check,
  CirclePlus,
  ClipboardList,
  FolderKanban,
} from 'lucide-react'
import type { Task } from '../../app/types'

export function OverviewPage({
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
  const overdue = tasks.filter(
    (item) =>
      item.dueDate && new Date(item.dueDate) < new Date() && item.status !== 'DONE',
  ).length
  const upcoming = tasks
    .filter((item) => item.dueDate && item.status !== 'DONE')
    .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime())
    .slice(0, 4)
  const recent = [...tasks]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 4)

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
          <p className="text-[10px] font-bold uppercase tracking-[.13em] text-brand">
            {workspaceName || 'Your workspace'}
          </p>
          <h2 className="mt-2 font-display text-[26px] font-bold tracking-tight">
            Good to see you again
          </h2>
          <p className="mt-1 text-sm text-quiet">
            Here’s a clear view of the work moving across your team.
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={onNewProject} className="secondary-action">
            <FolderKanban size={15} />
            New project
          </button>
          <button onClick={onCreate} className="primary-action">
            <CirclePlus size={15} />
            New task
          </button>
        </div>
      </header>

      <div className="dashboard-metrics">
        {metrics.map(({ label, value, icon: Icon, tint }) => (
          <article className="metric-card" key={label}>
            <div className={`metric-icon ${tint}`}>
              <Icon size={17} />
            </div>
            <p>{label}</p>
            <strong>{loading ? '—' : value}</strong>
            <small>
              {activeProjectId ? 'In selected project' : 'Select a project to see tasks'}
            </small>
          </article>
        ))}
      </div>

      <div className="dashboard-grid">
        <section className="dashboard-panel projects-panel">
          <header className="dashboard-panel-head">
            <div>
              <h3>Projects</h3>
              <p>Choose a project to view its work.</p>
            </div>
            <button onClick={onNewProject} aria-label="Create project">
              <CirclePlus size={16} />
            </button>
          </header>

          {projects.length ? (
            <div className="project-grid">
              {projects.slice(0, 4).map((project, index) => (
                <button
                  key={project.id}
                  onClick={() => onProject(project.id)}
                  className={`project-card ${project.id === activeProjectId ? 'selected' : ''}`}
                >
                  <span className={`project-glyph project-glyph-${index % 4}`}>
                    <FolderKanban size={17} />
                  </span>
                  <span className="project-card-title">{project.name}</span>
                  <span className="project-card-description">
                    {project.description || 'Open project workspace'}
                  </span>
                  <span className="project-card-footer">
                    Open project <ArrowRight size={12} />
                  </span>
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

          {projects.length > 4 && (
            <p className="project-count">Showing 4 of {projects.length} projects</p>
          )}
        </section>

        <section className="dashboard-panel status-panel">
          <header className="dashboard-panel-head">
            <div>
              <h3>Task status</h3>
              <p>
                {activeProjectId
                  ? 'Progress in this project'
                  : 'Select a project to see task progress'}
              </p>
            </div>
            <button className="text-link" onClick={onBoard}>
              View board <ArrowRight size={12} />
            </button>
          </header>
          <div className="status-total">
            <strong>{loading ? '—' : tasks.length}</strong>
            <span>tasks in view</span>
          </div>
          <div className="status-bars">
            {[
              { name: 'To do', count: tasks.filter((t) => t.status === 'TODO').length, style: 'bar-todo' },
              { name: 'In progress', count: inProgress, style: 'bar-progress' },
              { name: 'Done', count: completed, style: 'bar-done' },
            ].map((row) => (
              <div className="status-row" key={row.name}>
                <div>
                  <span>{row.name}</span>
                  <b>{loading ? '—' : row.count}</b>
                </div>
                <i>
                  <em
                    className={row.style}
                    style={{
                      width: `${tasks.length ? (row.count / tasks.length) * 100 : 0}%`,
                    }}
                  />
                </i>
              </div>
            ))}
          </div>
        </section>

        <section className="dashboard-panel">
          <header className="dashboard-panel-head">
            <div>
              <h3>Recently updated</h3>
              <p>Tasks with the latest changes.</p>
            </div>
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
                  <span className={`priority-pill ${item.priority.toLowerCase()}`}>
                    {item.priority.toLowerCase()}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="dashboard-muted">
              {loading ? 'Loading project tasks…' : 'No updated tasks to show.'}
            </p>
          )}
        </section>

        <section className="dashboard-panel">
          <header className="dashboard-panel-head">
            <div>
              <h3>Upcoming</h3>
              <p>Tasks with a due date.</p>
            </div>
            <CalendarDays size={16} className="text-quiet" />
          </header>
          {upcoming.length ? (
            <div className="dashboard-task-list">
              {upcoming.map((item) => (
                <div className="dashboard-task-row" key={item.id}>
                  <CalendarDays size={14} className="text-quiet" />
                  <span className="dashboard-task-name">
                    {item.title}
                    <small>
                      {new Date(item.dueDate!).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </small>
                  </span>
                  <span className={`priority-pill ${item.status === 'DONE' ? 'done' : 'due'}`}>
                    {item.status.replace('_', ' ').toLowerCase()}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="dashboard-muted">
              {loading ? 'Loading due dates…' : 'No upcoming due dates in this project.'}
            </p>
          )}
        </section>
      </div>
    </section>
  )
}
