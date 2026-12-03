import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, apiErrorMessage } from './api.js';
import { employeesEndpoint, profilePictureUrl } from './employeeApi.js';
import EmployeePicture from './EmployeePicture.jsx';

const searchLabels = { department: 'Department', position: 'Position' };
const emptyFilters = { department: '', position: '' };

function EmployeeTable({ employees, deletingId, onDelete }) {
  return (
    <div className="table-responsive" tabIndex={0} role="region" aria-label="Employee list">
      <table className="table table-striped align-middle mb-0">
        <thead className="table-light">
          <tr>
            <th scope="col">Name</th>
            <th scope="col" className="d-none d-md-table-cell">Email</th>
            <th scope="col" className="d-none d-md-table-cell">Position</th>
            <th scope="col" className="d-none d-md-table-cell">Department</th>
            <th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {employees.map((employee) => (
            <tr key={employee._id}>
              <th scope="row">
                <div className="d-flex flex-wrap align-items-center gap-2">
                  <EmployeePicture src={profilePictureUrl(employee.profile_picture)} size={40} />
                  <div className="text-break">
                    {employee.first_name} {employee.last_name}
                    <div className="d-md-none small fw-normal text-body-secondary">
                      <div>{employee.email}</div>
                      <div>{employee.position}</div>
                      <div>{employee.department}</div>
                    </div>
                  </div>
                </div>
              </th>
              <td className="d-none d-md-table-cell text-break">{employee.email}</td>
              <td className="d-none d-md-table-cell text-break">{employee.position}</td>
              <td className="d-none d-md-table-cell text-break">{employee.department}</td>
              <td>
                <div className="d-flex flex-wrap gap-1">
                  <Link className="btn btn-outline-primary btn-sm" to={`/employees/${employee._id}`}>View</Link>
                  <Link className="btn btn-outline-secondary btn-sm" to={`/employees/${employee._id}/edit`}>Edit</Link>
                  <button
                    className="btn btn-outline-danger btn-sm"
                    type="button"
                    disabled={Boolean(deletingId)}
                    onClick={() => onDelete(employee)}
                  >
                    {deletingId === employee._id ? 'Deleting…' : 'Delete'}
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function EmployeesPage() {
  const [list, setList] = useState({ status: 'loading' });
  const [filters, setFilters] = useState(emptyFilters);
  const [query, setQuery] = useState({});
  const [deletingId, setDeletingId] = useState(null);
  const [deleteResult, setDeleteResult] = useState(null);
  const deletion = useRef(null);

  useEffect(() => () => deletion.current?.abort(), []);

  useEffect(() => {
    const controller = new AbortController();
    const endpoint = Object.keys(query).length ? `${employeesEndpoint}/search` : employeesEndpoint;

    async function loadEmployees() {
      try {
        const { data } = await api.get(endpoint, {
          params: query,
          requiresAuth: true,
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setList({ status: 'loaded', employees: data.employees });
      } catch (error) {
        if (!controller.signal.aborted) {
          const details = error.response?.data?.details;
          setList({
            status: 'error',
            message: apiErrorMessage(error, 'Could not load employees.'),
            filterErrors: Array.isArray(details)
              ? Object.fromEntries(details.map(({ field, message }) => [field, message]))
              : {},
          });
        }
      }
    }

    loadEmployees();
    return () => controller.abort();
  }, [query]);

  function load(nextQuery) {
    if (deletion.current) return;
    setList({ status: 'loading' });
    setDeleteResult(null);
    setQuery({ ...nextQuery });
  }

  function search(event) {
    event.preventDefault();
    const department = filters.department.trim();
    const position = filters.position.trim();
    load({ ...(department && { department }), ...(position && { position }) });
  }

  function clearSearch() {
    setFilters(emptyFilters);
    load({});
  }

  async function deleteEmployee(employee) {
    if (deletion.current || !window.confirm(`Delete ${employee.first_name} ${employee.last_name}?`)) return;

    const controller = new AbortController();
    deletion.current = controller;
    setDeletingId(employee._id);
    setDeleteResult(null);
    try {
      await api.delete(employeesEndpoint, {
        params: { eid: employee._id },
        requiresAuth: true,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;

      setList((previous) => ({
        ...previous,
        employees: previous.employees.filter(({ _id }) => _id !== employee._id),
      }));
      setDeleteResult({ message: 'Employee deleted.' });
    } catch (error) {
      if (!controller.signal.aborted) {
        setDeleteResult({ error: true, message: apiErrorMessage(error, 'Could not delete the employee.') });
      }
    } finally {
      deletion.current = null;
      if (!controller.signal.aborted) setDeletingId(null);
    }
  }

  return (
    <>
      <header className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <h1 className="h2 mb-0">Employees</h1>
        <Link className="btn btn-primary" to="/employees/add">Create employee</Link>
      </header>

      <form className="mb-4" onSubmit={search} aria-label="Search employees">
        <fieldset className="row g-2 align-items-end" disabled={Boolean(deletingId)}>
          {Object.entries(searchLabels).map(([name, label]) => {
            const error = list.filterErrors?.[name];

            return (
              <div className="col-12 col-sm" key={name}>
                <label className="form-label" htmlFor={`search-${name}`}>{label}</label>
                <input
                  className={`form-control${error ? ' is-invalid' : ''}`}
                  id={`search-${name}`}
                  value={filters[name]}
                  onChange={(event) => {
                    const { value } = event.currentTarget;
                    setFilters((previous) => ({ ...previous, [name]: value }));
                  }}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? `search-${name}-error` : undefined}
                />
                {error && <div className="invalid-feedback" id={`search-${name}-error`}>{error}</div>}
              </div>
            );
          })}
          <div className="col-auto d-flex gap-2">
            <button className="btn btn-primary" type="submit">Search</button>
            <button className="btn btn-outline-secondary" type="button" onClick={clearSearch}>Clear</button>
          </div>
        </fieldset>
      </form>

      {deletingId && <p role="status">Deleting employee…</p>}
      {deleteResult && (
        <p className={`alert ${deleteResult.error ? 'alert-danger' : 'alert-success'}`} role={deleteResult.error ? 'alert' : 'status'}>
          {deleteResult.message}
        </p>
      )}
      {list.status === 'loading' && <p role="status">Loading employees…</p>}
      {list.status === 'error' && (
        <div className="alert alert-danger">
          <p role="alert">{list.message}</p>
          <button className="btn btn-outline-danger" type="button" onClick={() => load(query)}>Try again</button>
        </div>
      )}
      {list.status === 'loaded' && (list.employees.length === 0
        ? <p className="alert alert-secondary" role="status">
            {Object.keys(query).length ? 'No employees match your search.' : 'No employees yet.'}
          </p>
        : <EmployeeTable employees={list.employees} deletingId={deletingId} onDelete={deleteEmployee} />)}
    </>
  );
}
