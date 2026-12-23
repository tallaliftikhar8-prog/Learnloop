import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { WorkspaceLayout } from '../../components/Layouts';
import { Eyebrow, ErrorNote, Spinner, useToast } from '../../components/ui';
import { api } from '../../lib/api';
import { CATEGORIES, LEVELS, THEMES, pad, themeOf } from '../../lib/util';

const BLANK = { title: '', description: '', about: '', learn: [], category: 'Design', level: 'Beginner', theme: 0, published: false, lessonCount: 0, hasQuiz: false };
const TABS = [['details', 'Course details'], ['lessons', 'Lessons'], ['quiz', 'Quiz']];

export default function CourseEditor() {
  const { id, tab } = useParams();
  const isNew = id === 'new';
  const [course, setCourse] = useState(isNew ? BLANK : null);
  const [err, setErr] = useState('');

  const reload = useCallback(() => {
    if (isNew) return;
    api('/courses/' + id).then(setCourse).catch((e) => setErr(e.message));
  }, [id, isNew]);
  useEffect(() => { setCourse(isNew ? BLANK : null); reload(); }, [id, isNew, reload]);

  if (!tab) return <Navigate to={`/instructor/courses/${id}/details`} replace />;
  if (isNew && tab !== 'details') return <Navigate to="/instructor/courses/new/details" replace />;
  if (!TABS.some(([k]) => k === tab)) return <Navigate to={`/instructor/courses/${id}/details`} replace />;

  const crumb = tab === 'details' ? 'Course editor' : tab === 'lessons' ? 'Lesson manager' : 'Quiz builder';
  return (
    <WorkspaceLayout crumb={crumb}>
      {err ? <ErrorNote message={err} /> : !course ? <Spinner /> : (
        <>
          <Eyebrow>{tab === 'details' ? 'MY COURSES / ' : tab === 'lessons' ? '' : ''}{(course.title || 'NEW COURSE').toUpperCase()}{tab === 'lessons' ? ' / COURSE CONTENT' : tab === 'quiz' ? ' / ASSESSMENT' : ''}</Eyebrow>
          {tab === 'details' && <Details course={course} setCourse={setCourse} isNew={isNew} />}
          {tab === 'lessons' && <Lessons course={course} reload={reload} />}
          {tab === 'quiz' && <QuizBuilder course={course} reload={reload} />}
        </>
      )}
    </WorkspaceLayout>
  );
}

function Header({ title, sub, action, course, tab, isNew }) {
  return (
    <>
      <div className="page-head">
        <div><h1>{title}</h1><p className="sub">{sub}</p></div>
        {action}
      </div>
      <div className="chips">
        {TABS.map(([k, label], i) => (isNew && k !== 'details'
          ? <span key={k} className="chip disabled" title="Save the course first"><b>{pad(i + 1)}</b> {label}</span>
          : <Link key={k} className={'chip' + (tab === k ? ' on' : '')} to={`/instructor/courses/${course.id || 'new'}/${k}`}><b>{pad(i + 1)}</b> {label}</Link>))}
      </div>
    </>
  );
}

