import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { WorkspaceLayout } from '../../components/Layouts';
import { ErrorNote, Eyebrow, Progress, Spinner, useToast } from '../../components/ui';
import { api } from '../../lib/api';
import { pad } from '../../lib/util';

export default function LessonViewer() {
  const { courseId } = useParams();
  const [sp, setSp] = useSearchParams();
  const toast = useToast();
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { api(`/courses/${courseId}/learn`).then(setD).catch((e) => setErr(e.message)); }, [courseId]);

  if (err) return <WorkspaceLayout crumb="Learning workspace"><ErrorNote message={err} /></WorkspaceLayout>;
  if (!d) return <WorkspaceLayout crumb="Learning workspace"><Spinner /></WorkspaceLayout>;

  const { course, lessons, completed, hasQuiz, preview } = d;
  if (lessons.length === 0)
    return <WorkspaceLayout crumb="Learning workspace"><div className="card center-note">This course has no lessons yet.</div></WorkspaceLayout>;

  const wanted = lessons.findIndex((l) => l.id === sp.get('lesson'));
  const firstOpen = lessons.findIndex((l) => !completed.includes(l.id));
  const idx = wanted >= 0 ? wanted : firstOpen >= 0 ? firstOpen : 0;
  const lesson = lessons[idx];
  const done = completed.includes(lesson.id);
  const percent = Math.round((completed.length * 100) / lessons.length);
  const go = (i) => setSp({ lesson: lessons[i].id });

  async function complete() {
    setBusy(true);
    try {
      const r = await api(`/lessons/${lesson.id}/complete`, { method: 'POST' });
      setD((s) => ({ ...s, completed: r.completed }));
      toast('Lesson completed');
    } catch (e) { toast(e.message, 'error'); }
    setBusy(false);
  }

  return (
    <WorkspaceLayout crumb="Learning workspace">
      <Eyebrow>{preview ? 'PREVIEW' : 'MY LEARNING'} / {course.title.toUpperCase()}</Eyebrow>
      <div className="page-head"><div>
        <h1>{lesson.title}</h1>
        <p className="sub">Lesson {idx + 1} of {lessons.length} · {lesson.minutes} min read · {course.instructorName}</p>
      </div>{preview && <Link to={`/instructor/courses/${course.id}/lessons`} className="btn">← Back to editor</Link>}</div>
      <div className="viewer">
        <div className="card panel side-list">
          <h3>{course.title}</h3>
          {!preview && <><p className="muted small">{completed.length} of {lessons.length} lessons completed</p><Progress value={percent} /></>}
          <ul className="lesson-nav">
            {lessons.map((l, i) => {
              const ok = completed.includes(l.id);
              return (
                <li key={l.id}>
                  <button className={(i === idx ? 'cur ' : '') + (ok ? 'ok' : '')} onClick={() => go(i)}>
                    <i>{ok ? '✓' : i === idx ? '◉' : '○'}</i> {pad(i + 1)} {l.title}
                  </button>
                </li>
              );
            })}
          </ul>
          {hasQuiz && !preview && <Link className="btn block" to={`/learn/${course.id}/quiz`}>Take knowledge check →</Link>}
        </div>
        <div className="card panel">
          <Eyebrow>{pad(idx + 1)} / {lesson.title.toUpperCase()}</Eyebrow>
          <div className="prose" dangerouslySetInnerHTML={{ __html: lesson.content || '<p>This lesson has no content yet.</p>' }} />
          <div className="row-gap wrap lesson-actions">
            <button className="btn" disabled={idx === 0} onClick={() => go(idx - 1)}>← Previous lesson</button>
            {!preview && (done
              ? (idx < lessons.length - 1
                ? <button className="btn primary" onClick={() => go(idx + 1)}>Next lesson →</button>
                : <span className="badge green">Completed ✓</span>)
              : <button className="btn primary" disabled={busy} onClick={complete}>Mark as completed ✓</button>)}
            {preview && idx < lessons.length - 1 && <button className="btn primary" onClick={() => go(idx + 1)}>Next lesson →</button>}
            {hasQuiz && !preview && <Link className="btn soft" to={`/learn/${course.id}/quiz`}>Take quiz →</Link>}
          </div>
        </div>
      </div>
    </WorkspaceLayout>
  );
}
