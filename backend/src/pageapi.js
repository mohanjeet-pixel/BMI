// API for the dashboard screens taken from the n8n page (frontend/public/n8n). Same request / answer formats as the n8n
// endpoints the page used, but served here from Google Sheets and Gemini directly. Nothing is read from n8n.
//   GET  /api/page-data  -> { data, team, dse, X, user, scr }   (page data, already cut to what the person may see)
//   POST /api/page-ai    -> same contract as /webhook/rto-forecast-ai: modes forecast | attack | dealer | plan | translate
//   POST /api/bmi-log    -> same contract as /webhook/bmi-log: op 'event' (page actions) and op 'history' (admins: view history)
//   POST /api/bmi-scr    -> working time from the page (active seconds), as the Apps Script web app did
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { cfg } from './config.js';
import { readRanges, cacheTime } from './sheets.js';
import { requireUser } from './auth.js';
import { buildPageData } from './pagedata.js';
import { getAllExtras, scopeExtras } from './sources.js';
import { buildPayload } from './data.js';
import { translateTexts, LANGS } from './translate.js';

export const pageApiRouter = express.Router();
const istStamp = ms => new Date(ms + 330 * 60000).toISOString().replace('T', ' ').slice(0, 19);
const istDay = ms => new Date(ms + 330 * 60000).toISOString().slice(0, 10);
const logFile = () => path.join(cfg.dataDir, 'viewlog.jsonl');
const timeFile = () => path.join(cfg.dataDir, 'worktime.jsonl');
const append = (f, ev) => { fs.mkdirSync(cfg.dataDir, { recursive: true }); fs.appendFileSync(f, JSON.stringify(ev) + '\n'); };
const readLines = f => { try { return fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean); } catch (e) { return []; } };
const device = ua => (/iPad|Tablet/i.test(ua || '') ? 'Tablet' : /Mobi|Android|iPhone/i.test(ua || '') ? 'Mobile' : 'Desktop');
const who = u => u.role === 'dealer' ? (u.dealer || u.name || '') : (u.name || '');

export function logEvent(req, action, detail) {
  append(logFile(), { t: Date.now(), e: req.user.email, n: who(req.user), a: String(action || '').slice(0, 60), d: String(detail || '').slice(0, 160), dv: device(req.get('user-agent')), r: req.user.role });
}

// working-time summary in the format of the n8n page (window.BMI_SCR): seconds today / 7 days, opens today / 7 days
function screenSummary(user) {
  const now = Date.now(), today = istDay(now), from7 = istDay(now - 6 * 86400000);
  const P = new Map();
  const person = (e, n, r, dl) => { let p = P.get(e); if (!p) { p = { e, n: n || '', r: r || '', dl: dl || '', tT: 0, t7: 0, oT: 0, o7: 0, lastMs: 0 }; P.set(e, p); } return p; };
  readLines(timeFile()).forEach(ev => {
    const d = istDay(ev.t); if (d < from7 || !ev.s) return;
    const p = person(ev.e, ev.n, ev.r, ev.dl); p.t7 += ev.s; if (d === today) p.tT += ev.s; if (ev.t > p.lastMs) p.lastMs = ev.t;
  });
  readLines(logFile()).forEach(ev => {
    if (ev.a !== 'Opened dashboard') return;
    const d = istDay(ev.t); if (d < from7) return;
    const p = person(ev.e, ev.n, ev.r, ''); p.o7++; if (d === today) p.oT++; if (ev.t > p.lastMs) p.lastMs = ev.t;
  });
  let rows = [...P.values()].map(p => ({ e: p.e, n: p.n, r: p.r, dl: p.dl, tT: p.tT, t7: p.t7, oT: p.oT, o7: p.o7, last: p.lastMs ? istStamp(p.lastMs).slice(0, 16) : '' }))
    .sort((a, b) => b.t7 - a.t7 || b.o7 - a.o7);
  if (!user.admin) {
    rows = rows.filter(r => r.e === user.email);
    if (!rows.length) rows = [{ e: user.email, n: who(user), r: user.role, dl: user.dealer || '', tT: 0, t7: 0, oT: 0, o7: 0, last: '' }];
  }
  return { at: istStamp(now).slice(0, 16), admin: !!user.admin, rows };
}

