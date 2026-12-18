import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth, homeFor } from './AuthContext';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import StudentProfile from './pages/StudentProfile';
import Internships from './pages/Internships';
import Recommendations from './pages/Recommendations';
import MyApplications from './pages/MyApplications';
import CompanyDashboard from './pages/CompanyDashboard';
import AdminDashboard from './pages/AdminDashboard';

function Guard({ roles, children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="p-10 text-center text-muted">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return children;
}

function Landing() {
  const { user, loading } = useAuth();
  if (loading) return null;
  return <Navigate to={user ? homeFor(user.role) : '/login'} replace />;
}

export default function App() {
  return (
    <>
      <Navbar />
      <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route path="/profile" element={<Guard roles={['student']}><StudentProfile /></Guard>} />
          <Route path="/recommendations" element={<Guard roles={['student']}><Recommendations /></Guard>} />
          <Route path="/internships" element={<Guard roles={['student', 'industry', 'admin']}><Internships /></Guard>} />
          <Route path="/applications" element={<Guard roles={['student']}><MyApplications /></Guard>} />

          <Route path="/company" element={<Guard roles={['industry']}><CompanyDashboard /></Guard>} />
          <Route path="/admin" element={<Guard roles={['admin']}><AdminDashboard /></Guard>} />

          <Route path="*" element={<Landing />} />
        </Routes>
      </main>
    </>
  );
}
