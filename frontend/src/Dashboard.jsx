import { useEffect, useRef, useState } from 'react';
import { mountDashboard } from './n8nPage.js';

// Dashboard: loads the person's data from the Node API and starts the dashboard screens (same screens as the n8n page).
export default function Dashboard({ onSignOut }) {
  const [err, setErr] = useState('');
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    mountDashboard(onSignOut, e => setErr(e.message || 'The dashboard could not be loaded.'));
  }, []);
  if (err) return (
    <div className="cover">
      <div className="msg-card">
        <b>BULL Market Intelligence</b>
        <p>{err}</p>
        <button onClick={() => location.reload()}>Try again</button> <button onClick={onSignOut}>Sign out / switch user</button>
      </div>
    </div>
  );
  return <div className="cover">BULL Market Intelligence · loading…</div>;
}
