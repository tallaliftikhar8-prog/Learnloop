import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { WorkspaceLayout } from '../../components/Layouts';
import { ErrorNote, PageHead, Progress, Spinner, Stat } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { api } from '../../lib/api';
import { first, fmtDateTime } from '../../lib/util';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api('/student/dashboard').then(setD).catch((e) => setErr(e.message)); }, []);

  let body;
  if (err) body = <ErrorNote message={err} />;
  else if (!d) body = <Spinner />;
  else body = (
    <>
      <div className="grid3">
        <Stat label="Enrolled courses" value={d.stats.enrolled} note={null} />
        <Stat label="Lessons completed" value={d.stats.lessonsCompleted} />
        <Stat label="Quiz average" value={d.stats.quizAverage === null ? '—' : d.stats.quizAverage + '%'} />
      </div>
      <div className="card panel">
        <div className="row-gap"><h2>Keep going</h2><span className="muted small">Only your learning data is shown</span></div>
        {d.courses.length === 0 && <div className="center-note">You haven't enrolled yet. <Link className="link" to="/student/catalog">Explore courses</Link></div>}
        <div className="stack">
          {d.courses.map((c) => (
            <div className="keep-row" key={c.id}>
              <div className="grow"><b>{c.title}</b><div className="muted small">{c.completed} of {c.lessonCount} lessons completed</div></div>
              <div className="keep-bar"><span className="primary-text strong-text">{c.percent}%</span><Progress value={c.percent} /></div>
              <Link className="btn" to={'/learn/' + c.id}>Continue learning →</Link>
            </div>
          ))}
        </div>
      </div>
      <div className="card panel">
        <h2>Your attempt history</h2>
        <p className="muted small">A record of what you've learned, one attempt at a time.</p>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>QUIZ</th><th>SCORE</th><th>RESULT</th><th>SUBMITTED AT</th></tr></thead>
            <tbody>
              {d.attempts.map((a) => (
                <tr key={a.id}>
                  <td><b>{a.quiz}</b></td><td>{a.score} / {a.total}</td>
                  <td className={a.passed ? 'green-text' : 'red-text'}>{a.passed ? 'Passed' : 'Not passed'}</td>
                  <td className="muted">{fmtDateTime(a.submittedAt)}</td>
                </tr>
              ))}
              {d.attempts.length === 0 && <tr><td colSpan="4" className="center-note">No quiz attempts yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );

  return (
    <WorkspaceLayout crumb="My progress">
      <PageHead eyebrow="YOUR LEARNING, IN FOCUS" title={`You're building momentum, ${first(user.name)}`}
        sub="Small wins become big progress. Here's where you are today."
        action={<Link to="/student/catalog" className="btn primary">Explore courses</Link>} />
      {body}
    </WorkspaceLayout>
  );
}
