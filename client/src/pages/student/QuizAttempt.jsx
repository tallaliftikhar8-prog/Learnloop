import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { WorkspaceLayout } from '../../components/Layouts';
import { ErrorNote, Eyebrow, Spinner, useToast } from '../../components/ui';
import { api } from '../../lib/api';
import { pad } from '../../lib/util';

const L = 'ABCDEF';
const clock = (s) => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;

export default function QuizAttempt() {
  const { courseId } = useParams();
  const toast = useToast();
  const [quiz, setQuiz] = useState(null);
  const [err, setErr] = useState('');
  const [cur, setCur] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [left, setLeft] = useState(0);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const sent = useRef(false);

  const load = useCallback(() => {
    setResult(null); setCur(0); sent.current = false;
    api(`/courses/${courseId}/quiz/take`).then((q) => {
      setQuiz(q); setAnswers(new Array(q.questions.length).fill(null)); setLeft(q.timeLimit * 60);
    }).catch((e) => setErr(e.message));
  }, [courseId]);
  useEffect(load, [load]);

  const submit = useCallback(async (list) => {
    if (sent.current) return;
    sent.current = true;
    setBusy(true);
    try { setResult(await api(`/courses/${courseId}/quiz/submit`, { method: 'POST', body: { answers: list } })); }
    catch (e) { toast(e.message, 'error'); sent.current = false; }
    setBusy(false);
  }, [courseId, toast]);

  // countdown; when time is up the attempt is submitted automatically
  useEffect(() => {
    if (!quiz || result) return;
    if (left <= 0) { submit(answers); return; }
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [quiz, result, left]); // eslint-disable-line

  if (err) return <WorkspaceLayout crumb="Knowledge check"><ErrorNote message={err} /><Link className="btn mt" to={'/learn/' + courseId}>← Back to lesson</Link></WorkspaceLayout>;
  if (!quiz) return <WorkspaceLayout crumb="Knowledge check"><Spinner /></WorkspaceLayout>;

  const outOfAttempts = quiz.attemptsAllowed > 0 && quiz.used >= quiz.attemptsAllowed && !result;
  if (outOfAttempts)
    return (
      <WorkspaceLayout crumb="Knowledge check">
        <div className="card center-note">You have used all {quiz.attemptsAllowed} attempts for this quiz.</div>
        <Link className="btn mt" to={'/learn/' + courseId}>← Back to lesson</Link>
      </WorkspaceLayout>
    );

  if (result) {
    return (
      <WorkspaceLayout crumb="Knowledge check">
        <Eyebrow>KNOWLEDGE CHECK / RESULT</Eyebrow>
        <div className="page-head"><div><h1>{result.passed ? 'Nicely done!' : 'Keep practicing'}</h1>
          <p className="sub">{result.passed ? 'You passed this knowledge check.' : `You need ${result.passingScore}% to pass. You can try again.`}</p></div></div>
        <div className="grid3">
          <div className="card stat"><div className="muted">Your score</div><div className="stat-row"><b>{result.score} / {result.total}</b></div></div>
          <div className="card stat"><div className="muted">Correct answers</div><div className="stat-row"><b>{result.correct} of {result.count}</b></div></div>
          <div className="card stat"><div className="muted">Result</div><div className="stat-row"><b className={result.passed ? 'green-text' : 'red-text'}>{result.passed ? 'Passed' : 'Not passed'}</b></div></div>
        </div>
        <div className="card panel">
          <h2>Review your answers</h2>
          {result.review.map((r, i) => (
            <div key={i} className="review">
              <b>{pad(i + 1)} · {r.question}</b>
              {r.options.map((o, k) => (
                <div key={k} className={'opt static' + (k === r.correctIndex ? ' correct' : k === r.yourIndex ? ' wrong' : '')}>
                  <b>{L[k]}</b> {o}
                  {k === r.correctIndex && <span className="ok-tag">✓ Correct answer</span>}
                  {k === r.yourIndex && k !== r.correctIndex && <span className="bad-tag">Your answer</span>}
                </div>
              ))}
              {r.yourIndex === null && <small className="muted">Not answered · 0 points</small>}
            </div>
          ))}
          <div className="row-gap wrap">
            <button className="btn primary" onClick={() => { setErr(''); load(); }}>Try again</button>
            <Link className="btn" to={'/learn/' + courseId}>← Back to lesson</Link>
            <Link className="btn soft" to="/student/dashboard">View my progress</Link>
          </div>
        </div>
      </WorkspaceLayout>
    );
  }

  const q = quiz.questions[cur];
  const last = cur === quiz.questions.length - 1;
  const pick = (k) => setAnswers((a) => a.map((v, i) => (i === cur ? k : v)));
  return (
    <WorkspaceLayout crumb="Knowledge check">
      <Eyebrow>{quiz.title.toUpperCase()}</Eyebrow>
      <div className="page-head"><div><h1>Put your learning into practice</h1><p className="sub">Take a breath. Think it through. You can always try again.</p></div></div>
      <div className="banner slim"><b className="primary-text">Question {cur + 1} of {quiz.questions.length}</b>
        <b className="primary-text">◷ {clock(Math.max(left, 0))} remaining</b></div>
      <div className="quiz">
        <div className="card panel">
          <div className="eyebrow muted-eyebrow">YOUR QUESTIONS</div>
          <div className="q-nav">
            {quiz.questions.map((x, i) => (
              <button key={i} className={'btn' + (i === cur ? ' soft' : '')} onClick={() => setCur(i)}>
                <b>{pad(i + 1)}</b> {answers[i] !== null ? '✓' : ''} Question
              </button>
            ))}
          </div>
          <p className="muted small">{quiz.questions.length} questions<br />{quiz.pointsEach} points each<br />Passing score: {quiz.passingScore}%</p>
          <Link className="btn" to={'/learn/' + courseId}>← Back to lesson</Link>
        </div>
        <div className="card panel">
          <Eyebrow>QUESTION {pad(cur + 1)} / MULTIPLE CHOICE</Eyebrow>
          <h2 className="q-title">{q.text}</h2>
          <p className="muted">Select one answer.</p>
          {q.options.map((o, k) => (
            <label key={k} className={'opt' + (answers[cur] === k ? ' picked' : '')}>
              <input type="radio" name="ans" checked={answers[cur] === k} onChange={() => pick(k)} />
              <b>{L[k]}</b> {o}
            </label>
          ))}
          <p className="small"><span className="primary-text">Your answer:</span> <span className="primary-text strong-text">{answers[cur] === null ? 'Not answered' : L[answers[cur]]}</span></p>
          <div className="row-gap wrap">
            {cur > 0 && <button className="btn" onClick={() => setCur(cur - 1)}>← Previous</button>}
            {last
              ? <button className="btn primary" disabled={busy} onClick={() => submit(answers)}>{busy ? 'Submitting…' : 'Submit quiz'}</button>
              : <button className="btn primary" onClick={() => setCur(cur + 1)}>Next question →</button>}
          </div>
          <p className="muted small">Answers are scored after submission. Unanswered questions receive 0 points.</p>
        </div>
      </div>
    </WorkspaceLayout>
  );
}
