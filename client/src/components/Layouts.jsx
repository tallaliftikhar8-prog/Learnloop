import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { pad } from '../lib/util';

export function Logo({ light }) {
  return (
    <Link to="/" className={'logo' + (light ? ' light' : '')}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 12a9 9 0 1 1-3-6.7" /><path d="M21 3v6h-6" />
      </svg>
      <span>learnloop</span>
    </Link>
  );
}

export function AuthLayout({ eyebrow, title, sub, children, className = '' }) {
  return (
    <div className={'auth ' + className}>
      <aside className="auth-side">
        <Logo light />
        <div className="auth-copy">
          <div className="eyebrow light">{eyebrow}</div>
          <h2>{title}</h2>
          <p>{sub}</p>
          <div className="goal">
            <div className="eyebrow light">A LITTLE BETTER, EVERY DAY</div>
            <h4>3 lessons. New possibilities.</h4>
            <p>Your weekly learning goal</p>
            <div className="bar light"><i style={{ width: '75%' }} /></div>
            <p className="goal-foot">Keep showing up. It adds up.</p>
          </div>
        </div>
        <div className="auth-foot">TEACH WITH PURPOSE. LEARN IN A LOOP.</div>
      </aside>
      <main className="auth-main"><div className="auth-form">{children}</div></main>
    </div>
  );
}

const NAV = {
  instructor: [
    { to: '/instructor/courses', label: 'My courses', match: ['/instructor/courses'] },
    { to: '/instructor/report', label: 'Progress report', match: ['/instructor/report'] }
  ],
  student: [
    { to: '/student/dashboard', label: 'My dashboard', match: ['/student/dashboard'] },
    { to: '/student/catalog', label: 'Course catalog', match: ['/student/catalog'] },
    { to: '/student/learning', label: 'My learning', match: ['/student/learning', '/learn'] }
  ]
};
const TAGS = {
  instructor: ['Instructor workspace', 'Your space to teach', 'Make an impact.', 'Every lesson is a new possibility.'],
  student: ['Student workspace', 'Your space to grow', 'Keep your momentum.', "One lesson at a time. You've got this."]
};

export function WorkspaceLayout({ crumb, children }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const nav = useNavigate();
  const role = user.role;
  const [wsName, wsSub, tipTitle, tipText] = TAGS[role];

  return (
    <div className="ws">
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <aside className={'sidebar' + (open ? ' open' : '')}>
        <Logo />
        <div className="ws-card"><b>{wsName}</b><span>{wsSub}</span></div>
        <div className="side-label">WORKSPACE</div>
        <nav>
          {NAV[role].map((n, i) => (
            <NavLink key={n.to} to={n.to} onClick={() => setOpen(false)}
              className={n.match.some((m) => loc.pathname.startsWith(m)) ? 'active' : ''}>
              <span>{pad(i + 1)}</span> {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="side-bottom">
          <div className="tip"><b>{tipTitle}</b><span>{tipText}</span></div>
          <button className="link-btn" onClick={() => { logout(); nav('/auth/login'); }}>Log out</button>
        </div>
      </aside>
      <div className="ws-main">
        <header className="topbar">
          <button className="burger" aria-label="Open menu" onClick={() => setOpen(true)}>☰</button>
          <div className="crumb">{wsName} <i>/</i> <span>{crumb}</span></div>
          <div className="who"><b>{user.name}</b><span className="pill">{role === 'instructor' ? 'Instructor' : 'Student'}</span></div>
        </header>
        <div className="content">{children}</div>
      </div>
    </div>
  );
}
