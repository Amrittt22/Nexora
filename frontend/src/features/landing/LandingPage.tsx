import { useEffect, useRef, useState } from 'react'
import {
  Activity, ArrowDown, ArrowRight, Bell, CalendarDays, Check, CheckCheck,
  ChevronDown, Circle, ClipboardList, Code2, Columns3, FolderKanban, GitBranch, LayoutDashboard,
  List, Menu, MessageCircle, MoreHorizontal, Plus, ShieldCheck, Users, X,
} from 'lucide-react'
import { TaskBoard } from '../../components/tasks/TaskViews'
import type { Task } from '../../app/types'
import { BrandMark } from '../../components/brand/BrandMark'
import { WorkspaceIcon } from '../../components/ui/EntityIcons'

const previewTasks: Task[] = [
  { id: 'sample-1', title: 'Refine account setup', description: 'Review the onboarding steps and edge cases.', status: 'TODO', priority: 'MEDIUM', version: 1, dueDate: null, projectId: 'sample-project', createdAt: '', updatedAt: '', labels: [{ id: 'label-1', name: 'Product', color: '#a3e635' }], assignees: [{ id: 'person-1', email: 'alex@example.test', displayName: 'Alex Morgan' }] },
  { id: 'sample-2', title: 'Build invite flow', description: 'Connect workspace invitations to the setup journey.', status: 'IN_PROGRESS', priority: 'HIGH', version: 1, dueDate: null, projectId: 'sample-project', createdAt: '', updatedAt: '', labels: [{ id: 'label-2', name: 'Engineering', color: '#60a5fa' }], assignees: [{ id: 'person-2', email: 'jamie@example.test', displayName: 'Jamie Taylor' }] },
  { id: 'sample-3', title: 'Create project brief', description: null, status: 'DONE', priority: 'LOW', version: 1, dueDate: null, projectId: 'sample-project', createdAt: '', updatedAt: '', labels: [], assignees: [{ id: 'person-3', email: 'morgan@example.test', displayName: 'Morgan Lee' }] },
]

const features = [
  { icon: FolderKanban, title: 'Project Management', text: 'Organize work with projects, tasks and views.', status: 'Available' },
  { icon: ClipboardList, title: 'Sprints & Planning', text: 'Plan, run and track sprints with your team.', status: 'Available' },
  { icon: Users, title: 'Real-time Collaboration', text: 'Live updates, comments, notifications and presence.', status: 'Available' },
  { icon: ShieldCheck, title: 'Conflict-safe Editing', text: 'Keep your work consistent with optimistic concurrency.', status: 'Available' },
  { icon: Code2, title: 'Developer Integrations', text: 'GitHub connections for code and pull requests are planned.', status: 'Coming soon' },
  { icon: Activity, title: 'Detailed Insights', text: 'Expanded reporting and analytics are planned.', status: 'Coming soon' },
]

function Brand() {
  return <a className="landing-brand" href="/" aria-label="Nexora home"><BrandMark size={32}/><span>Nexora</span></a>
}

