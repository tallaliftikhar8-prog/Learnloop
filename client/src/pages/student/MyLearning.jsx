import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { WorkspaceLayout } from '../../components/Layouts';
import { CourseCard, ErrorNote, PageHead, Progress, Spinner } from '../../components/ui';
import { api } from '../../lib/api';

export default function MyLearning() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api('/student/dashboard').then(setD).catch((e) => setErr(e.message)); }, []);

  return (
    <WorkspaceLayout crumb="My learning">
      <PageHead eyebrow="YOUR COURSES" title="My learning" sub="Open a course and continue with your next lesson." />
      {err ? <ErrorNote message={err} /> : !d ? <Spinner /> : d.courses.length === 0 ? (
        <div className="card center-note">You haven't enrolled in any course yet. <Link className="link" to="/student/catalog">Explore courses</Link></div>
      ) : (
        <div className="grid3">
          {d.courses.map((c, i) => (
            <CourseCard key={c.id} course={c} index={i} meta={`${c.instructorName} · ${c.completed} of ${c.lessonCount} lessons`}>
              <Progress value={c.percent} />
              <Link className="btn block mt" to={'/learn/' + c.id}>{c.percent === 100 ? 'Review course →' : 'Continue course →'}</Link>
            </CourseCard>
          ))}
        </div>
      )}
    </WorkspaceLayout>
  );
}
