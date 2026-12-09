// Small fetch helpers. The session is an HttpOnly cookie, so requests just include credentials.
async function call(method, url, body) {
  const r = await fetch(url, {
    method,
    credentials: 'include',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined
  });
  let data = null;
  try { data = await r.json(); } catch (e) { data = null; }
  if (!r.ok) {
    const err = new Error((data && data.message) || 'Request failed (' + r.status + ')');
    err.status = r.status; err.code = data && data.error;
    throw err;
  }
  return data;
}

export const api = {
  config: () => call('GET', '/api/config'),
  me: () => call('GET', '/api/me'),
  google: credential => call('POST', '/api/auth/google', { credential }),
  code: (code, email) => call('POST', '/api/auth/code', { code, email }),
  demo: email => call('POST', '/api/auth/demo', { email }),
  logout: () => call('POST', '/api/auth/logout', {}),
  dashboard: () => call('GET', '/api/dashboard'),
  refresh: () => call('POST', '/api/dashboard/refresh', {}),
  translate: (lang, texts) => call('POST', '/api/translate', { lang, texts }),
  worktime: () => call('GET', '/api/worktime/summary')
};

// Working-time events; sendBeacon still works while the tab is closing.
export function sendWorktime(payload) {
  const body = JSON.stringify(payload);
  if (navigator.sendBeacon && navigator.sendBeacon('/api/worktime', new Blob([body], { type: 'text/plain' }))) return;
  fetch('/api/worktime', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'text/plain' }, body, keepalive: true }).catch(() => {});
}