function ProductPreview() {
  const tasks = [
    { title: 'Finalize onboarding flow', tag: 'Product', status: 'In progress', initials: 'AL' },
    { title: 'Review launch checklist', tag: 'Planning', status: 'Open', initials: 'MK' },
    { title: 'Prepare sprint demo', tag: 'Engineering', status: 'In progress', initials: 'JT' },
  ]
  return <div className="product-frame" aria-label="Illustrative Nexora workspace preview">
    <div className="product-windowbar"><span/><span/><span/><div className="window-address"><ShieldCheck size={12}/> Example workspace · sample data</div><MoreHorizontal size={16}/></div>
    <div className="product-app">
      <aside className="preview-sidebar"><div className="preview-workspace"><span className="preview-logo"><WorkspaceIcon size={14}/></span><span>Northstar Studio</span><ChevronDown size={12} aria-hidden="true"/></div>
        <div className="preview-sideitem active"><LayoutDashboard size={14}/> Overview</div><div className="preview-sideitem"><CheckCheck size={14}/> My tasks</div>
        <div className="preview-label">WORKSPACE</div><div className="preview-sideitem"><Users size={14}/> Team</div>
        <div className="preview-label">PROJECTS <Plus size={11}/></div><div className="preview-sideitem selected"><i className="project-dot"/> Product launch</div><div className="preview-sideitem"><i className="project-dot blue-dot"/> Website refresh</div>
        <div className="preview-profile"><span className="person-avatar">AM</span><span><b>Alex Morgan</b><small>Product lead</small></span></div>
      </aside>
      <div className="preview-main"><header className="preview-topbar"><span className="crumb">Product launch <span>/</span> Overview</span><div className="preview-top-actions"><span className="preview-avatars"><i>AM</i><i>JT</i><i>+3</i></span><Bell size={14}/></div></header>
        <div className="preview-content"><div className="preview-heading"><div><p>MONDAY, SEPTEMBER 16</p><h3>Project overview</h3><small>A snapshot of your team’s sample work.</small></div><span className="preview-demo-button"><Plus size={13}/> New task</span></div>
          <div className="preview-stats"><div><span>Open tasks</span><b>12</b><small>Across 2 projects</small></div><div><span>In progress</span><b>5</b><small>Moving this week</small></div><div><span>Sprint progress</span><b>68%</b><small>6 of 9 points done</small></div></div>
          <div className="preview-projects"><div className="preview-section-title"><b>Active projects</b><span>View all <ArrowRight size={11}/></span></div><div className="preview-project-grid"><article><i className="project-dot"/><b>Product launch</b><small>8 tasks · Updated today</small><div className="progress-track"><i style={{ width: '72%' }}/></div></article><article><i className="project-dot blue-dot"/><b>Website refresh</b><small>12 tasks · Updated yesterday</small><div className="progress-track blue-progress"><i style={{ width: '45%' }}/></div></article></div></div>
          <div className="preview-lower"><section className="preview-task-panel"><div className="preview-panel-title"><div><b>Recent tasks</b><small>Illustrative sample tasks</small></div><MoreHorizontal size={15}/></div>{tasks.map((task) => <div className="preview-task-row" key={task.title}><Circle size={13}/><span>{task.title}<small><i className="mini-tag">{task.tag}</i></small></span><time>{task.status}</time><b className="task-avatar">{task.initials}</b></div>)}</section>
            <section className="preview-activity"><div className="preview-panel-title"><div><b>Upcoming</b><small>Team events</small></div><CalendarDays size={14}/></div><div className="preview-event"><span>18<br/><small>SEP</small></span><div><b>Sprint planning</b><small>10:00 AM · Team room</small></div></div><div className="preview-event"><span>20<br/><small>SEP</small></span><div><b>Product review</b><small>2:30 PM · Team room</small></div></div></section>
          </div>
        </div>
      </div>
    </div>
  </div>
}

function ProjectBoardPreview() {
  const previewRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (previewRef.current) previewRef.current.inert = true
  }, [])
  return <div className="showcase-preview board-preview" aria-label="Illustrative project board preview using sample data"><div className="showcase-window-head"><span><i className="project-dot"/> Product launch <small>/ Tasks</small></span><span className="preview-avatars"><i>AL</i><i>JT</i><i>ML</i></span></div><div className="board-toolbar"><div className="view-tabs"><span className="selected"><Columns3/> Board</span><span><List/> List</span><span><CalendarDays/> Calendar</span><span><Activity/> Timeline</span></div><span className="preview-demo-button"><Plus size={12}/> Add task</span></div><div ref={previewRef} className="landing-board-preview app-shell" aria-hidden="true"><TaskBoard tasks={previewTasks} loading={false} hasProject onCreate={() => undefined} onStatus={() => undefined} onEdit={() => undefined} onActivity={() => undefined}/></div><div className="preview-caption">Nexora task board · illustrative sample data</div></div>
}

