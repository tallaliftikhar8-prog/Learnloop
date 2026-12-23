import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { WorkspaceLayout } from '../../components/Layouts';
import { Badge, CourseCard, ErrorNote, PageHead, Spinner, Stat, useToast } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { api } from '../../lib/api';
import { first, greeting } from '../../lib/util';

export default function InstructorDashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [tab, setTab] = useState('all');

  useEffect(() => { api('/courses/mine').then(setData).catch((e) => { setErr(e.message); toast(e.message, 'error'); }); }, []); // eslint-disable-line

  let body;
  if (err) body = <ErrorNote message={err} />;
  else if (!data) body = <Spinner />;
  else {
    const { stats, courses } = data;
    const shown = courses.filter((c) => tab === 'all' || (tab === 'pub' ? c.published : !c.published));
    const tabs = [['all', 'All courses', courses.length], ['pub', 'Published', stats.published], ['draft', 'Drafts', courses.length - stats.published]];
    body = (
      <>
        <div className="grid3">
          <Stat label="Total courses" value={stats.total} note={`${stats.published} published`} noteClass="green-text small" />
          <Stat label="Enrolled students" value={stats.students} note="Across your courses" noteClass="green-text small" />
          <Stat label="Average completion" value={stats.avgCompletion + '%'} note="Across enrollments" noteClass="green-text small" />
        </div>
        <h2 className="section">My courses</h2>
        <div className="chips">
          {tabs.map(([k, label, n]) => (
            <button key={k} className={'chip' + (tab === k ? ' on' : '')} onClick={() => setTab(k)}>{label} <b>{n}</b></button>
          ))}
        </div>
        {shown.length === 0 ? (
          <div className="card center-note">No courses here yet. <Link className="link" to="/instructor/courses/new/details">Create your first course</Link></div>
        ) : (
          <div className="grid3">
            {shown.map((c) => (
              <CourseCard key={c.id} course={c} index={courses.indexOf(c)} badge={<Badge published={c.published} />}
                meta={`${c.lessonCount} lessons · ${c.published ? c.studentCount + ' students' : 'Not published'}`}>
                <Link className="btn block" to={`/instructor/courses/${c.id}/details`}>{c.published ? 'Manage course →' : 'Continue editing →'}</Link>
              </CourseCard>
            ))}
          </div>
        )}
        <div className="card recent">
          <h3>Recently in your classroom</h3>
          <div className="recent-row">
            <span><b>{stats.newEnrollments} new enrollments</b> this week</span>
            <span className="muted">{stats.quizzesSubmitted} quizzes submitted</span>
            <Link className="btn soft" to="/instructor/report">View progress report →</Link>
          </div>
        </div>
      </>
    );
  }

  return (
    <WorkspaceLayout crumb="My courses">
      <PageHead eyebrow="YOUR TEACHING, AT A GLANCE" title={`${greeting()}, ${first(user.name)}`}
        sub="A new day to share what you know. Let's make it count."
        action={<Link to="/instructor/courses/new/details" className="btn primary">+ Create course</Link>} />
      {body}
    </WorkspaceLayout>
  );
}