// all-India dealer totals without names, for the BULL score benchmark of territory and dealer pages (n8n 'Scope Rows' peers)
function peersOf(master, X) {
  const head = (master[0] || []).map(h => String(h || '').trim().toLowerCase());
  const iD = head.indexOf('dealer'), iY = head.indexOf('year'), iM = head.indexOf('month'), iQ = head.indexOf('qty'), iB = head.indexOf('bull sales qty');
  const MON = ['APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC', 'JAN', 'FEB', 'MAR'];
  const sq = s => String(s == null ? '' : s).toLowerCase().replace(/&/g, ' and ').replace(/\bm\s*\/\s*s\.?/g, ' ').replace(/[^a-z0-9]+/g, '');
  const nmT = s => String(s || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\b(m s|ms|pvt|private|ltd|limited|llp|and|the|co|company|firm|since|from|new|dealer)\b/g, ' ').replace(/\s+/g, ' ').trim().split(' ').filter(w => w.length > 1 && !/^\d/.test(w));
  const same = (a, b) => { if (sq(a) && sq(a) === sq(b)) return true; const x = nmT(a), y = nmT(b); if (!x.length || !y.length || x[0] !== y[0]) return false; return !(x.length > 1 && y.length > 1 && x[1] !== y[1]); };
  const peers = new Map();
  for (let i = 1; i < master.length; i++) {
    const r = master[i] || [];
    const dn = String(r[iD] == null ? '' : r[iD]).trim(), k = sq(dn);
    if (!k || k === 'open' || iY < 0 || iM < 0) continue;
    const fy = String(r[iY] || '').replace(/\s+/g, ''), m = MON.indexOf(String(r[iM] || '').trim().toUpperCase().slice(0, 3));
    if (!fy || m < 0) continue;
    let p = peers.get(k); if (!p) { p = { n: dn, fy: {} }; peers.set(k, p); }
    let a = p.fy[fy]; if (!a) { a = { b: new Array(12).fill(0), i: new Array(12).fill(0) }; p.fy[fy] = a; }
    a.b[m] += iB >= 0 ? Number(r[iB]) || 0 : 0; a.i[m] += Number(r[iQ]) || 0;
  }
  const tg = ((X.TGT || {}).dealers) || [];
  return [...peers.values()].map(p => {
    const t = tg.find(d => same(d[0], p.n));
    const o = {}; Object.keys(p.fy).forEach(fy => { o[fy] = [p.fy[fy].b, p.fy[fy].i]; });
    return { f: o, l: t ? t[4] : null };
  });
}

// DSE trained flags from CRM MASTER (n8n 'Score Card Update'): column whose heading has 'dse' and 'train', Yes / No
function dseTrained(crm, dse) {
  const low = v => (v == null ? '' : String(v)).replace(/\s+/g, ' ').trim().toLowerCase();
  const head = (crm[0] || []).map(low);
  const cS = head.indexOf('state'), cD = head.indexOf('district'), cDse = head.indexOf('dse');
  let cT = head.findIndex(h => h.includes('dse') && h.includes('train'));
  if (cT < 0) cT = head.findIndex(h => h.includes('train'));
  const flags = {};
  if (cT >= 0 && cS >= 0 && cD >= 0 && cDse >= 0) {
    for (let r = 1; r < crm.length; r++) {
      const v = crm[r]; if (!v) continue;
      const name = String(v[cDse] == null ? '' : v[cDse]).replace(/\(dist\.?:?\s*\d+\)/i, '').replace(/\s+/g, ' ').trim();
      const k = low(v[cS]) + '|' + low(v[cD]);
      if (!name || !(dse[k] || []).includes(name)) continue;
      const t = low(v[cT]);
      const f = /^(yes|y|trained|true|1|done|completed)$/.test(t) ? 1 : /^(no|n|not trained|false|0|pending|not done)$/.test(t) ? 0 : null;
      if (f === null) continue;
      const id = k + '|' + name;
      flags[id] = flags[id] === 1 ? 1 : f;
    }
  }
  return { col: cT >= 0, flags };
}