function SprintPreview() {
  return <div className="showcase-preview sprint-preview" aria-label="Illustrative sprint planning preview"><div className="showcase-window-head"><span><Activity size={14}/> Sprint 08 <small>· Mobile launch</small></span><span className="sprint-state">ACTIVE</span></div><div className="sprint-summary"><div><small>SPRINT GOAL</small><b>Ship the new onboarding experience</b><span>Sep 16 – Sep 27 · 2 weeks</span></div><div className="sprint-progress"><b>68%</b><small>6 of 9 tasks complete</small><i><em/></i></div></div><div className="sprint-lifecycle"><div className="done"><i><Check size={11}/></i><span>Planned</span></div><b/><div className="current"><i>2</i><span>Active</span></div><b/><div><i>3</i><span>Completed</span></div></div><div className="sprint-task-list"><div className="preview-section-title"><b>Sprint tasks</b><span>Assigned to team</span></div>{[['Finalize welcome screens','DONE','AL'],['Connect invite endpoint','IN PROGRESS','JT'],['Add onboarding tests','TO DO','MK']].map(([title,status,person])=><div className="sprint-task-row" key={title}><span className={status==='DONE'?'task-check complete':'task-check'}>{status==='DONE'&&<Check size={10}/>}</span><b>{title}</b><small>{status.replace(' ',' ')}</small><i className="task-avatar">{person}</i></div>)}</div><div className="sprint-timeline"><span>Sep 16</span><i><em/></i><span>Sep 27</span></div></div>
}

function CollaborationPreview() {
  return <div className="showcase-preview collab-preview" aria-label="Illustrative real-time collaboration preview"><div className="showcase-window-head"><span><Users size={14}/> Workspace activity</span><span className="online-pill"><i/> 4 members online</span></div><div className="presence-row"><span className="presence-avatar">AL<i/></span><span className="presence-avatar blue">MK<i/></span><span className="presence-avatar orange">JT<i/></span><div><b>Your team is here</b><small>Presence updates as members join and leave.</small></div></div><div className="notification-head"><b>Notifications</b><span>2 unread</span></div><div className="collab-notification unread"><i className="activity-symbol"><CheckCheck size={14}/></i><div><b>Morgan moved “Invite flow” to In progress</b><small>Product launch · just now</small></div><i className="unread-dot"/></div><div className="collab-notification"><i className="activity-symbol comment"><MessageCircle size={14}/></i><div><b>Jamie commented on “Sprint goal”</b><small>Mobile launch · 4 minutes ago</small></div></div><div className="comment-sample"><span className="presence-avatar orange">JT</span><div><b>Jamie Taylor <small>on Finalize welcome screens</small></b><p>Updated the empty state copy. Can you take a quick look?</p><div className="comment-reply"><span>Write a reply…</span><ArrowRight size={13}/></div></div></div><div className="preview-caption">Live updates, comments, notifications and presence</div></div>
}

function ConflictPreview() {
  return <div className="showcase-preview conflict-preview" aria-label="Illustration of Nexora's task version conflict recovery"><div className="showcase-window-head"><span><ShieldCheck size={14}/> Edit task <small>· Project launch</small></span><span className="version-label">Version 12</span></div><div className="edit-sample"><small>TASK TITLE</small><b>Finalize onboarding flow</b><small>DESCRIPTION</small><p>Review the updated onboarding steps and confirm copy before release.</p><div className="edit-assignees"><span>Editing with</span><i className="presence-avatar">AL</i><i className="presence-avatar blue">MK</i><b>2 editors</b></div></div><div className="conflict-alert"><span className="conflict-icon"><Activity size={15}/></span><div><b>This task changed while you were editing</b><p>Your unsaved draft is still here. Copy it before loading the latest version.</p></div></div><div className="conflict-actions"><span className="copy-draft"><ClipboardList size={13}/> Copy unsaved draft</span><span className="load-latest">Load latest version <ArrowRight size={12}/></span></div><div className="preview-caption">Actual recovery actions shown for illustration · controls are not interactive here</div></div>
}

