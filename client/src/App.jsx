import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './lib/auth';
import { homeFor } from './lib/util';
import { Spinner } from './components/ui';

import Login from './pages/auth/Login';
import Signup from './pages/auth/Signup';
import Forgot from './pages/auth/Forgot';
import Reset from './pages/auth/Reset';
import InstructorDashboard from './pages/instructor/Dashboard';
import CourseEditor from './pages/instructor/CourseEditor';
import ProgressReport from './pages/instructor/ProgressReport';
import Catalog from './pages/student/Catalog';
import StudentDashboard from './pages/student/Dashboard';
import MyLearning from './pages/student/MyLearning';
import LessonViewer from './pages/student/LessonViewer';
import QuizAttempt from './pages/student/QuizAttempt';

function Protected({ role, children }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/auth/login" state={{ from: loc.pathname }} replace />;
  if (role && user.role !== role) return <Navigate to={homeFor(user)} replace />;
  return children;
}

function Guest({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  return user ? <Navigate to={homeFor(user)} replace /> : children;
}

function Home() {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  return <Navigate to={user ? homeFor(user) : '/auth/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/auth/login" element={<Guest><Login /></Guest>} />
      <Route path="/auth/signup" element={<Guest><Signup /></Guest>} />
      <Route path="/auth/forgot-password" element={<Guest><Forgot /></Guest>} />
      <Route path="/auth/reset-password/:token" element={<Guest><Reset /></Guest>} />

      <Route path="/instructor/courses" element={<Protected role="instructor"><InstructorDashboard /></Protected>} />
      <Route path="/instructor/courses/:id" element={<Protected role="instructor"><CourseEditor /></Protected>} />
      <Route path="/instructor/courses/:id/:tab" element={<Protected role="instructor"><CourseEditor /></Protected>} />
      <Route path="/instructor/report" element={<Protected role="instructor"><ProgressReport /></Protected>} />

      <Route path="/student/dashboard" element={<Protected role="student"><StudentDashboard /></Protected>} />
      <Route path="/student/catalog" element={<Protected role="student"><Catalog /></Protected>} />
      <Route path="/student/learning" element={<Protected role="student"><MyLearning /></Protected>} />
      <Route path="/learn/:courseId" element={<Protected><LessonViewer /></Protected>} />
      <Route path="/learn/:courseId/quiz" element={<Protected role="student"><QuizAttempt /></Protected>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
