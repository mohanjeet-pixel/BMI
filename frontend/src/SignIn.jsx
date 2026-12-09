import { useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { addCss } from './n8nPage.js';

// Sign-in page: same design as the n8n sign-in page (markup and CSS taken from it, public/n8n/signin-*), wired to the Node API.
//  - Access code + email  -> POST /api/auth/code  (dealer codes from the 'Dealer user name' tab)
//  - Sign in with Google  -> Google returns an ID token to this page (#id_token=...), checked by POST /api/auth/google
//  - Demo mode (DEMO_MODE=true only): pick a sample user
export default function SignIn({ message, onSignedIn }) {
  const host = useRef(null);
  const [html, setHtml] = useState('');
  const [cfg, setCfg] = useState(null);
  const [demoEmail, setDemoEmail] = useState('admin@example.com');

  useEffect(() => {
    document.body.className = 'bmi-signin';
    document.getElementById('root').style.display = 'contents';
    Promise.all([addCss('/n8n/css/signin.css', 'signin-css'), fetch('/n8n/signin-body.html').then(r => r.text())]).then(([, h]) => setHtml(h));
    api.config().then(setCfg).catch(() => setCfg({ googleClientId: '', demo: false }));
    return () => { const l = document.getElementById('signin-css'); if (l) l.remove(); document.getElementById('root').style.display = ''; };
  }, []);

  useEffect(() => {
    if (!html || !host.current || !cfg) return;
    const root = host.current;
    const E = root.querySelector('#e');
    const say = t => { if (E) E.textContent = t; };
    if (message) say(message);
    const EM = root.querySelector('#em');
    try { EM.value = localStorage.getItem('bmiEm') || ''; } catch (x) { /* ignore */ }
    root.querySelector('#cf').onsubmit = ev => {
      ev.preventDefault();
      const code = root.querySelector('#code').value.trim(), em = EM.value.trim();
      if (!code || !em) return;
      try { localStorage.setItem('bmiEm', em); } catch (x) { /* ignore */ }
      say('Checking…');
      api.code(code, em).then(onSignedIn).catch(e => say(e.message));
    };
    // Google: ID token comes back in the address (#id_token=...)
    const hp = new URLSearchParams((location.hash || '').slice(1));
    if (hp.get('id_token')) {
      say('Confirming your sign-in…');
      history.replaceState(null, '', location.pathname + location.search);
      api.google(hp.get('id_token')).then(onSignedIn).catch(e => say(e.message));
    } else if (hp.get('error')) say('Google sign-in error: ' + hp.get('error') + '. Please try again or contact Bull IT.');
    root.querySelector('#rb').onclick = e => {
      e.preventDefault();
      if (!cfg.googleClientId) { say('Google sign-in is not configured on this server (GOOGLE_CLIENT_ID).'); return; }
      const nonce = Math.random().toString(36).slice(2) + Date.now().toString(36);
      const q = new URLSearchParams({ client_id: cfg.googleClientId, redirect_uri: location.origin + '/', response_type: 'id_token', scope: 'openid email profile', nonce, prompt: 'select_account' });
      location.href = 'https://accounts.google.com/o/oauth2/v2/auth?' + q.toString();
    };
  }, [html, cfg]);

  return (
    <>
      <div ref={host} style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: html }} />
      {cfg && cfg.demo && (
        <form className="bmi-demo" onSubmit={e => { e.preventDefault(); api.demo(demoEmail).then(onSignedIn).catch(x => alert(x.message)); }}>
          <b>Demo mode (local testing only)</b>
          <select value={demoEmail} onChange={e => setDemoEmail(e.target.value)}>
            {['admin@example.com', 'gm.north@example.com', 'gm.south@example.com', 'sh.tamilnadu@example.com', 'aam.uttarpradesh@example.com', 'tm1@example.com', 'someone@bullmachine.com'].map(x => <option key={x}>{x}</option>)}
          </select>
          <button>Sign in as this user</button>
          <span>Dealer: access code DEALER1 with any email</span>
        </form>
      )}
    </>
  );
}
