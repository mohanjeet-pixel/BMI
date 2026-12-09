// Run with: npm test   (uses DEMO_MODE sample data; no Google access needed)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.DEMO_MODE = 'true';
process.env.DATA_DIR = './data-test';
const { app } = await import('../src/server.js');
let server, base;

before(async () => { server = app.listen(0); await new Promise(r => server.once('listening', r)); base = 'http://localhost:' + server.address().port; });
after(() => server.close());

async function signIn(path, body) {
  const r = await fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const cookie = (r.headers.get('set-cookie') || '').split(';')[0];
  return { status: r.status, cookie, body: await r.json() };
}
const get = (path, cookie) => fetch(base + path, { headers: cookie ? { cookie } : {} });
async function dashboard(email) {
  const s = await signIn('/api/auth/demo', { email });
  assert.equal(s.status, 200, email + ' should sign in');
  const r = await get('/api/dashboard', s.cookie);
  assert.equal(r.status, 200);
  return r.json();
}
const zonesOf = d => new Set(d.rows.map(r => d.dims.zone[r[12]]));
const statesOf = d => new Set(d.rows.map(r => d.dims.state[r[0]]));

test('no session -> 401', async () => { assert.equal((await get('/api/dashboard')).status, 401); });

test('admin (Admin column of Mail Id tab) sees all India', async () => {
  const d = await dashboard('admin@example.com');
  assert.deepEqual([...zonesOf(d)].sort(), ['North', 'South']);
  assert.equal(d.user.role, 'admin');
});

test('GM North sees only North', async () => {
  const d = await dashboard('gm.north@example.com');
  assert.deepEqual([...zonesOf(d)], ['North']);
});

test('GM South sees only South', async () => {
  const d = await dashboard('gm.south@example.com');
  assert.deepEqual([...zonesOf(d)], ['South']);
});

test('SH sees only own state', async () => {
  const d = await dashboard('sh.tamilnadu@example.com');
  assert.deepEqual([...statesOf(d)], ['Tamil Nadu']);
});

test('TM sees only mapped districts', async () => {
  const d = await dashboard('tm1@example.com');
  assert.deepEqual([...new Set(d.rows.map(r => d.dims.district[r[2]]))], ['Agra']);
});

test('unmapped staff refused with message', async () => {
  const s = await signIn('/api/auth/demo', { email: 'someone@bullmachine.com' });
  assert.equal(s.status, 403);
  assert.equal(s.body.error, 'notmapped');
});

test('dealer code sees only its own dealer, no TM / AAM names', async () => {
  const s = await signIn('/api/auth/code', { code: 'dealer1', email: 'owner@dealer.example.com' });
  assert.equal(s.status, 200);
  const d = await (await get('/api/dashboard', s.cookie)).json();
  assert.equal(new Set(d.rows.map(r => d.dims.dealer[r[10]])).size, 1);
  assert.ok(d.dims.tm.every(x => x === '—'));
});

test('wrong dealer code refused', async () => {
  const s = await signIn('/api/auth/code', { code: 'nope', email: 'a@b.com' });
  assert.equal(s.status, 403);
});

test('working time: TM sees only own minutes, admin sees everybody', async () => {
  const tm = await signIn('/api/auth/demo', { email: 'tm1@example.com' });
  await fetch(base + '/api/worktime', { method: 'POST', headers: { cookie: tm.cookie, 'Content-Type': 'text/plain' }, body: JSON.stringify({ seconds: 600, open: true }) });
  const own = await (await get('/api/worktime/summary', tm.cookie)).json();
  assert.equal(own.rows.length, 1);
  assert.ok(own.minToday >= 10);
  const ad = await signIn('/api/auth/demo', { email: 'admin@example.com' });
  const all = await (await get('/api/worktime/summary', ad.cookie)).json();
  assert.equal(all.admin, true);
});

test('translate without Gemini key returns empty map', async () => {
  const s = await signIn('/api/auth/demo', { email: 'admin@example.com' });
  const r = await fetch(base + '/api/translate', { method: 'POST', headers: { cookie: s.cookie, 'Content-Type': 'application/json' }, body: JSON.stringify({ lang: 'ta', texts: ['Market share'] }) });
  assert.equal(r.status, 200);
});

// ---------- Parts 2-4 data (targets, DPMS, ASP, cost, service, showrooms, DO, loss pool) is cut per person ----------
async function extras(path, body) {
  const s = await signIn(path, body);
  const r = await get('/api/extras', s.cookie);
  assert.equal(r.status, 200);
  return r.json();
}
const SOUTH = ['Tamil Nadu', 'Karnataka'];

test('extras: GM North gets no South data anywhere', async () => {
  const x = await extras('/api/auth/demo', { email: 'gm.north@example.com' });
  const all = JSON.stringify(x);
  SOUTH.forEach(st => assert.ok(!all.includes(st), 'South state leaked: ' + st));
  assert.ok(x.TGT.rows.length > 0 && x.ASP.rows.length > 0 && Object.keys(x.DP.d).length > 0);
});