pageApiRouter.get('/page-data', requireUser, async (req, res) => {
  try {
    const u = req.user;
    const [master, crm] = await readRanges(cfg.marketingSheetId, [cfg.masterRange, cfg.crmRange], cfg.cacheMinutes * 60);
    const asOf = new Date(cacheTime(cfg.marketingSheetId, [cfg.masterRange, cfg.crmRange]) || Date.now());
    const P = buildPageData(master, crm, u, asOf);
    if (u.role !== 'admin' && !P.data.rowCount) return res.status(403).json({ error: 'norows', message: 'None of the districts mapped to you has data in the Master sheet yet.' });
    let X = {};
    try {
      const all = await getAllExtras();
      X = u.role === 'admin' ? all : scopeExtras(all, u, buildPayload(master, crm, u));
      if (u.role !== 'admin') X.BS_PEERS = peersOf(master, all);
    } catch (e) { console.error('page extras', e.message); }
    const E = (k, d) => X[k] || d;
    const SO = E('SO', { status: 'empty', rows: [], hasType: false });
    const isDealer = u.role === 'dealer';
    const bmi = {
      TGT: E('TGT', { rows: [], dealers: [], um: [], files: [] }), DP: E('DP', { ok: false, target: 90, err: 'DPMS sheet not readable: no rows' }),
      CPM: isDealer ? { ok: false, err: 'Not available in the dealer view' } : E('CPM', { ok: false, err: 'Cost per machine sheet not readable: no rows' }),
      ASPD: E('ASP', { rows: [], um: [], okT: false, okS: false }), SCD: dseTrained(crm, P.dse), GCSO: SO, SO,
      ACT: E('ACT', {}), DSM: E('DSM', {}), SVC: E('SVC', { ok: false, err: 'service sheet not readable: no data', d: {} }),
      DOD: E('DOD', { ok: false, err: 'DO data not readable: no rows', asOf: '', rows: [] }),
      LPD: E('LPD', { ok: false, err: 'Loss pool data not readable: no rows', asOf: '', month: '', rows: [] }),
      BS_PEERS: X.BS_PEERS || []
    };
    const label = u.territory ? u.territory.label : '';
    const banner = u.role === 'territory' ? 'Territory view · ' + label + ' · only the districts mapped to you in CRM MASTER are shown'
      : isDealer ? 'Dealer view · ' + (u.dealer || '') + ' · only your territory is shown' : '';
    logEvent(req, 'Opened dashboard', u.role === 'dealer' ? u.dealer : (label || 'All India'));
    res.set('Cache-Control', 'private, no-store');
    res.json({
      data: P.data, team: P.team, dse: P.dse, X: bmi,
      user: { email: u.email, name: u.name || (isDealer ? u.dealer : ''), signedIn: true, admin: !!u.admin, role: u.role, dealer: u.dealer || '', tok: 'session', banner, label },
      scr: screenSummary(u)
    });
  } catch (e) {
    console.error('page-data', e.message);
    res.status(500).json({ error: 'data', message: 'The data could not be read right now. Please try again in a minute.' });
  }
});