function WorkflowPreview() {
  return <div className="showcase-preview workflow-preview" aria-label="Illustrative flow from projects to tasks to sprints"><div className="showcase-window-head"><span><GitBranch size={14}/> Engineering workflow</span><span className="version-label">Workspace view</span></div><div className="workflow-chain"><article><span className="workflow-icon"><FolderKanban/></span><small>PROJECT</small><b>Mobile launch</b><span>Shared scope and work</span></article><i><ArrowRight/></i><article><span className="workflow-icon"><ClipboardList/></span><small>TASKS</small><b>Onboarding flow</b><span>Owners, labels and status</span></article><i><ArrowRight/></i><article><span className="workflow-icon"><Activity/></span><small>SPRINT</small><b>Sprint 08</b><span>Goal, dates and progress</span></article></div><div className="workflow-footer"><span><Users size={14}/> Shared with your team</span><span><Check size={14}/> Updates stay connected</span></div><div className="planned-callout compact"><Code2/><span><b>GitHub · Coming soon</b><small>Repository integration is planned.</small></span></div></div>
}

function LandingNav() {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setMenuOpen(false); menuButtonRef.current?.focus() }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])
  const closeMenu = () => setMenuOpen(false)
  return <header className="landing-nav"><div className="landing-nav-inner"><Brand/>
    <nav id="landing-navigation" className={menuOpen ? 'landing-links open' : 'landing-links'} aria-label="Main navigation">
      <a href="#features" onClick={closeMenu}>Features</a><a href="#solutions" onClick={closeMenu}>Solutions</a>
      <a href="#project-management" onClick={closeMenu}>Projects</a><a href="#sprint-planning" onClick={closeMenu}>Sprints</a>
    </nav>
    <div className="landing-nav-cta"><a className="login-link" href="/login">Sign in</a><a className="nav-cta" href="/signup">Get started <ArrowRight size={15}/></a></div>
    <button ref={menuButtonRef} type="button" className="mobile-menu" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} aria-controls="landing-navigation" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={20}/> : <Menu size={20}/>}</button>
  </div></header>
}

