import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api, apiErrorMessage } from './api.js';
import { employeeEndpoint, joiningDate, profilePictureUrl } from './employeeApi.js';
import EmployeeForm from './EmployeeForm.jsx';
import EmployeePicture from './EmployeePicture.jsx';

const salaryFormat = new Intl.NumberFormat(undefined, { maximumSignificantDigits: 21 });
const joiningDateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' });
const timestampFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

function formatDate(value, formatter) {
  if (!value) return undefined;

  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? formatter.format(date) : undefined;
}

function EmployeeDetails({ employee }) {
  const { state } = useLocation();
  const details = [
    ['First name', employee.first_name],
    ['Last name', employee.last_name],
    ['Email', employee.email],
    ['Position', employee.position],
    ['Salary', Number.isFinite(employee.salary) ? salaryFormat.format(employee.salary) : undefined],
    ['Date of joining', formatDate(joiningDate(employee.date_of_joining), joiningDateFormat)],
    ['Department', employee.department],
    ['Employee ID', employee._id],
    ['Owner ID', employee.user],
    ['Created at', formatDate(employee.created_at, timestampFormat)],
    ['Updated at', formatDate(employee.updated_at, timestampFormat)],
  ];

  return (
    <section className="card">
      <div className="card-body p-3 p-md-4">
        <header className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
          <h1 className="h2 mb-0">Employee details</h1>
          <Link className="btn btn-primary" to={`/employees/${employee._id}/edit`}>Edit employee</Link>
        </header>
        {state?.message && <p className="alert alert-success" role="status">{state.message}</p>}
        <div className="mb-3">
          <EmployeePicture src={profilePictureUrl(employee.profile_picture)} size={120} />
        </div>
        <dl className="row mb-3">
          {details.map(([label, value]) => (
            <React.Fragment key={label}>
              <dt className="col-sm-4">{label}</dt>
              <dd className="col-sm-8 text-break">{value ?? '—'}</dd>
            </React.Fragment>
          ))}
        </dl>
        <Link className="btn btn-outline-secondary" to="/employees">Back to employees</Link>
      </div>
    </section>
  );
}

function EmployeeRecord({ id, editing }) {
  const [record, setRecord] = useState({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadEmployee() {
      try {
        const { data } = await api.get(employeeEndpoint(id), { requiresAuth: true, signal: controller.signal });
        if (!controller.signal.aborted) setRecord({ status: 'loaded', employee: data.employee });
      } catch (error) {
        if (!controller.signal.aborted) {
          setRecord({ status: 'error', message: apiErrorMessage(error, 'Could not load the employee.') });
        }
      }
    }

    loadEmployee();
    return () => controller.abort();
  }, [id, attempt]);

  if (record.status === 'loaded') {
    return editing ? <EmployeeForm employee={record.employee} /> : <EmployeeDetails employee={record.employee} />;
  }

  function retry() {
    setRecord({ status: 'loading' });
    setAttempt((previous) => previous + 1);
  }

  return (
    <section>
      <h1 className="h2">{editing ? 'Edit employee' : 'Employee details'}</h1>
      {record.status === 'loading' ? <p role="status">Loading employee…</p> : (
        <>
          <p className="alert alert-danger" role="alert">{record.message}</p>
          <button className="btn btn-outline-danger me-2" type="button" onClick={retry}>Try again</button>
          <Link className="btn btn-outline-secondary" to="/employees">Back to employees</Link>
        </>
      )}
    </section>
  );
}

export default function EmployeeRecordPage({ editing = false }) {
  const { id } = useParams();
  return <EmployeeRecord key={`${id}:${editing}`} id={id} editing={editing} />;
}