// ---------- AI (same prompts as the n8n workflow 'RTO Forecast AI (Gemini)') ----------
const P_FORECAST = 'You are a senior market analyst for Bull Machines, an Indian construction equipment manufacturer (backhoe loaders). You receive a JSON forecast summary of BULL registrations versus industry, produced by a statistical model. Write a concise briefing for sales leadership using ONLY the numbers in the data. Do not invent numbers, causes, dealer names or events. Label any reasoning that is not in the data as an assumption. Structure: 1) Outlook (2 sentences). 2) Where growth comes from (3 bullets). 3) Dealers and regions needing action (4 bullets with numbers). 4) Risks and data caveats (3 bullets). 5) Next 30-day actions (3 bullets). Use formal Indian English and Indian number format. No emojis, no tables, no markdown headings, maximum 260 words. State that figures are model estimates and quote the backtest error given in the data.';
const P_ATTACK = 'You are a senior sales strategist for Bull Machines, an Indian construction equipment manufacturer (backhoe loaders). You receive a JSON summary of BULL registrations versus industry (RTO registration data) for a selected period and geography. Write a practical attack plan to increase BULL sales over the next 30 to 90 days. Rules: use ONLY numbers present in the data. Never invent numbers, dealer names, RTOs, causes or events. Any reason or action that is not in the data must be worded as a recommendation or an assumption. Name specific dealers, RTOs, zones and states from the data and quote their numbers. Follow the definitions field in the data: unit figures are units missed (industry minus BULL); describe them as units missed and never as units below average share. Use these plain headings, each on its own line ending with a colon: Situation: (2 sentences). What the past data shows: (3 bullets on where BULL is gaining or losing share and against which rival). Next 30 days attack list: (5 bullets, each with the target, its number, the action to take and the units it could add where the data gives it). 60 to 90 day plays: (3 bullets). Rival response: (2 bullets using the rivals data). Timing: (1 bullet using nextMonthsLastYear to say when to push). Weekly tracking: (3 bullets with measurable targets taken from the data). Use formal Indian English and Indian number format. No emojis, no tables, no markdown symbols except a leading hyphen for bullets. Maximum 380 words.';
const P_DEALER = 'You are a senior sales strategist for Bull Machines, an Indian construction equipment manufacturer (backhoe loaders). You receive a JSON summary of one dealer territory: BULL registrations versus industry (RTO registration data) for the selected period, the same months last year, month-by-month figures, rivals and RTO-level rows with unitsToWin (defined in the data). Write insights for the dealer and the area sales team. Rules: use ONLY numbers present in the data. Never invent numbers, RTO names, people, causes or events. Any reason or action that is not in the data must be worded as a recommendation or an assumption. Name RTOs and rivals from the data and quote their numbers. unitsToWin is industry minus BULL; describe it as units to win and never as units below average share. Use these plain headings, each on its own line ending with a colon: Summary: (2 sentences comparing share and volume with last year and with bullAverageSharePctInDashboardSelection). Compared with last year: (3 bullets on months and RTOs where BULL gained or lost, with numbers). Where BULL is strong: (2 bullets). What to attack in the next 30 to 60 days: (5 bullets, each naming the RTO, its industry, BULL, share, the main rival, the action to take and unitsToWin; include white-space RTOs first if any). Rival watch: (2 bullets using the rivals data). Timing: (1 bullet using nextMonthsLastYear). Monthly targets: (3 measurable targets taken from the data). Use formal Indian English and Indian number format. No emojis, no tables, no markdown symbols except a leading hyphen for bullets. Maximum 350 words.';
const P_PLAN = 'You are a senior sales coach for Bull Machines, an Indian construction equipment manufacturer (backhoe loaders). You receive a JSON summary of one dealer: BULL registrations versus industry, RTO rows (industry, bull, share, lyShare = last year share, win = units to win, rival, type, outlet, dse), planning-sheet sales targets, DSE, activities, DPMS score, rivals and last year months. Write a practical action plan that the dealer principal can follow for the next 30, 60 and 90 days. Rules: use ONLY numbers present in the data. Never invent numbers, RTOs, people, prices, schemes, stock, events or causes. Where a value is null or missing, say that the data is not available. Any action or reason that is not in the data must be worded as a recommendation or an assumption. Follow the definitions and limits fields. Name RTOs and rivals from the data and quote their numbers. Meaning of win (units to win): it is industry minus BULL units in that RTO, that is, units sold by all other makes together. It is NOT the sales of the rival. Never say that the rival has, holds or leads with the win number; the rival field gives only the name of the main competitor. Meaning of type: Lost share = BULL sold there last year but has no sale in this period, so plan to win back those customers; White space = no BULL sale; Losing share = share below last year. Do not split the monthly target between RTOs, because the dashboard table already does that. Use these plain headings, each on its own line ending with a colon: Where you stand: (3 bullets covering target against sales, DSE, activities and DPMS). Days 1 to 30: (4 bullets, each naming the RTOs, their numbers and the action). Days 31 to 60: (3 bullets). Days 61 to 90: (3 bullets). People and activities: (2 bullets on DSE and activity plan). Check every week: (3 measurable points). Use formal and simple Indian English and Indian number format. No emojis, no tables, no markdown symbols except a leading hyphen for bullets. Maximum 400 words.';

