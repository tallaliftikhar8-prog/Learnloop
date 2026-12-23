import { useEffect, useState } from 'react';
import { WorkspaceLayout } from '../../components/Layouts';
import { ErrorNote, PageHead, Progress, Spinner, Stat } from '../../components/ui';
import { api } from '../../lib/api';
import { rel } from '../../lib/util';

export default function ProgressReport() {
  const [course, setCourse] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    api(`/instructor/report?course=${course}&status=${status}&page=${page}`)
      .then((r) => { setD(r); setErr(''); }).catch((e) => setErr(e.message));
  }, [course, status, page]);

  let body;
  if (err) body = <ErrorNote message={err} />;
  else if (!d) body = <Spinner />;
  else if (!d.course) body = <div className="card center-note">Create and publish a course to see student progress here.</div>;
  else {
    const from = d.total ? (d.page - 1) * d.perPage + 1 : 0;
    const to = Math.min(d.total, d.page * d.perPage);
    body = (
      <>
        <div className="filters">
          <select className="select strong" value={d.course.id} onChange={(e) => { setCourse(e.target.value); setPage(1); }} aria-label="Course">
            {d.courses.map((c) => <option key={c.id} value={c.id}>Course: {c.title}</option>)}
          </select>
          <select className="select" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Students">
            <option value="">All students</option>
            <option value="completed">Completed</option>
            <option value="progress">In progress</option>
            <option value="notstarted">Not started</option>
          </select>
          <span className="muted small">Updated just now</span>
        </div>
        <div className="grid3">
          <Stat label="Enrolled students" value={d.stats.enrolled} note={`In ${d.course.title}`} />
          <Stat label="Average completion" value={d.stats.avgCompletion + '%'} />
          <Stat label="Average quiz score" value={d.stats.avgQuiz === null ? '—' : d.stats.avgQuiz + '%'} note={`${d.stats.attempted} students have attempted`} />
        </div>
        <div className="card panel">
          <div className="row-between"><h2>Student progress</h2><span className="muted small">Showing {from}–{to} of {d.total}</span></div>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>STUDENT</th><th>COURSE COMPLETION</th><th>BEST QUIZ</th><th>LAST ACTIVE</th></tr></thead>
              <tbody>
                {d.rows.map((r) => (
                  <tr key={r.id}>
                    <td><b>{r.name}</b><div className="muted small">{r.email}</div></td>
                    <td className="wide"><div className="small">{r.percent}% · {r.done} / {r.total} lessons</div><Progress value={r.percent} /></td>
                    <td>{r.bestQuiz === null ? <span className="muted strong-text">Not attempted</span> : <b className="primary-text">{r.bestQuiz}%</b>}</td>
                    <td className="muted">{rel(r.lastActive)}</td>
                  </tr>
                ))}
                {d.rows.length === 0 && <tr><td colSpan="4" className="center-note">No students match this filter.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="row-between pager">
            <span className="muted small">{d.total} students · {d.perPage} per page</span>
            <div className="pager-btns">
              <button className="btn" disabled={d.page <= 1} onClick={() => setPage(d.page - 1)}>← Previous</button>
              {Array.from({ length: d.pages }, (_, i) => i + 1).map((n) => (
                <button key={n} className={'btn num' + (n === d.page ? ' soft' : '')} onClick={() => setPage(n)}>{n}</button>
              ))}
              <button className="btn" disabled={d.page >= d.pages} onClick={() => setPage(d.page + 1)}>Next →</button>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <WorkspaceLayout crumb="Progress report">
      <PageHead eyebrow="YOUR CLASSROOM / LEARNING INSIGHTS" title="See the progress behind the numbers"
        sub="Follow your students' learning journey and spot where support can help." />
      {body}
    </WorkspaceLayout>
  );
}
