import { api } from './api.js';

export const employeesEndpoint = '/api/v1/emp/employees';

export function employeeEndpoint(id) {
  return `${employeesEndpoint}/${encodeURIComponent(id)}`;
}

export function joiningDate(value) {
  return value?.slice(0, 10) ?? '';
}

export function profilePictureUrl(path) {
  if (!path?.startsWith('/uploads/')) return undefined;

  const apiOrigin = new URL(api.defaults.baseURL, window.location.origin).origin;
  return new URL(path, apiOrigin).href;
}
