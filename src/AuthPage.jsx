import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api, apiErrorMessage } from './api.js';
import { validateAuthFields } from './authValidation.js';
import { setSession } from './session.js';

function AuthField({ name, label, error, help, type = 'text', ...inputProps }) {
  const description = [help && `${name}-help`, error && `${name}-error`].filter(Boolean).join(' ');

  return (
    <div className="mb-3">
      <label className="form-label" htmlFor={name}>{label}</label>
      <input
        className={`form-control${error ? ' is-invalid' : ''}`}
        id={name}
        name={name}
        type={type}
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={description || undefined}
        {...inputProps}
      />
      {help && <div className="form-text" id={`${name}-help`}>{help}</div>}
      {error && <div className="invalid-feedback" id={`${name}-error`}>{error}</div>}
    </div>
  );
}

export default function AuthPage({ mode }) {
  const signup = mode === 'signup';
  const navigate = useNavigate();
  const { state } = useLocation();
  const registeredUsername = signup ? undefined : state?.registeredUsername;
  const [fields, setFields] = useState({
    username: '',
    email: '',
    identifier: registeredUsername ?? '',
    password: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  const request = useRef(null);

  useEffect(() => () => request.current?.abort(), []);

  function updateField(event) {
    const { name, value } = event.currentTarget;
    setFields((previous) => ({ ...previous, [name]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    if (request.current) return;

    const { payload, errors } = validateAuthFields(fields, signup);
    setFieldErrors(errors);
    setMessage('');
    if (Object.values(errors).some(Boolean)) {
      setMessage('Check the highlighted fields and try again.');
      return;
    }

    const controller = new AbortController();
    request.current = controller;
    setPending(true);

    try {
      const { data } = await api.post(`/api/v1/user/${mode}`, payload, { signal: controller.signal });
      if (signup) {
        navigate('/login', { replace: true, state: { registeredUsername: payload.username } });
      } else {
        setSession({ token: data.token, user: data.user });
      }
    } catch (error) {
      if (controller.signal.aborted) return;

      const details = error.response?.data?.details;
      if (Array.isArray(details)) {
        const errors = {};
        for (const { field, message } of details) {
          const name = !signup && (field === 'email' || field === 'username') ? 'identifier' : field;
          errors[name] = message;
        }
        setFieldErrors(errors);
      }
      setMessage(apiErrorMessage(error, signup ? 'Could not create your account.' : 'Could not log in.'));
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }

  return (
    <div className="row justify-content-center">
      <div className="col-sm-10 col-md-8 col-lg-6 col-xl-5">
        <div className="card">
          <div className="card-body p-4">
            <h1 className="h2 mb-4">{signup ? 'Create an account' : 'Log in'}</h1>
            {registeredUsername && <p className="alert alert-success" role="status">Account created. Log in to continue.</p>}
            {message && <p className="alert alert-danger" role="alert">{message}</p>}
            <form noValidate onSubmit={submit} aria-busy={pending}>
              <fieldset disabled={pending}>
                {signup ? (
                  <>
                    <AuthField
                      name="username" label="Username" autoComplete="username"
                      help="Use 3–30 letters, numbers, or underscores."
                      value={fields.username} onChange={updateField} error={fieldErrors.username}
                    />
                    <AuthField
                      name="email" label="Email" type="email" autoComplete="email"
                      value={fields.email} onChange={updateField} error={fieldErrors.email}
                    />
                  </>
                ) : (
                  <AuthField
                    name="identifier" label="Username or email" autoComplete="username"
                    value={fields.identifier} onChange={updateField} error={fieldErrors.identifier}
                  />
                )}
                <AuthField
                  name="password" label="Password" type="password"
                  autoComplete={signup ? 'new-password' : 'current-password'}
                  help={signup ? 'Use at least 8 characters, including a letter and a number.' : undefined}
                  value={fields.password} onChange={updateField} error={fieldErrors.password}
                />
                <button className="btn btn-primary w-100" type="submit">
                  {signup
                    ? (pending ? 'Creating account…' : 'Sign up')
                    : (pending ? 'Logging in…' : 'Log in')}
                </button>
              </fieldset>
            </form>
            <p className="mt-3 mb-0">
              {signup ? 'Already have an account? ' : 'Need an account? '}
              <Link to={signup ? '/login' : '/signup'}>{signup ? 'Log in' : 'Sign up'}</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
