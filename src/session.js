const storageKey = 'assignment2.session';
const listeners = new Set();
let session = readSession();

function readSession() {
  const saved = localStorage.getItem(storageKey);
  if (saved === null) return null;

  try {
    const parsed = JSON.parse(saved);
    if (typeof parsed?.token === 'string' && parsed.token && typeof parsed.user?.username === 'string') {
      return parsed;
    }
  } catch {
    localStorage.removeItem(storageKey);
    return null;
  }

  localStorage.removeItem(storageKey);
  return null;
}

export function getSession() {
  return session;
}

export function subscribeToSession(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setSession(nextSession) {
  if (nextSession) {
    localStorage.setItem(storageKey, JSON.stringify(nextSession));
  } else {
    localStorage.removeItem(storageKey);
  }

  session = nextSession;
  for (const listener of listeners) listener();
}