test('extras: admin gets both zones', async () => {
  const x = await extras('/api/auth/demo', { email: 'admin@example.com' });
  const all = JSON.stringify(x);
  assert.ok(all.includes('Tamil Nadu') && all.includes('Rajasthan'));
});

test('extras: dealer gets only own dealer, no cost per machine', async () => {
  const x = await extras('/api/auth/code', { code: 'DEALER1', email: 'owner@dealer.example.com' });
  assert.equal(x.CPM.ok, false);
  assert.ok(Object.keys(x.DP.d).length === 1 && Object.keys(x.SVC.d).length === 1);
  assert.ok(new Set(x.DOD.rows.map(r => r[0])).size === 1);
  assert.ok(x.TGT.dealers.length === 1);
});

test('ai: dealers may not use attack / forecast modes', async () => {
  const s = await signIn('/api/auth/code', { code: 'DEALER1', email: 'owner@dealer.example.com' });
  const r = await fetch(base + '/api/ai', { method: 'POST', headers: { cookie: s.cookie, 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'attack', data: { a: 'xxxxxxxxxxxxxxxxxxxxxxxx' } }) });
  assert.equal(r.status, 403);
});

// ---------- n8n-design page API (/api/page-data, /api/page-ai, /api/bmi-log, /api/bmi-scr) ----------
async function pageData(emailOrCode) {
  const s = emailOrCode.startsWith('DEALER')
    ? await signIn('/api/auth/code', { code: emailOrCode, email: 'owner@example.com' })
    : await signIn('/api/auth/demo', { email: emailOrCode });
  assert.equal(s.status, 200);
  const r = await get('/api/page-data', s.cookie);
  assert.equal(r.status, 200);
  return { cookie: s.cookie, p: await r.json() };
}
const pageZones = p => { const z = new Set(); for (let i = 0; i < p.data.rows.length; i += 11) z.add(p.data.dims.zone[p.data.rows[i + 10]]); return z; };

test('page-data: n8n format (11 numbers per row, TM / AAM in team)', async () => {
  const { p } = await pageData('admin@example.com');
  assert.equal(p.data.rows.length % 11, 0);
  assert.equal(p.team.team.length, (p.data.rows.length / 11) * 2);
  assert.ok(p.X.TGT && p.X.DP && p.X.SVC && p.X.DOD && p.X.LPD && p.X.SCD && p.X.GCSO);
  assert.deepEqual([...pageZones(p)].sort(), ['North', 'South']);
  assert.equal(p.user.admin, true);
});

test('page-data: GM North gets no South rows, dealers or extra data', async () => {
  const { p } = await pageData('gm.north@example.com');
  assert.deepEqual([...pageZones(p)], ['North']);
  const south = ['Deccan Demo Earthmovers', 'Everest Demo Earthmovers'];
  const txt = JSON.stringify({ ...p.X, BS_PEERS: [] }) + JSON.stringify(p.data.dims.dealer);
  south.forEach(n => assert.ok(!txt.includes(n), 'leaked ' + n));
  assert.ok(Array.isArray(p.X.BS_PEERS) && p.X.BS_PEERS.length > 0, 'benchmark peers without names');
  assert.ok(!JSON.stringify(p.X.BS_PEERS).includes('Demo'), 'peers carry no names');
  assert.match(p.user.banner, /^Territory view/);
});

test('page-data: dealer gets only own dealer, no cost per machine; AI attack refused', async () => {
  const { p, cookie } = await pageData('DEALER1');
  assert.deepEqual(p.data.dims.dealer, ['Agni Demo Earthmovers']);
  assert.equal(p.X.CPM.ok, false);
  assert.equal(p.user.role, 'dealer');
  const r = await fetch(base + '/api/page-ai', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ mode: 'attack', x: 'some summary data here' }) });
  assert.equal(r.status, 403);
});

test('view history: admins only; working time counted', async () => {
  const tm = await pageData('tm1@example.com');
  const h1 = await fetch(base + '/api/bmi-log', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie: tm.cookie }, body: JSON.stringify({ op: 'history' }) });
  assert.equal(h1.status, 403);
  await fetch(base + '/api/bmi-scr', { method: 'POST', headers: { 'Content-Type': 'text/plain', cookie: tm.cookie }, body: JSON.stringify({ k: 'session', s: 120, dv: 'Desktop' }) });
  const ad = await pageData('admin@example.com');
  const h2 = await fetch(base + '/api/bmi-log', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie: ad.cookie }, body: JSON.stringify({ op: 'history' }) });
  const j = await h2.json();
  assert.equal(j.ok, true);
  assert.ok(j.rows.some(r => r.e === 'tm1@example.com' && r.a === 'Time spent' && r.d === '120'));
  assert.ok(ad.p.scr.rows.some(r => r.e === 'tm1@example.com' && r.tT >= 120));
});
