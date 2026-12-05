import React, { useSyncExternalStore } from 'react';
import { Link, Navigate, NavLink, Outlet, Route, Routes, useNavigate } from 'react-router-dom';
import AuthPage from './AuthPage.jsx';
import EmployeeForm from './EmployeeForm.jsx';
import EmployeeRecordPage from './EmployeeRecordPage.jsx';
import EmployeesPage from './EmployeesPage.jsx';
import { getSession, setSession, subscribeToSession } from './session.js';

function NotFoundPage() {
  return (
    <section>
      <h1 className="h2">Page not found</h1>
      <Link to="/">Go home</Link>
    </section>
  );
}

function Navbar({ session }) {
  const navigate = useNavigate();

  function logout() {
    setSession(null);
    navigate('/login', { replace: true });
  }

  return (
    <nav className="navbar bg-body-tertiary border-bottom" aria-label="Main navigation">
      <div className="container">
        <div className="navbar-nav flex-row align-items-center gap-3">
          {session ? (
            <>
              <NavLink className="nav-link" to="/employees">Employees</NavLink>
              <button className="btn btn-outline-secondary btn-sm" type="button" onClick={logout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink className="nav-link" to="/login">Login</NavLink>
              <NavLink className="nav-link" to="/signup">Signup</NavLink>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

function EmployeeLayout({ session }) {
  if (!session) return <Navigate to="/login" replace />;

  return (
    <>
      <p className="text-body-secondary mb-4">Signed in as {session.user.username}</p>
      <Outlet />
    </>
  );
}

export default function App() {
  const session = useSyncExternalStore(subscribeToSession, getSession);
  const home = session ? '/employees' : '/login';

  return (
    <>
      <Navbar session={session} />
      <main className="container py-4 py-md-5">
        <Routes>
          <Route path="/" element={<Navigate to={home} replace />} />
          <Route
            path="/signup"
            element={session ? <Navigate to={home} replace /> : <AuthPage key="signup" mode="signup" />}
          />
          <Route
            path="/login"
            element={session ? <Navigate to={home} replace /> : <AuthPage key="login" mode="login" />}
          />
          <Route path="/employees" element={<EmployeeLayout session={session} />}>
            <Route index element={<EmployeesPage />} />
            <Route path="add" element={<EmployeeForm />} />
            <Route path=":id" element={<EmployeeRecordPage />} />
            <Route path=":id/edit" element={<EmployeeRecordPage editing />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </>
  );
}
