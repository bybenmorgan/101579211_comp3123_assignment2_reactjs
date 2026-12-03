import React, { useSyncExternalStore } from 'react';
import { Link, Navigate, Outlet, Route, Routes } from 'react-router-dom';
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

function EmployeeLayout({ session }) {
  if (!session) return <Navigate to="/login" replace />;

  return (
    <>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
        <p className="text-body-secondary mb-0">Signed in as {session.user.username}</p>
        <button className="btn btn-outline-secondary" type="button" onClick={() => setSession(null)}>
          Log out
        </button>
      </div>
      <Outlet />
    </>
  );
}

export default function App() {
  const session = useSyncExternalStore(subscribeToSession, getSession);
  const home = session ? '/employees' : '/login';

  return (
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
  );
}
