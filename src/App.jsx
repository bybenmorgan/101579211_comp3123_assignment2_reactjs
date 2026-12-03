import React, { useSyncExternalStore } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import AuthPage from './AuthPage.jsx';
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
        <Route
          path="/employees"
          element={session
            ? <EmployeesPage user={session.user} onLogout={() => setSession(null)} />
            : <Navigate to="/login" replace />}
        />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </main>
  );
}
