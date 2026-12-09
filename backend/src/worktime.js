// Working time: the page sends active seconds (tab visible and the person moved / clicked / typed / scrolled in the last
// 5 minutes). Stored as one JSON line per event in DATA_DIR/worktime.jsonl. Admins see everybody; others only themselves.
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { cfg } from './config.js';
import { requireUser } from './auth.js';

const file = () => path.join(cfg.dataDir, 'worktime.jsonl');
const istDay = ms => new Date(ms + 330 * 60000).toISOString().slice(0, 10);

function append(ev) {
  fs.mkdirSync(cfg.dataDir, { recursive: true });
  fs.appendFileSync(file(), JSON.stringify(ev) + '\n');
}

export const worktimeRouter = express.Router();

// body: { seconds } (active seconds since the last send), { open: true } when the page is opened, or { action, detail }
// for page actions (tab opened, dealer opened, AI used). Admins see these as the view history.
// Sent with navigator.sendBeacon, so the body may arrive as text.
worktimeRouter.post('/worktime', express.text({ type: '*/*', limit: '2kb' }), requireUser, (req, res) => {
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b || '{}'); } catch (e) { b = {}; } }
  b = b || {};
  const now = Date.now();
  if (b.open) append({ t: now, e: req.user.email, n: req.user.name || req.user.dealer || '', r: req.user.role, open: 1 });
  if (b.action) append({ t: now, e: req.user.email, n: req.user.name || req.user.dealer || '', r: req.user.role, a: String(b.action).slice(0, 60), d: String(b.detail || '').slice(0, 120) });
  const s = Math.round(Number(b.seconds) || 0);
  if (s > 0) append({ t: now, e: req.user.email, n: req.user.name || req.user.dealer || '', r: req.user.role, s: Math.min(s, 1800) });
  res.json({ ok: true });
});

worktimeRouter.get('/worktime/summary', requireUser, (req, res) => {
  const now = Date.now(), today = istDay(now), from7 = now - 7 * 86400000;
  const per = new Map();
  const events = [];
  let lines = [];
  try { lines = fs.readFileSync(file(), 'utf8').split('\n'); } catch (e) { lines = []; }
  for (const l of lines) {
    if (!l) continue;
    let ev; try { ev = JSON.parse(l); } catch (e) { continue; }
    if (ev.t < from7) continue;
    if (!req.user.admin && ev.e !== req.user.email) continue;
    if (req.user.admin && (ev.open || ev.a)) events.push({ t: ev.t, email: ev.e, name: ev.n || '', role: ev.r || '', action: ev.open ? 'Opened dashboard' : ev.a, detail: ev.d || '' });
    let p = per.get(ev.e); if (!p) { p = { email: ev.e, name: ev.n || '', role: ev.r || '', secToday: 0, sec7: 0, opensToday: 0, opens7: 0 }; per.set(ev.e, p); }
    const isToday = istDay(ev.t) === today;
    if (ev.s) { p.sec7 += ev.s; if (isToday) p.secToday += ev.s; }
    if (ev.open) { p.opens7++; if (isToday) p.opensToday++; }
  }
  const rows = [...per.values()].map(p => ({ ...p, minToday: Math.round(p.secToday / 60), min7: Math.round(p.sec7 / 60) }))
    .sort((a, b) => b.min7 - a.min7);
  res.json({
    admin: !!req.user.admin,
    minToday: rows.reduce((a, r) => a + r.minToday, 0),
    min7: rows.reduce((a, r) => a + r.min7, 0),
    rows: req.user.admin ? rows : rows.slice(0, 1),
    events: req.user.admin ? events.slice(-300).reverse() : []
  });
});
