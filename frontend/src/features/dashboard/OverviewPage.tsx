import { Activity, ArrowRight, ArrowUpRight, CalendarDays, Check, CirclePlus, ClipboardList, Flag, FolderKanban } from 'lucide-react'
import type { Task } from '../../app/types'
import type { Sprint } from '../../services/sprint.service'
import type { Notification } from '../../services/notification.service'
import { ProjectIcon, UserAvatar } from '../../components/ui/EntityIcons'

type ProjectSummary = { id: string; name: string; description?: string | null }

export function OverviewPage({
  tasks, workspaceName, projects, activeProjectId, loading, onProject, onCreate,
  onNewProject, onBoard, currentUserId, activeSprint, notifications,
  onNotificationClick, onSprints, onOpenTask,
}: {
  tasks: Task[]
  workspaceName?: string
  projects: ProjectSummary[]
  activeProjectId: string
  loading: boolean
  onProject: (id: string) => void
  onCreate: () => void
  onNewProject: () => void
  onBoard: () => void
  currentUserId: string
  activeSprint?: Sprint
  notifications: Notification[]
  onNotificationClick: (notification: Notification) => void
  onSprints: () => void
  onOpenTask: (task: Task) => void
}) {
  const completed = tasks.filter((item) => item.status === 'DONE').length
  const inProgress = tasks.filter((item) => item.status === 'IN_PROGRESS').length
  const open = tasks.filter((item) => item.status !== 'DONE').length
  const overdue = tasks.filter((item) => item.dueDate && new Date(item.dueDate) < new Date() && item.status !== 'DONE').length
  const upcoming = tasks.filter((item) => item.dueDate && item.status !== 'DONE').sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime()).slice(0, 4)
  const recent = [...tasks].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()).slice(0, 4)
  const myTasks = tasks.filter((item) => item.status !== 'DONE' && item.assignees.some((assignee) => assignee.id === currentUserId)).slice(0, 4)
  const sprintTasks = activeSprint ? tasks.filter((item) => item.sprintId === activeSprint.id) : []
  const sprintComplete = sprintTasks.filter((item) => item.status === 'DONE').length
  const metrics = [
    { label: 'Open tasks', value: open, icon: ClipboardList, tint: 'metric-violet' },
    { label: 'In progress', value: inProgress, icon: Activity, tint: 'metric-blue' },
    { label: 'Completed', value: completed, icon: Check, tint: 'metric-green' },
    { label: 'Overdue', value: overdue, icon: CalendarDays, tint: 'metric-amber' },
  ]

  return <section className="dashboard-page app-content-section">
    <header className="dashboard-welcome page-heading"><div><p className="page-eyebrow">{workspaceName || 'YOUR WORKSPACE'}</p><h2>Workspace overview</h2><p>A clear view of the work moving across your team.</p></div><div className="flex gap-2"><button onClick={onNewProject} className="secondary-action"><FolderKanban size={15}/>New project</button><button onClick={onCreate} className="primary-action"><CirclePlus size={15}/>New task</button></div></header>
    <div className="dashboard-metrics">{metrics.map(({label,value,icon:Icon,tint})=><article className="metric-card" key={label}><div className={`metric-icon ${tint}`}><Icon size={17}/></div><p>{label}</p><strong>{loading?'—':value}</strong><small>{activeProjectId?'Selected project':'Select a project'}</small></article>)}</div>
    <div className="dashboard-grid">
      <section className="dashboard-panel projects-panel"><header className="dashboard-panel-head"><div><h3>Projects</h3><p>Jump into a project workspace.</p></div><button onClick={onNewProject} aria-label="Create project"><CirclePlus size={16}/></button></header>{projects.length?<div className="project-grid">{projects.slice(0,4).map((project)=><button key={project.id} onClick={()=>onProject(project.id)} className={`project-card ${project.id===activeProjectId?'selected':''}`}><span className="project-glyph"><ProjectIcon size={17}/></span><span className="project-card-title">{project.name}</span><span className="project-card-description">{project.description||'Project workspace'}</span><span className="project-card-footer">{project.id===activeProjectId?'Currently selected':'Open project'}<ArrowRight size={12}/></span></button>)}</div>:<div className="dashboard-empty"><ProjectIcon size={21}/><b>No projects yet</b><span>Create a project to organize team tasks.</span><button onClick={onNewProject}>Create a project</button></div>}{projects.length>4&&<p className="project-count">Showing 4 of {projects.length} projects</p>}</section>
      <section className="dashboard-panel status-panel"><header className="dashboard-panel-head"><div><h3>Task progress</h3><p>{activeProjectId?'Status breakdown for this project':'Select a project to view progress'}</p></div><button className="text-link" onClick={onBoard}>View board <ArrowRight size={12}/></button></header><div className="status-total"><strong>{loading?'—':tasks.length}</strong><span>tasks in project</span></div><div className="status-bars">{[{name:'To do',count:tasks.filter((t)=>t.status==='TODO').length,style:'bar-todo'},{name:'In progress',count:inProgress,style:'bar-progress'},{name:'Done',count:completed,style:'bar-done'}].map((row)=><div className="status-row" key={row.name}><div><span>{row.name}</span><b>{loading?'—':row.count}</b></div><i><em className={row.style} style={{width:`${tasks.length?(row.count/tasks.length)*100:0}%`}}/></i></div>)}</div></section>
      <section className="dashboard-panel"><header className="dashboard-panel-head"><div><h3>My tasks</h3><p>Open tasks assigned to you.</p></div><ClipboardList size={16} className="text-quiet"/></header>{myTasks.length?<div className="dashboard-task-list">{myTasks.map((item)=><button className="dashboard-task-row dashboard-task-action" key={item.id} onClick={()=>onOpenTask(item)}><span className={`task-status-dot ${item.status.toLowerCase()}`}/><span className="dashboard-task-name">{item.title}<small>{item.priority.toLowerCase()} priority{item.dueDate?` · due ${new Date(item.dueDate).toLocaleDateString()}`:''}</small></span><ArrowUpRight size={14}/></button>)}</div>:<p className="dashboard-muted">{loading?'Loading your tasks…':'No open tasks assigned to you here.'}</p>}</section>
      <section className="dashboard-panel"><header className="dashboard-panel-head"><div><h3>Active sprint</h3><p>{activeSprint?.name||'Sprint status for this project'}</p></div><button className="text-link" onClick={onSprints}>Open sprints <ArrowRight size={12}/></button></header>{activeSprint?<><div className="sprint-overview-goal"><Flag size={15}/><span>{activeSprint.goal||'No sprint goal added.'}</span></div><div className="sprint-overview-count"><strong>{loading?'—':sprintComplete}<small> / {loading?'—':sprintTasks.length}</small></strong><span>tasks completed</span></div><div className="sprint-overview-track"><i style={{width:`${sprintTasks.length?(sprintComplete/sprintTasks.length)*100:0}%`}}/></div><p className="sprint-overview-dates">{new Date(activeSprint.startDate).toLocaleDateString(undefined,{month:'short',day:'numeric'})} – {new Date(activeSprint.endDate).toLocaleDateString(undefined,{month:'short',day:'numeric'})}</p></>:<p className="dashboard-muted">No active sprint in this project.</p>}</section>
      <section className="dashboard-panel"><header className="dashboard-panel-head"><div><h3>Recent task updates</h3><p>Tasks most recently changed.</p></div><Activity size={16} className="text-quiet"/></header>{recent.length?<div className="dashboard-task-list">{recent.map((item)=><div className="dashboard-task-row" key={item.id}><span className={`task-status-dot ${item.status.toLowerCase()}`}/><span className="dashboard-task-name">{item.title}<small>Updated {new Date(item.updatedAt).toLocaleDateString()}</small></span><span className={`priority-pill ${item.priority.toLowerCase()}`}>{item.priority.toLowerCase()}</span></div>)}</div>:<p className="dashboard-muted">{loading?'Loading project tasks…':'No task updates yet.'}</p>}</section>
      <section className="dashboard-panel"><header className="dashboard-panel-head"><div><h3>Upcoming deadlines</h3><p>Tasks with a due date.</p></div><CalendarDays size={16} className="text-quiet"/></header>{upcoming.length?<div className="dashboard-task-list">{upcoming.map((item)=><div className="dashboard-task-row" key={item.id}><CalendarDays size={14} className="text-quiet"/><span className="dashboard-task-name">{item.title}<small>{new Date(item.dueDate!).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})}</small></span><span className={`priority-pill ${item.status==='DONE'?'done':'due'}`}>{item.status.replace('_',' ').toLowerCase()}</span></div>)}</div>:<p className="dashboard-muted">{loading?'Loading deadlines…':'No upcoming deadlines in this project.'}</p>}</section>
      <section className="dashboard-panel team-activity-panel"><header className="dashboard-panel-head"><div><h3>Team activity</h3><p>Recent notifications and comments.</p></div><Activity size={16} className="text-quiet"/></header>{notifications.length?<div className="dashboard-activity-list">{notifications.slice(0,4).map((notification)=><button key={notification.id} onClick={()=>onNotificationClick(notification)} className="dashboard-activity-row"><UserAvatar name={notification.actor?.displayName || notification.actor?.email || 'Nexora member'} size={25}/><span><b>{notification.message}</b><small>{new Date(notification.createdAt).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}</small></span>{!notification.isRead&&<i aria-label="Unread"/>}</button>)}</div>:<p className="dashboard-muted">No recent team notifications.</p>}</section>
    </div>
  </section>
}
