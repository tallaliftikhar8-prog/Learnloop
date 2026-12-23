import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { WorkspaceLayout } from '../../components/Layouts';
import { Badge, CourseCard, ErrorNote, PageHead, Spinner, useToast } from '../../components/ui';
import { api } from '../../lib/api';
import { CATEGORIES, LEVELS } from '../../lib/util';

export default function Catalog() {
  const toast = useToast();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('all');
  const [level, setLevel] = useState('any');
  const [courses, setCourses] = useState(null);
  const [err, setErr] = useState('');
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => {
      api(`/courses?q=${encodeURIComponent(q)}&category=${category}&level=${level}`)
        .then((d) => { setCourses(d); setErr(''); }).catch((e) => setErr(e.message));
    }, 250);
    return () => clearTimeout(t);
  }, [q, category, level, tick]);

  async function enroll(c) {
    try { await api(`/courses/${c.id}/enroll`, { method: 'POST' }); toast(`Enrolled in ${c.title}`); nav('/learn/' + c.id); }
    catch (e) { toast(e.message, 'error'); }
  }

  const resume = (courses || []).find((c) => c.enrolled && c.completed < c.lessonCount);
  return (
    <WorkspaceLayout crumb="Course catalog">
      <PageHead eyebrow="FIND YOUR NEXT CHAPTER" title="Explore courses" sub="Big ideas start with a little curiosity. What will you learn next?" />
      {resume && (
        <div className="banner">
          <div><div className="eyebrow">PICK UP WHERE YOU LEFT OFF</div><h3>{resume.title}</h3>
            <p className="muted small">{resume.completed} of {resume.lessonCount} lessons completed</p></div>
          <Link to={'/learn/' + resume.id} className="btn primary">Continue learning →</Link>
        </div>
      )}
      <div className="search-row">
        <label className="field grow">Search courses
          <input type="search" placeholder="Search by title or topic…" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <select className="select" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
          <option value="all">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select className="select" value={level} onChange={(e) => setLevel(e.target.value)} aria-label="Level">
          <option value="any">Any level</option>{LEVELS.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      <h2 className="section">All published courses <small className="muted">{courses ? courses.length : 0} courses · Open for enrollment</small></h2>
      {err ? <ErrorNote message={err} /> : !courses ? <Spinner /> : courses.length === 0 ? (
        <div className="card center-note">No courses match your search.</div>
      ) : (
        <div className="grid3">
          {courses.map((c, i) => (
            <CourseCard key={c.id} course={c} index={i} badge={<Badge published />}
              meta={`${c.instructorName} · ${c.lessonCount} lessons · ${c.level}`}>
              {c.enrolled
                ? <Link className="btn block" to={'/learn/' + c.id}>Continue course →</Link>
                : <button className="btn block" onClick={() => enroll(c)}>Enroll in course →</button>}
            </CourseCard>
          ))}
        </div>
      )}
      <p className="muted small mt">Only published courses appear here. Your progress is private to you.</p>
      <div className="row-gap"><button className="btn" onClick={() => setTick((t) => t + 1)}>Refresh courses</button><span className="muted small">Published courses only</span></div>
    </WorkspaceLayout>
  );
}