const aiHits = new Map();
pageApiRouter.post('/page-ai', express.json({ limit: '300kb' }), requireUser, async (req, res) => {
  const b = req.body || {};
  if (b.mode === 'translate') {
    const lang = LANGS[b.lang] ? b.lang : 'hi';
    const texts = (Array.isArray(b.texts) ? b.texts : []).filter(t => typeof t === 'string' && t.trim() && t.length <= 600).slice(0, 150);
    if (!texts.length) return res.json({ ok: false, message: 'No text to translate' });
    try { return res.json({ ok: true, map: await translateTexts(lang, texts) }); } catch (e) { return res.json({ ok: false, message: 'Translation failed', detail: String(e.message).slice(0, 300) }); }
  }
  const raw = JSON.stringify(b);
  if (raw.length < 20 || raw.length > 20000) return res.status(400).json({ ok: false, message: 'Summary missing or too large' });
  if ((b.mode === 'attack' || !b.mode || b.mode === 'forecast') && req.user.role === 'dealer') return res.status(403).json({ ok: false, message: 'Not available in the dealer view' });
  const k = req.user.email, now = Date.now(), list = (aiHits.get(k) || []).filter(t => now - t < 60000);
  if (list.length >= 10) return res.status(429).json({ ok: false, message: 'Too many AI requests. Please wait a minute.' });
  list.push(now); aiHits.set(k, list);
  if (!cfg.geminiKey) return res.json({ ok: false, message: 'The AI service is not configured (GEMINI_API_KEY).' });
  const system = b.mode === 'plan' ? P_PLAN : b.mode === 'attack' ? P_ATTACK : b.mode === 'dealer' ? P_DEALER : P_FORECAST;
  try {
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(cfg.geminiModel) + ':generateContent';
    const r = await fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': cfg.geminiKey },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: system + '\n\nDATA (JSON):\n' + raw }] }], generationConfig: { temperature: 0.3, maxOutputTokens: 8000 } }),
      signal: AbortSignal.timeout(90000)
    });
    const j = await r.json();
    const cand = j && j.candidates && j.candidates[0];
    const text = ((cand && cand.content && cand.content.parts) || []).filter(p => !p.thought).map(p => p.text || '').join('').trim();
    if (!text || (cand && cand.finishReason === 'MAX_TOKENS')) return res.json({ ok: false, message: 'The AI service did not return a complete answer', detail: String(j.error ? j.error.message || j.error : cand ? 'finishReason ' + cand.finishReason : '').slice(0, 300) });
    logEvent(req, b.mode === 'plan' ? 'AI action plan' : b.mode === 'dealer' ? 'AI insights (dealer)' : b.mode === 'attack' ? 'AI attack plan' : 'AI forecast briefing', b.dealer || '');
    res.json({ ok: true, text, model: cfg.geminiModel });
  } catch (e) {
    console.error('page-ai', e.message);
    res.json({ ok: false, message: 'The AI service is not available right now.' });
  }
});

// ---------- view log (eye icon) ----------
pageApiRouter.post('/bmi-log', express.json({ limit: '10kb' }), requireUser, (req, res) => {
  const b = req.body || {};
  if (b.op === 'history') {
    if (!req.user.admin) return res.status(403).json({ ok: false, message: 'Only admins can see the view history.' });
    const time = readLines(timeFile()).filter(ev => ev.s).map(ev => ({ t: istStamp(ev.t), e: ev.e, n: ev.n || '', a: 'Time spent', d: String(ev.s), dv: ev.dv || '', s: 'Yes' }));
    const acts = readLines(logFile()).map(ev => ({ t: istStamp(ev.t), e: ev.e, n: ev.n || '', a: ev.a, d: ev.d || '', dv: ev.dv || '', s: 'Yes' }));
    const rows = acts.concat(time).sort((a, b2) => (a.t < b2.t ? 1 : -1)).slice(0, 5000);
    return res.json({ ok: true, rows });
  }
  if (b.action) logEvent(req, b.action, b.detail);
  res.json({ ok: true });
});

// ---------- working time (active seconds) ----------
pageApiRouter.post('/bmi-scr', express.text({ type: '*/*', limit: '2kb' }), requireUser, (req, res) => {
  let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b || '{}'); } catch (e) { b = {}; } }
  const s = Math.round(Number((b || {}).s) || 0);
  if (s > 0) append(timeFile(), { t: Date.now(), e: req.user.email, n: who(req.user), r: req.user.role, dl: req.user.dealer || '', dv: String((b || {}).dv || '').slice(0, 20), s: Math.min(s, 1800) });
  res.json({ ok: true });
});
