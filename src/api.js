import axios, { isAxiosError } from 'axios';
import { getSession, setSession } from './session.js';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8090',
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const session = config.requiresAuth ? getSession() : null;
  if (session) {
    config.headers.set('Authorization', `Bearer ${session.token}`);
    config.authSession = session;
  }
  return config;
});

api.interceptors.response.use(undefined, (error) => {
  const requestSession = error.config?.authSession;
  if (error.response?.status === 401 && requestSession && requestSession === getSession()) {
    setSession(null);
  }
  return Promise.reject(error);
});

export function apiErrorMessage(error, fallback) {
  if (isAxiosError(error) && !error.response) {
    if (error.code === 'ECONNABORTED') return 'The request timed out. Please try again.';
    return 'Could not reach the server. Check your connection and try again.';
  }

  const { status, data } = error.response ?? {};
  if (status < 500 && typeof data?.error === 'string') return data.error;
  return fallback;
}
