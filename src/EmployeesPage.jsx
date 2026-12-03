import React, { useEffect, useState } from 'react';
import { api, apiErrorMessage } from './api.js';

function EmployeeTable({ employees }) {
  return (
    <div className="table-responsive" tabIndex={0} role="region" aria-label="Employee list">
      <table className="table table-striped align-middle mb-0">
        <thead className="table-light">
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Email</th>
            <th scope="col">Position</th>
            <th scope="col">Department</th>
          </tr>
        </thead>
        <tbody>
          {employees.map((employee) => (
            <tr key={employee._id}>
              <th scope="row">{employee.first_name} {employee.last_name}</th>
              <td>{employee.email}</td>
              <td>{employee.position}</td>
              <td>{employee.department}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function EmployeesPage({ user, onLogout }) {
  const [list, setList] = useState({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadEmployees() {
      try {
        const { data } = await api.get('/api/v1/emp/employees', {
          requiresAuth: true,
          signal: controller.signal,
        });
        setList({ status: 'loaded', employees: data.employees });
      } catch (error) {
        if (!controller.signal.aborted) {
          setList({ status: 'error', message: apiErrorMessage(error, 'Could not load employees.') });
        }
      }
    }

    loadEmployees();
    return () => controller.abort();
  }, [attempt]);

  function retry() {
    setList({ status: 'loading' });
    setAttempt((previous) => previous + 1);
  }

  return (
    <>
      <header className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h1 className="h2 mb-1">Employees</h1>
          <p className="text-body-secondary mb-0">Signed in as {user.username}</p>
        </div>
        <button className="btn btn-outline-secondary" type="button" onClick={onLogout}>Log out</button>
      </header>

      {list.status === 'loading' && <p role="status">Loading employees…</p>}
      {list.status === 'error' && (
        <div className="alert alert-danger">
          <p role="alert">{list.message}</p>
          <button className="btn btn-outline-danger" type="button" onClick={retry}>Try again</button>
        </div>
      )}
      {list.status === 'loaded' && (list.employees.length === 0
        ? <p className="alert alert-secondary" role="status">No employees yet.</p>
        : <EmployeeTable employees={list.employees} />)}
    </>
  );
}