/* ====================== 01 Course details ====================== */
function Details({ course, setCourse, isNew }) {
  const nav = useNavigate();
  const toast = useToast();
  const [f, setF] = useState({ ...course, learnText: (course.learn || []).join('\n') });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  const infoOk = !!(f.title.trim() && f.description.trim() && f.about.trim());
  const canPublish = infoOk && course.lessonCount > 0;

  async function save(publish) {
    if (!f.title.trim()) return toast('Course title is required', 'error');
    setBusy(true);
    try {
      const body = {
        title: f.title, description: f.description, about: f.about, category: f.category, level: f.level, theme: f.theme,
        learn: f.learnText.split('\n').map((s) => s.replace(/^[•\-*\s]+/, '').trim()).filter(Boolean)
      };
      if (!isNew) body.published = publish === undefined ? f.published : publish;
      const saved = isNew
        ? await api('/courses', { method: 'POST', body })
        : await api('/courses/' + course.id, { method: 'PUT', body });
      if (isNew) {
        toast('Course saved as a draft. Now add lessons.');
        nav(`/instructor/courses/${saved.id}/lessons`, { replace: true });
      } else {
        setCourse((c) => ({ ...c, ...saved }));
        setF((s) => ({ ...s, published: saved.published }));
        toast(publish ? 'Course published' : 'Changes saved');
      }
    } catch (e) { toast(e.message, 'error'); }
    setBusy(false);
  }

  const t = themeOf(f);
  return (
    <>
      <Header course={course} tab="details" isNew={isNew} title="Course details"
        sub="Shape the learning journey. Your changes are saved as a draft."
        action={<button className="btn primary" disabled={busy} onClick={() => save()}>{isNew ? 'Save course' : 'Save changes'}</button>} />
      <div className="split">
        <div className="card panel">
          <h2>The essentials</h2>
          <label className="field">Course title<input value={f.title} onChange={set('title')} placeholder="e.g. Design fundamentals" /></label>
          <label className="field">Short description<input value={f.description} onChange={set('description')} placeholder="One sentence students see in the catalog" /></label>
          <label className="field">About this course<textarea rows="3" value={f.about} onChange={set('about')} placeholder="What is this course about?" /></label>
          <label className="field">What students will learn
            <textarea rows="4" value={f.learnText} onChange={set('learnText')} placeholder={'One outcome per line\nCreate clear visual hierarchies'} />
          </label>
          <div className="two">
            <label className="field">Category
              <select className="select" value={f.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
            </label>
            <label className="field">Level
              <select className="select" value={f.level} onChange={set('level')}>{LEVELS.map((c) => <option key={c}>{c}</option>)}</select>
            </label>
          </div>
          <div className="field">Course appearance
            <div className="swatches">
              {THEMES.map((x, i) => (
                <button type="button" key={i} aria-label={'Theme ' + (i + 1)} className={'swatch' + (f.theme === i ? ' on' : '')}
                  style={{ background: x.bg }} onClick={() => setF((s) => ({ ...s, theme: i }))}>{x.glyph}</button>
              ))}
            </div>
            <div className="appearance" style={{ background: t.bg }}>
              <small>LEARNLOOP / {f.category.toUpperCase()}</small>
              <strong>{t.glyph}&nbsp; {f.title || 'Your course title'}</strong>
            </div>
          </div>
        </div>
        <div className="stack-lg">
          <div className="card panel">
            <h2>Publishing</h2>
            <div className="row-gap">
              <b>Published</b>
              <button type="button" className={'toggle' + (f.published ? ' on' : '')} disabled={isNew || (!canPublish && !f.published)}
                aria-pressed={f.published} onClick={() => setF((s) => ({ ...s, published: !s.published }))}>
                <i /> {f.published ? 'On' : 'Off'}
              </button>
            </div>
            <p className="muted small">{f.published ? 'Visible to students in the course catalog.' : 'Hidden from students until you publish.'}</p>
            <div className="eyebrow muted-eyebrow">BEFORE YOU PUBLISH</div>
            <ul className="checks">
              <li className={infoOk ? 'ok' : ''}>{infoOk ? '✓' : '○'} Course information {infoOk ? 'complete' : 'incomplete'}</li>
              <li className={course.lessonCount ? 'ok' : ''}>{course.lessonCount ? '✓' : '○'} {course.lessonCount} lesson{course.lessonCount === 1 ? '' : 's'} added</li>
              <li className={course.hasQuiz ? 'ok' : ''}>{course.hasQuiz ? '✓' : '○'} Knowledge check {course.hasQuiz ? 'ready' : 'not added yet'}</li>
            </ul>
            <button className="btn primary" disabled={busy || isNew || !canPublish} onClick={() => save(true)}>Save &amp; publish</button>
            {isNew && <p className="muted small mt">Save the course first, then add lessons to publish it.</p>}
          </div>
          <div className="card note-card"><b>Your course, your classroom</b><p>Only you can edit this course. Students can view it once it is published.</p></div>
          <Link to="/instructor/courses" className="btn fit">Cancel</Link>
        </div>
      </div>
    </>
  );
}

/* ====================== 02 Lessons ====================== */
const NEW_LESSON = { title: '', minutes: 5, content: '' };

function Lessons({ course, reload }) {
  const toast = useToast();
  const [list, setList] = useState(null);
  const [form, setForm] = useState(null);       // lesson being edited (or new)
  const [editorKey, setEditorKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const drag = useRef(null);

  const load = useCallback(async (select) => {
    const l = await api(`/courses/${course.id}/lessons`);
    setList(l);
    if (select === 'keep') return;
    const target = select ? l.find((x) => x.id === select) : l[0];
    setForm(target ? { ...target } : null);
    setEditorKey((k) => k + 1);
  }, [course.id]);
  useEffect(() => { load().catch((e) => toast(e.message, 'error')); }, [load]); // eslint-disable-line

  const pick = (l) => { setForm({ ...l }); setEditorKey((k) => k + 1); };
  const addNew = () => { setForm({ ...NEW_LESSON }); setEditorKey((k) => k + 1); };

  async function save() {
    if (!form.title.trim()) return toast('Lesson title is required', 'error');
    setBusy(true);
    try {
      const body = { title: form.title, minutes: form.minutes, content: form.content };
      const saved = form.id
        ? await api('/lessons/' + form.id, { method: 'PUT', body })
        : await api(`/courses/${course.id}/lessons`, { method: 'POST', body });
      toast('Lesson saved');
      await load(saved.id);
      reload();
    } catch (e) { toast(e.message, 'error'); }
    setBusy(false);
  }

  async function remove(l) {
    if (!window.confirm(`Delete lesson "${l.title}"?`)) return;
    try {
      await api('/lessons/' + l.id, { method: 'DELETE' });
      toast('Lesson deleted');
      await load(form && form.id !== l.id ? form.id : undefined);
      reload();
    } catch (e) { toast(e.message, 'error'); }
  }

  async function drop(to) {
    const from = drag.current;
    drag.current = null;
    if (from === null || from === to) return;
    const next = [...list];
    next.splice(to, 0, next.splice(from, 1)[0]);
    setList(next);
    try { await api(`/courses/${course.id}/lessons-order`, { method: 'PUT', body: { ids: next.map((l) => l.id) } }); }
    catch (e) { toast(e.message, 'error'); load('keep'); }
  }

  const idx = form && form.id && list ? list.findIndex((l) => l.id === form.id) : -1;
  return (
    <>
      <Header course={course} tab="lessons" title="Make every lesson count" sub="Organize your course into small, meaningful learning moments."
        action={<Link to={`/learn/${course.id}`} className="btn primary">Preview course</Link>} />
      {!list ? <Spinner /> : (
        <div className="split even">
          <div className="card panel">
            <div className="row-between"><h2>Lessons · {list.length}</h2><button className="btn soft" onClick={addNew}>+ Add lesson</button></div>
            <p className="muted small">Drag the handle to reorder lessons.</p>
            <div className="lesson-list">
              {list.length === 0 && <div className="center-note">No lessons yet. Add your first one.</div>}
              {list.map((l, i) => (
                <div key={l.id} className={'lesson-row' + (form && form.id === l.id ? ' sel' : '')} draggable
                  onDragStart={() => { drag.current = i; }} onDragOver={(e) => e.preventDefault()} onDrop={() => drop(i)}>
                  <span className="grip" title="Drag to reorder">⠿</span>
                  <span className="num">{pad(i + 1)}</span>
                  <div className="grow"><b>{l.title}</b><small>{l.minutes} min · Text lesson</small></div>
                  <button className="link-btn small" onClick={() => pick(l)}>Edit</button>
                  <button className="link-btn small danger" onClick={() => remove(l)}>Delete</button>
                </div>
              ))}
            </div>
          </div>
          <div className="card panel">
            {!form ? <div className="center-note">Select a lesson to edit, or add a new one.</div> : (
              <>
                <h2>{form.id ? 'Edit lesson' : 'New lesson'} <small className="muted">{form.id ? `Lesson ${pad(idx + 1)}` : `Lesson ${pad(list.length + 1)}`}</small></h2>
                <label className="field">Lesson title<input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Designing with space" /></label>
                <label className="field">Estimated reading time (minutes)
                  <input type="number" min="1" max="600" value={form.minutes} onChange={(e) => setForm({ ...form, minutes: e.target.value })} />
                </label>
                <div className="field">Lesson content
                  <RichEditor key={editorKey} initial={form.content} onChange={(html) => setForm((s) => ({ ...s, content: html }))} />
                </div>
                <p className="muted small">Changes are visible to enrolled students after saving.</p>
                <div className="row-gap">
                  <button className="btn primary" disabled={busy} onClick={save}>Save lesson</button>
                  <button className="btn" onClick={() => (list.length ? pick(list.find((x) => x.id === form.id) || list[0]) : setForm(null))}>Cancel</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function RichEditor({ initial, onChange }) {
  const ref = useRef(null);
  useEffect(() => { if (ref.current) ref.current.innerHTML = initial || ''; }, []); // eslint-disable-line
  const cmd = (c, v) => { ref.current.focus(); document.execCommand(c, false, v); onChange(ref.current.innerHTML); };
  const link = () => {
    const url = window.prompt('Link address (https://…)');
    if (url && /^(https?:\/\/|mailto:)/i.test(url)) cmd('createLink', url);
  };
  const btn = (label, fn, title) => (
    <button type="button" title={title || label} onMouseDown={(e) => e.preventDefault()} onClick={fn}>{label}</button>
  );
  return (
    <div className="editor">
      <div className="toolbar">
        {btn(<b>B</b>, () => cmd('bold'), 'Bold')}
        {btn(<i>I</i>, () => cmd('italic'), 'Italic')}
        {btn('H1', () => cmd('formatBlock', 'H1'))}
        {btn('H2', () => cmd('formatBlock', 'H2'))}
        {btn('• List', () => cmd('insertUnorderedList'))}
        {btn('Link', link)}
      </div>
      <div ref={ref} className="editor-body prose" contentEditable suppressContentEditableWarning
        onInput={() => onChange(ref.current.innerHTML)} />
    </div>
  );
}

/* ====================== 03 Quiz ====================== */
const blankQ = () => ({ text: '', options: ['', '', '', ''], correctIndex: 0 });
const LETTERS = 'ABCDEF';

function QuizBuilder({ course, reload }) {
  const toast = useToast();
  const [q, setQ] = useState(null);
  const [open, setOpen] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api(`/courses/${course.id}/quiz`).then((z) => setQ(z
      ? { title: z.title, timeLimit: z.timeLimit, passingScore: z.passingScore, attemptsAllowed: z.attemptsAllowed, questions: z.questions.map((x) => ({ text: x.text, options: [...x.options], correctIndex: x.correctIndex })) }
      : { title: `${course.title} check`, timeLimit: 15, passingScore: 50, attemptsAllowed: 0, questions: [blankQ()] }))
      .catch((e) => toast(e.message, 'error'));
  }, [course.id]); // eslint-disable-line

  if (!q) return <Spinner />;
  const setQs = (fn) => setQ((s) => ({ ...s, questions: fn(s.questions) }));
  const upd = (i, patch) => setQs((l) => l.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const n = q.questions.length;
  const pts = n ? Math.round(100 / n) : 0;

  async function save() {
    setBusy(true);
    try { await api(`/courses/${course.id}/quiz`, { method: 'PUT', body: q }); toast('Quiz saved'); reload(); }
    catch (e) { toast(e.message, 'error'); }
    setBusy(false);
  }

  const complete = n > 0 && q.questions.every((x) => x.text.trim() && x.options.every((o) => o.trim()));
  return (
    <>
      <Header course={course} tab="quiz" title="Build a thoughtful knowledge check" sub="Help students turn what they've learned into lasting understanding."
        action={<button className="btn primary" disabled={busy} onClick={save}>Save quiz</button>} />
      <div className="split">
        <div className="stack-lg">
          {q.questions.map((x, i) => (open === i ? (
            <div className="card panel" key={i}>
              <div className="q-head">
                <h3><span className="grip">⠿</span> Question {pad(i + 1)}</h3>
                <span className="muted small">Multiple choice</span>
                <button className="btn danger-btn" disabled={n === 1} onClick={() => { setQs((l) => l.filter((_, j) => j !== i)); setOpen(0); }}>Delete</button>
              </div>
              <label className="field">Question<input value={x.text} onChange={(e) => upd(i, { text: e.target.value })} placeholder="Type your question" /></label>
              <div className="eyebrow muted-eyebrow">OPTIONS · SELECT THE CORRECT ANSWER</div>
              {x.options.map((o, k) => (
                <label key={k} className={'opt' + (x.correctIndex === k ? ' correct' : '')}>
                  <input type="radio" name={'q' + i} checked={x.correctIndex === k} onChange={() => upd(i, { correctIndex: k })} />
                  <b>{LETTERS[k]}</b>
                  <input className="opt-input" value={o} placeholder={'Option ' + LETTERS[k]}
                    onChange={(e) => upd(i, { options: x.options.map((v, j) => (j === k ? e.target.value : v)) })} />
                  {x.correctIndex === k && <span className="ok-tag">✓ Correct answer</span>}
                </label>
              ))}
            </div>
          ) : (
            <button type="button" className="card panel q-collapsed" key={i} onClick={() => setOpen(i)}>
              <h3><span className="grip">⠿</span> Question {pad(i + 1)}</h3>
              <div>{x.text || <span className="muted">Untitled question</span>}</div>
              <small className="green-text">{x.options.length} options · Correct: {x.options[x.correctIndex] || '—'}</small>
            </button>
          )))}
          <button className="btn fit" onClick={() => { setQs((l) => [...l, blankQ()]); setOpen(n); }}>+ Add question</button>
        </div>
        <div className="card panel">
          <h2>Quiz settings</h2>
          <label className="field">Quiz title<input value={q.title} onChange={(e) => setQ({ ...q, title: e.target.value })} /></label>
          <label className="field">Time limit (minutes)<input type="number" min="1" value={q.timeLimit} onChange={(e) => setQ({ ...q, timeLimit: e.target.value })} /></label>
          <label className="field">Passing score (%)<input type="number" min="0" max="100" value={q.passingScore} onChange={(e) => setQ({ ...q, passingScore: e.target.value })} /></label>
          <label className="field">Attempts allowed
            <input type="number" min="0" value={q.attemptsAllowed || ''} placeholder="Unlimited" onChange={(e) => setQ({ ...q, attemptsAllowed: e.target.value })} />
          </label>
          <div className="card note-card"><b>{n} question{n === 1 ? '' : 's'} · 100 points</b>
            <p>Each question is worth {pts} points. Correct answers are shown only after submission.</p></div>
          <ul className="checks">
            <li className={complete ? 'ok' : ''}>{complete ? '✓' : '○'} Answer key {complete ? 'complete' : 'incomplete'}</li>
            <li className="ok">✓ Auto-scoring enabled</li>
          </ul>
        </div>
      </div>
    </>
  );
}
