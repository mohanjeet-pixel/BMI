// Loads the dashboard screens taken from the n8n page (public/n8n, made by the extractor from the live n8n v50 page).
// The page code expects its data in <script type="application/json"> blocks (__data, __team, __dse) and in window.__BMI,
// window.BMI_USER and window.BMI_SCR; all of it comes from the Node API (/api/page-data), read from Google Sheets.
let manifestP = null;
const manifest = () => (manifestP = manifestP || fetch('/n8n/manifest.json').then(r => r.json()));

export function addCss(href, id) {
  return new Promise(resolve => {
    if (document.getElementById(id)) return resolve();
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = href; l.id = id;
    l.onload = l.onerror = () => resolve();
    document.head.appendChild(l);
  });
}

function addScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src; s.async = false;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('could not load ' + src));
    document.body.appendChild(s);
  });
}

function addJson(id, obj) {
  const s = document.createElement('script');
  s.type = 'application/json'; s.id = id;
  s.textContent = JSON.stringify(obj).replace(/</g, '\\u003c');
  document.body.appendChild(s);
}

// Links of the n8n page (?logout=1, ?signin=1, the Refresh button href="?") are handled by the app.
function wireLinks(onSignOut) {
  document.addEventListener('click', e => {
    const all = e.target.closest && e.target.closest('[data-bmi-alldist]');
    if (all) { if (window.__bmiAllDist) window.__bmiAllDist(); return; }
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    const href = a.getAttribute('href') || '';
    if (/[?&]logout=1/.test(href) || /[?&]signin=1/.test(href)) { e.preventDefault(); onSignOut(); return; }
    if (a.id === 'refresh' || href === '?' || /[?&]refresh=1/.test(href)) {
      e.preventDefault();
      fetch('/api/dashboard/refresh', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: '{}' })
        .finally(() => location.reload());
    }
  }, true);
}

export async function mountDashboard(onSignOut, onError) {
  const [M, res] = await Promise.all([
    manifest(),
    fetch('/api/page-data', { credentials: 'include' }).then(async r => {
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { const e = new Error(j.message || 'The data could not be read right now.'); e.status = r.status; throw e; }
      return j;
    })
  ]).catch(e => { onError(e); return []; });
  if (!res) return;
  const V = M[res.user.role === 'dealer' ? 'dealer' : 'staff'];
  window.__BMI = res.X;
  window.BMI_USER = res.user;
  window.BMI_SCR = res.scr;
  await addCss(V.css, 'n8n-css');
  // the page markup goes straight into <body>, as on the n8n page (its CSS styles body children)
  const html = await fetch(V.body).then(r => r.text());
  const m = /class="([^"]*)"/.exec(V.bodyAttr || '');
  document.body.className = m ? m[1] : '';
  document.getElementById('root').style.display = 'none';
  document.body.insertAdjacentHTML('beforeend', html);
  addJson('__data', res.data);
  addJson('__team', res.team);
  addJson('__dse', res.dse);
  wireLinks(onSignOut);
  for (const s of V.js) {
    try { await addScript(s.src || s.file); } catch (e) { console.error(e.message); }
  }
}
