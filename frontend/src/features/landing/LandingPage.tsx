import { useEffect, useRef, useState } from 'react'
import { Activity, ArrowDown, ArrowRight, Bell, Check, CheckCheck, ChevronRight, Circle, ClipboardList, FolderKanban, LayoutGrid, ListTodo, Menu, MessageCircle, Moon, MoreHorizontal, Plus, Search, ShieldCheck, Sparkles, Sun, Users, X } from 'lucide-react'
import { useTheme } from '../../hooks/useTheme'

const features = [
  { icon: ListTodo, title: 'Task management', text: 'Organize work, set priorities and move tasks through clear stages.' },
  { icon: FolderKanban, title: 'Project organization', text: 'Keep projects, tasks and team workflows together in one place.' },
  { icon: Users, title: 'Team collaboration', text: 'Work across shared spaces with roles, invitations and comments.' },
  { icon: Activity, title: 'Activity history', text: 'See what changed and follow the progress of every task.' },
  { icon: Bell, title: 'Useful notifications', text: 'Stay up to date with relevant task and collaboration updates.' },
  { icon: LayoutGrid, title: 'Project overview', text: 'Get a clear picture of current work and project progress.' },
]

function Brand() { return <a className="landing-brand" href="/" aria-label="Nexora home"><span className="brand-mark">N</span><span>Nexora</span></a> }

function ProductPreview() {
  const tasks = [
    { title: 'Map out onboarding journey', tag: 'Product', color: 'violet', initials: 'AL', due: 'Today' },
    { title: 'Review Q3 launch checklist', tag: 'Planning', color: 'blue', initials: 'MK', due: 'Tomorrow' },
    { title: 'Share the latest wireframes', tag: 'Design', color: 'pink', initials: 'JT', due: 'Fri' },
  ]
  return <div className="product-frame" aria-hidden="true">
    <div className="product-windowbar"><span /><span /><span /><div className="window-address"><ShieldCheck size={11} /> Illustrative workspace preview</div><MoreHorizontal size={16} /></div>
    <div className="product-app">
      <aside className="preview-sidebar"><div className="preview-workspace"><span className="preview-logo">N</span><span>Northstar Studio</span><ChevronRight size={12} /></div><div className="preview-sideitem active"><LayoutGrid size={13} /> Overview</div><div className="preview-sideitem"><CheckCheck size={13} /> My tasks</div><div className="preview-label">WORKSPACE</div><div className="preview-sideitem"><Users size={13} /> Team</div><div className="preview-label">PROJECTS <Plus size={11}/></div><div className="preview-sideitem selected"><span className="project-dot" /> Product launch</div><div className="preview-sideitem"><span className="project-dot blue-dot" /> Website refresh</div><div className="preview-profile"><span className="person-avatar">AM</span><span><b>Alex Morgan</b><small>Product lead</small></span><MoreHorizontal size={13} /></div></aside>
      <div className="preview-main"><header className="preview-topbar"><div className="crumb">Product launch <ChevronRight size={11} /> Overview</div><div className="preview-top-actions"><Search size={13}/><div className="preview-avatars"><i>AM</i><i>JT</i><i>+3</i></div><span className="preview-bell"><Bell size={13}/><b /></span></div></header>
        <div className="preview-content"><div className="preview-heading"><div><p>WORKSPACE OVERVIEW</p><h3>Project overview <span>✦</span></h3><small>Your projects, tasks, and team updates in one place.</small></div><span className="preview-demo-button"><Plus size={13}/> New task</span></div>
          <div className="preview-stats"><div><span>Tasks</span><b>—</b><small>In your workspace</small></div><div><span>In progress</span><b>—</b><small>Track work by status</small></div><div><span>Completed</span><b>—</b><small>Follow team progress</small></div></div>
          <div className="preview-lower"><section className="preview-task-panel"><div className="preview-panel-title"><div><b>Recent tasks</b><small>Your team’s latest work</small></div><span className="preview-demo-button">View all <ArrowRight size={11}/></span></div><div className="preview-task-tabs"><span>All tasks</span><span>Assigned to me</span><span>Recently updated</span></div>{tasks.map((t) => <div className="preview-task-row" key={t.title}><Circle size={13}/><span>{t.title}<small><i className={`mini-tag ${t.color}`}>{t.tag}</i></small></span><time>{t.due}</time><b className="task-avatar">{t.initials}</b></div>)}</section>
          <section className="preview-activity"><div className="preview-panel-title"><div><b>Example activity</b><small>Task history and comments</small></div><MoreHorizontal size={15}/></div><div className="activity-item"><i className="activity-avatar violet-a">JT</i><span><b>Jamie</b> completed <strong>Update hero illustrations</strong><small>Example task update</small></span></div><div className="activity-item"><i className="activity-avatar green-a">MK</i><span><b>Morgan</b> commented on <strong>Launch checklist</strong><small>Example comment</small></span></div><div className="activity-item"><i className="activity-avatar blue-a">AL</i><span><b>Alex</b> moved <strong>API review</strong> to In progress<small>Example status change</small></span></div></section></div>
        </div>
      </div>
    </div>
  </div>
}

