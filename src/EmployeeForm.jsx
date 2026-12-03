import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import isEmail from 'validator/es/lib/isEmail.js';
import { api, apiErrorMessage } from './api.js';
import { employeeEndpoint, employeesEndpoint, joiningDate, profilePictureUrl } from './employeeApi.js';
import EmployeePicture from './EmployeePicture.jsx';

const fields = [
  { name: 'first_name', label: 'First name', maxLength: 50 },
  { name: 'last_name', label: 'Last name', maxLength: 50 },
  { name: 'email', label: 'Email', type: 'email', maxLength: 254 },
  { name: 'position', label: 'Position', maxLength: 100 },
  { name: 'salary', label: 'Salary', type: 'number', step: 'any' },
  { name: 'date_of_joining', label: 'Date of joining', type: 'date' },
  { name: 'department', label: 'Department', maxLength: 100 },
];
const pictureTypes = ['image/jpeg', 'image/png', 'image/webp'];
const maxPictureSize = 2 * 1024 * 1024;

function validateEmployee(values) {
  const payload = { ...values, salary: Number(values.salary) };
  const errors = {};

  for (const { name, label, maxLength } of fields) {
    if (!maxLength) continue;

    const value = values[name].trim();
    payload[name] = value;
    if (!value) {
      errors[name] = `${label} is required.`;
    } else if (name === 'email') {
      if (!isEmail(value)) errors.email = 'Enter a valid email address.';
      else if (value.toLowerCase().length > maxLength) errors.email = `Email must not exceed ${maxLength} characters.`;
    } else if (value.length > maxLength) {
      errors[name] = `${label} must be between 1 and ${maxLength} characters.`;
    }
  }

  if (!values.salary.trim()) {
    errors.salary = 'Salary is required.';
  } else if (!Number.isFinite(payload.salary) || payload.salary <= 0) {
    errors.salary = 'Salary must be a positive number.';
  }

  const date = values.date_of_joining;
  if (!date) {
    errors.date_of_joining = 'Date of joining is required.';
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    errors.date_of_joining = 'Use YYYY-MM-DD for the date of joining.';
  } else {
    const parsed = new Date(date);
    if (!Number.isFinite(parsed.getTime()) || joiningDate(parsed.toISOString()) !== date) {
      errors.date_of_joining = 'Enter a valid date of joining.';
    }
  }

  return { payload, errors };
}

