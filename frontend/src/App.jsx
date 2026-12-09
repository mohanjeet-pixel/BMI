import { useEffect, useState } from 'react';
import { api } from './api.js';
import SignIn from './SignIn.jsx';
import Dashboard from './Dashboard.jsx';

// Gate: shows the sign-in page until /api/me answers with a user, then the dashboard.
export default function App() {
  const [state, setState] = useState({ loading: true, user: null, message: '' });
  const check = () => api.me()
    .then(user => setState({ loading: false, user, message: '' }))
    .catch(e => setState({ loading: false, user: null, message: e.status === 401 ? '' : e.message }));
  useEffect(() => { check(); }, []);
  // sign out always reloads the page, so the dashboard code and its data are gone from the browser
  const signOut = () => api.logout().finally(() => { location.href = '/'; });
  if (state.loading) return <div className="cover">BULL Market Intelligence</div>;
  if (!state.user) return <SignIn message={state.message} onSignedIn={() => location.reload()} />;
  return <Dashboard user={state.user} onSignOut={signOut} />;
}