export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const { theme, toggleTheme } = useTheme()
  const closeMenu = () => setMenuOpen(false)
  useEffect(() => {
    if (!menuOpen) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setMenuOpen(false)
      menuButtonRef.current?.focus()
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [menuOpen])
  return <main className="landing-page" data-theme={theme}>
    <header className="landing-nav"><div className="landing-nav-inner"><Brand/><nav id="landing-navigation" className={menuOpen ? 'landing-links open' : 'landing-links'} aria-label="Main navigation"><a href="#features" onClick={closeMenu}>Features</a><a href="#product" onClick={closeMenu}>Product</a><a href="#how-it-works" onClick={closeMenu}>How it works</a></nav><div className="landing-nav-cta"><button type="button" className="theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'night'} mode`} title={`Switch to ${theme === 'dark' ? 'light' : 'night'} mode`}>{theme === 'dark' ? <Sun size={16}/> : <Moon size={16}/>}</button><a className="login-link" href="/login">Log in</a><a className="nav-cta" href="/signup">Get started <ArrowRight size={15}/></a></div><button ref={menuButtonRef} type="button" className="mobile-menu" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} aria-controls="landing-navigation" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={20}/> : <Menu size={20}/>}</button></div></header>
    <section className="landing-hero"><div className="hero-orb orb-one"/><div className="hero-orb orb-two"/><div className="hero-inner"><div className="hero-copy"><div className="eyebrow"><Sparkles size={13}/> A calmer way to move work forward</div><h1>Your team’s workflow.<br/><span>One powerful workspace.</span></h1><p>Nexora helps teams plan projects, manage tasks, collaborate seamlessly and track progress — all from one organized workspace.</p><div className="hero-actions"><a className="hero-primary" href="/signup">Get started <ArrowRight size={16}/></a><a className="hero-secondary" href="#product">Explore Nexora <ArrowDown size={15}/></a></div><div className="hero-note"><span><Check size={12}/></span>Organize your work. Keep your team in sync.</div></div><div className="hero-visual"><ProductPreview/><div className="floating-note note-notification"><span className="note-icon"><Bell size={15}/></span><span><b>Task update</b><small>A task moved to Done</small></span><Check size={14}/></div><div className="floating-note note-collab"><div className="floating-people"><i>JT</i><i>MK</i><i>AL</i></div><span><b>Team in sync</b><small>Shared workspace</small></span></div></div></div><div className="hero-bottom"><span>Everything your team needs to make progress</span><i/><span>Projects</span><i/><span>Tasks</span><i/><span>People</span><i/><span>Progress</span></div></section>
    <section id="product" className="product-section"><div className="section-intro"><span className="section-kicker">A WORKSPACE THAT WORKS</span><h2>From scattered to <span>in sync.</span></h2><p>See the whole picture, then focus on what needs your attention. Nexora brings your everyday project work into one clear view.</p></div><div className="product-showcase"><ProductPreview/><div className="showcase-caption"><span className="caption-icon"><LayoutGrid size={16}/></span><span><b>Your work, all in one view</b><small>Projects, tasks and team updates stay connected.</small></span><a href="/signup" aria-label="Get started"><ArrowRight size={17}/></a></div></div><div className="showcase-points"><div><span>01</span><b>See what matters</b><p>Get a useful overview of current work and progress.</p></div><div><span>02</span><b>Move work forward</b><p>Switch between board, list and calendar views.</p></div><div><span>03</span><b>Stay connected</b><p>Keep team conversations and updates close to the work.</p></div></div></section>
    <section id="features" className="features-section"><div className="section-intro"><span className="section-kicker">BUILT FOR THE WAY TEAMS WORK</span><h2>Less busywork.<br/><span>More meaningful progress.</span></h2><p>Simple, connected tools help your team stay organized from kickoff to done.</p></div><div className="feature-grid">{features.map(({icon: Icon, title, text}, i) => <article className="feature-card" key={title}><div className={`feature-icon feature-icon-${i}`}><Icon size={18}/></div><h3>{title}</h3><p>{text}</p><a href="/signup" aria-label={`Explore ${title}`}><ArrowRight size={15}/></a></article>)}</div></section>
    <section id="how-it-works" className="steps-section"><div className="steps-heading"><span className="section-kicker">A CLEARER PATH FROM IDEA TO DONE</span><h2>Easy to get started.<br/><span>Natural to keep going.</span></h2><p>Give your team a shared place to plan, coordinate and follow through.</p></div><div className="steps-grid">{[{icon:Users,title:'Create your workspace',text:'Bring your team into a shared home for work.'},{icon:FolderKanban,title:'Organize your projects',text:'Give each initiative a clear place and structure.'},{icon:ClipboardList,title:'Manage and assign tasks',text:'Turn plans into actionable work with owners and priorities.'},{icon:MessageCircle,title:'Collaborate and track progress',text:'Share context, follow updates and keep momentum.'}].map(({icon:Icon,title,text}, i) => <article className="step-card" key={title}><div className="step-top"><span className="step-number">0{i+1}</span><span className="step-icon"><Icon size={19}/></span></div><h3>{title}</h3><p>{text}</p>{i<3 && <div className="step-connector"><ArrowRight size={14}/></div>}</article>)}</div></section>
    <section className="cta-section"><div className="cta-glow"/><div className="cta-content"><span className="section-kicker">YOUR TEAM’S NEXT CHAPTER STARTS HERE</span><h2>Bring your team’s<br/>work together.</h2><p>Plan better, collaborate faster and keep every project moving.</p><a className="hero-primary" href="/signup">Get started <ArrowRight size={16}/></a></div><div className="cta-art" aria-hidden="true"><div className="art-ring ring-a"/><div className="art-ring ring-b"/><div className="art-card"><span className="brand-mark">N</span><span className="art-check"><Check size={18}/></span><i/><i/><i/></div><div className="art-spark spark-a">✦</div><div className="art-spark spark-b">✧</div></div></section>
    <footer className="landing-footer"><div className="footer-main"><div className="footer-brand"><Brand/><p>A shared workspace for teams to plan, collaborate and make progress.</p></div><div className="footer-column"><b>Explore</b><a href="#features">Features</a><a href="#product">Product</a><a href="#how-it-works">How it works</a></div><div className="footer-column"><b>Account</b><a href="/login">Log in</a><a href="/signup">Get started</a></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} Nexora</span><span>Made for teams that move work forward.</span></div></footer>
  </main>
}