export default function EmployeeForm({ employee }) {
  const editing = Boolean(employee);
  const navigate = useNavigate();
  const [values, setValues] = useState(() => Object.fromEntries(fields.map(({ name }) => [
    name,
    name === 'date_of_joining' ? joiningDate(employee?.[name]) : String(employee?.[name] ?? ''),
  ])));
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [selectionError, setSelectionError] = useState('');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const request = useRef(null);
  const fileInput = useRef(null);

  useEffect(() => () => request.current?.abort(), []);

  useEffect(() => {
    if (!file) return;

    const url = URL.createObjectURL(file);
    setPreview({ file, url });
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function updateField(event) {
    const { name, value } = event.currentTarget;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
  }

  function selectPicture(event) {
    const picture = event.currentTarget.files[0];
    let error = '';
    if (picture && !pictureTypes.includes(picture.type)) {
      error = 'Choose a JPEG, PNG, or WebP image.';
    } else if (picture?.size > maxPictureSize) {
      error = 'Profile picture must be at most 2 MiB.';
    }

    setSelectionError(error);
    setErrors((previous) => ({ ...previous, profile_picture: undefined }));
    setFile(error ? null : (picture ?? null));
  }

  function clearPictureSelection() {
    fileInput.current.value = '';
    setFile(null);
    setSelectionError('');
    setErrors((previous) => ({ ...previous, profile_picture: undefined }));
  }

  async function save(event) {
    event.preventDefault();
    if (request.current || selectionError) return;

    const { payload, errors } = validateEmployee(values);
    setErrors(errors);
    setMessage('');
    if (Object.keys(errors).length) {
      setMessage('Check the highlighted fields and try again.');
      return;
    }

    let data = payload;
    if (file) {
      data = new FormData();
      for (const [name, value] of Object.entries(payload)) data.set(name, String(value));
      data.set('profile_picture', file);
    }

    const controller = new AbortController();
    request.current = controller;
    setSaving(true);
    try {
      const response = await api.request({
        url: editing ? employeeEndpoint(employee._id) : employeesEndpoint,
        method: editing ? 'put' : 'post',
        data,
        requiresAuth: true,
        signal: controller.signal,
      });
      navigate(`/employees/${response.data.employee._id}`, {
        replace: true,
        state: { message: editing ? 'Employee updated.' : 'Employee created.' },
      });
    } catch (error) {
      if (controller.signal.aborted) return;

      const details = error.response?.data?.details;
      if (Array.isArray(details)) {
        setErrors(Object.fromEntries(details.map(({ field, message }) => [field, message])));
      }
      const failure = apiErrorMessage(error, 'Could not save the employee.');
      if (file && [413, 415].includes(error.response?.status)) {
        setErrors({ profile_picture: failure });
      }
      setMessage(failure);
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setSaving(false);
    }
  }

  const pictureError = selectionError || errors.profile_picture;
  const previewUrl = file && preview?.file === file ? preview.url : undefined;
  const cancelTo = editing ? `/employees/${employee._id}` : '/employees';

  return (
    <section className="card">
      <div className="card-body p-3 p-md-4">
        <h1 className="h2 mb-4">{editing ? 'Edit employee' : 'Create employee'}</h1>
        {message && <p className="alert alert-danger" role="alert">{message}</p>}
        <form noValidate onSubmit={save} aria-busy={saving}>
          <fieldset disabled={saving}>
            <div className="row g-3 mb-3">
              {fields.map(({ name, label, type = 'text', step }) => (
                <div className="col-12 col-sm-6" key={name}>
                  <label className="form-label" htmlFor={name}>{label}</label>
                  <input
                    className={`form-control${errors[name] ? ' is-invalid' : ''}`}
                    id={name}
                    name={name}
                    type={type}
                    step={step}
                    value={values[name]}
                    onChange={updateField}
                    required
                    aria-invalid={errors[name] ? true : undefined}
                    aria-describedby={errors[name] ? `${name}-error` : undefined}
                  />
                  {errors[name] && <div className="invalid-feedback" id={`${name}-error`}>{errors[name]}</div>}
                </div>
              ))}
            </div>

            <div className="mb-4">
              <label className="form-label" htmlFor="profile_picture">Profile picture</label>
              <input
                className={`form-control${pictureError ? ' is-invalid' : ''}`}
                id="profile_picture"
                name="profile_picture"
                type="file"
                accept={pictureTypes.join(',')}
                ref={fileInput}
                onChange={selectPicture}
                aria-invalid={pictureError ? true : undefined}
                aria-describedby={`profile-picture-help${pictureError ? ' profile-picture-error' : ''}`}
              />
              <div className="form-text" id="profile-picture-help">Optional. JPEG, PNG, or WebP up to 2 MiB.</div>
              {pictureError && <div className="invalid-feedback" id="profile-picture-error" role="alert">{pictureError}</div>}
              <div className="d-flex flex-wrap align-items-center gap-3 mt-2">
                <EmployeePicture
                  src={previewUrl || profilePictureUrl(employee?.profile_picture)}
                  size={96}
                  label={previewUrl ? 'Selected profile picture preview' : 'Current profile picture'}
                />
                {(file || selectionError) && (
                  <button className="btn btn-outline-secondary btn-sm" type="button" onClick={clearPictureSelection}>
                    Clear selection
                  </button>
                )}
              </div>
            </div>

            <button className="btn btn-primary" type="submit" disabled={Boolean(selectionError)}>
              {saving ? 'Saving…' : (editing ? 'Save changes' : 'Create employee')}
            </button>
            {!saving && <Link className="btn btn-outline-secondary ms-2" to={cancelTo}>Cancel</Link>}
          </fieldset>
        </form>
      </div>
    </section>
  );
}