export default function LandingPage() {
  return <main className="landing-page">
    <LandingNav/>
    <section className="landing-hero"><div className="hero-inner"><div className="hero-copy">
      <h1>Plan. Build. Collaborate.<br/>All in One<br/><span>Workspace.</span></h1>
      <p>A real-time project and engineering workspace for teams to plan work, manage tasks, run sprints and ship faster together.</p>
      <div className="hero-actions"><a className="hero-primary" href="/signup">Get started for free <ArrowRight size={16}/></a><a className="hero-secondary" href="#product">View demo <ArrowDown size={15}/></a></div>
      <div className="hero-note"><span><Check size={13}/></span>One shared place to move work forward</div>
    </div><div className="hero-visual" id="product"><ProductPreview/></div></div></section>
    <section id="features" className="features-section"><div className="section-intro"><span className="section-kicker">MADE FOR YOUR TEAM’S WORKFLOW</span><h2>Everything your team needs to ship</h2><p>A unified workspace that brings planning, development and collaboration together.</p></div>
      <div id="solutions" className="feature-grid">{features.map(({ icon: Icon, title, text, status }) => <article className="feature-card" key={title}><div className="feature-icon"><Icon size={19}/></div><span className={status === 'Available' ? 'feature-status' : 'feature-status upcoming'}>{status}</span><h3>{title}</h3><p>{text}</p></article>)}</div>
    </section>
    <section id="project-management" className="showcase-section"><div className="showcase-layout"><div className="showcase-copy"><span className="section-kicker">PROJECT MANAGEMENT</span><h2>Everything your projects need, in one place.</h2><p>From the first task to the final release, keep your team’s work organized and moving forward.</p><ul className="showcase-list"><li><Columns3/> Switch between board and list views</li><li><CalendarDays/> Plan with calendar and timeline views</li><li><CheckCheck/> Organize tasks with labels and assignees</li></ul></div><ProjectBoardPreview/></div></section>
    <section id="sprint-planning" className="showcase-section showcase-alt"><div className="showcase-layout reverse"><div className="showcase-copy"><span className="section-kicker">SPRINT PLANNING</span><h2>Plan smarter. Ship together.</h2><p>Give every sprint a clear direction, track progress and keep your team aligned.</p><ul className="showcase-list"><li><Plus/> Create sprints with a goal and duration</li><li><Users/> Assign project tasks to a sprint</li><li><Activity/> Follow planned, active and completed work</li></ul></div><SprintPreview/></div></section>
    <section id="collaboration" className="showcase-section"><div className="showcase-layout"><div className="showcase-copy"><span className="section-kicker">REAL-TIME COLLABORATION</span><h2>Your team. Always in sync.</h2><p>Stay connected as your team works. See task updates, comments, notifications and team presence without constantly refreshing.</p><ul className="showcase-list"><li><Activity/> Live task, project and sprint changes</li><li><MessageCircle/> Comments and activity close to the work</li><li><Bell/> Notifications and online team presence</li></ul></div><CollaborationPreview/></div></section>
    <section id="conflict-safe" className="showcase-section showcase-alt"><div className="showcase-layout reverse"><div className="showcase-copy"><span className="section-kicker">CONFLICT-SAFE EDITING</span><h2>Your work stays yours. Even when everyone is editing.</h2><p>Optimistic concurrency control detects stale changes and protects teammates from accidentally overwriting each other’s work.</p><p className="showcase-note">When a task changes while you edit, Nexora keeps your unsaved draft available while you review the latest version.</p></div><ConflictPreview/></div></section>
    <section id="developer-workflow" className="showcase-section"><div className="showcase-layout"><div className="showcase-copy"><span className="section-kicker">DEVELOPER WORKFLOW</span><h2>Built around how software teams work.</h2><p>Connect planning, engineering work and team collaboration in one workspace.</p><ul className="showcase-list"><li><FolderKanban/> Give each project a clear home for work</li><li><ClipboardList/> Connect sprint goals to assigned tasks</li><li><GitBranch/> Keep development handoffs visible to the team</li></ul><div className="planned-callout"><Code2/><span><b>GitHub integration is planned</b><small>Repository and pull request connections are not available yet.</small></span></div></div><WorkflowPreview/></div></section>
    <section id="how-it-works" className="steps-section"><div className="section-intro"><span className="section-kicker">HOW NEXORA WORKS</span><h2>A clear path from idea to delivery</h2><p>Start with shared structure, then keep the work moving together.</p></div><div className="how-grid"><article><span>01</span><div className="feature-icon"><FolderKanban/></div><h3>Organize</h3><p>Create workspaces, projects and tasks.</p></article><article><span>02</span><div className="feature-icon"><Users/></div><h3>Collaborate</h3><p>Work together with real-time updates and team presence.</p></article><article><span>03</span><div className="feature-icon"><Check/></div><h3>Deliver</h3><p>Plan sprints, track progress and keep work moving.</p></article></div></section>
    <section className="final-cta"><span className="section-kicker">MAKE ROOM FOR BETTER WORK</span><h2>Ready to bring your team’s work together?</h2><p>Plan projects, collaborate in real time and keep your team moving forward with Nexora.</p><div className="hero-actions"><a className="hero-primary" href="/signup">Get started for free <ArrowRight size={16}/></a><a className="hero-secondary" href="#features">Explore features <ArrowDown size={15}/></a></div></section>
    <footer className="landing-footer"><div className="footer-main"><div className="footer-brand"><Brand/><p>A shared workspace for teams to plan, collaborate and ship.</p></div><div className="footer-column"><b>Product</b><a href="#features">Features</a><a href="#project-management">Project management</a><a href="#sprint-planning">Sprint planning</a><a href="#collaboration">Collaboration</a></div><div className="footer-column"><b>Resources</b><a href="#developer-workflow">Developer workflow</a><a href="#how-it-works">How it works</a></div><div className="footer-column"><b>Account</b><a href="/login">Sign in</a><a href="/signup">Get started</a></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} Nexora</span><span>Product previews use illustrative sample data.</span></div></footer>
  </main>
}
