import { createContext, useCallback, useContext, useState } from 'react';
import { themeOf, pad } from '../lib/util';

/* ---------- toasts ---------- */
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((message, type = 'ok') => {
    const id = Math.random().toString(36).slice(2);
    setItems((l) => [...l, { id, message, type }]);
    setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), 3800);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((t) => <div key={t.id} className={'toast ' + t.type}>{t.message}</div>)}
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------- small pieces ---------- */
export const Eyebrow = ({ children }) => <div className="eyebrow">{children}</div>;
export const Spinner = ({ label = 'Loading…' }) => <div className="center-note">{label}</div>;
export const ErrorNote = ({ message }) => <div className="card center-note error">{message}</div>;

export function Progress({ value }) {
  return <div className="bar" role="progressbar" aria-valuenow={value} aria-valuemin="0" aria-valuemax="100"><i style={{ width: value + '%' }} /></div>;
}

export function Stat({ label, value, note, noteClass }) {
  return (
    <div className="card stat">
      <div className="muted">{label}</div>
      <div className="stat-row"><b>{value}</b>{note && <span className={noteClass || 'muted small'}>{note}</span>}</div>
    </div>
  );
}

export function PageHead({ eyebrow, title, sub, action }) {
  return (
    <>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <div className="page-head">
        <div><h1>{title}</h1>{sub && <p className="sub">{sub}</p>}</div>
        {action}
      </div>
    </>
  );
}

export function CourseCard({ course, index, badge, meta, children }) {
  const t = themeOf(course);
  return (
    <article className="card course">
      <div className="course-art" style={{ background: t.bg }}>
        <small>LEARNLOOP / {pad(index + 1)}</small>
        <strong>{t.glyph}</strong>
      </div>
      <div className="course-body">
        {badge}
        <h3>{course.title}</h3>
        <p className="muted">{course.description}</p>
        <p className="muted small">{meta}</p>
        {children}
      </div>
    </article>
  );
}

export const Badge = ({ published }) => (
  <span className={'badge ' + (published ? 'green' : 'amber')}>{published ? 'Published' : 'Draft'}</span>
);
