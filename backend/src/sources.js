// Parts 2-4 data: targets / knowingly lost (MRM planning sheets), activity and DSE plan, ASP, DPMS, cost per machine,
// service, showrooms, DO outstanding and loss pool. Read from the same sheets as the n8n dashboard, parsed with the ported
// n8n code (src/ported), cached, and cut to what the signed-in person may see (same rules as Dealer / Territory Scope).
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cfg } from './config.js';
import { readRanges, cached, sheetTitles, sheetGrid, sheetBook } from './sheets.js';
import { requireUser } from './auth.js';
import { buildPayload } from './data.js';
import { sq } from './access.js';
import { tgtBuild, GEO, AL } from './ported/targets.js';
import { aspBuild } from './ported/asp.js';
import { buildDpms } from './ported/dpms.js';
import { buildCost } from './ported/cost.js';
import { buildService } from './ported/service.js';
import { buildDo } from './ported/do.js';
import { buildLossPool } from './ported/losspool.js';
import { buildDoJson } from './ported/do_source.js';
import { buildLossPoolJson } from './ported/losspool_source.js';
import { buildActDse, buildShowrooms } from './ported/actdse.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(here, '..');
let SRC = {};
try { SRC = JSON.parse(fs.readFileSync(path.join(ROOT, 'sources.json'), 'utf8')); } catch (e) { SRC = {}; }
const TTL = () => cfg.cacheMinutes * 60;
const safe = async (label, fn, fallback) => { try { return await fn(); } catch (e) { console.error('source', label, e.message); return { ...fallback, err: e.message }; } };


// ---------- build everything once per cache period (all India) ----------
async function buildAll() {
  if (cfg.demo) {
    const f = path.join(ROOT, 'demo', 'extras.json');
    return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
  }
  const [master] = await readRanges(cfg.marketingSheetId, [cfg.masterRange, cfg.crmRange], TTL());
  const X = {};

  // targets, knowingly lost, activity and DSE plan (state MRM planning sheets)
  const targetItems = await safe('targets', async () => {
    const files = SRC.targetFiles || [];
    return Promise.all(files.map(([id, name]) => cached('tgt|' + id, TTL(), async () => {
      try {
        const t = await sheetTitles(id);
        const tabs = t.tabs.filter(x => /^\s*planning sheet/i.test(x) && !/summary/i.test(x));
        const vals = tabs.length ? await readRanges(id, tabs.map(x => "'" + x.replace(/'/g, "''") + "'"), TTL()) : [];
        return { title: t.title || name, valueRanges: vals.map((v, i) => ({ range: tabs[i], values: v })) };
      } catch (e) { console.error('target file', name, e.message); return { title: name, valueRanges: [] }; }
    })));
  }, []);
  const tg = tgtBuild(Array.isArray(targetItems) ? targetItems : [], GEO, AL);
  X.TGT = { rows: tg.rows.map(x => [x[0], x[1], x[2], x[3]]), dealers: tg.dealers.map(d => [d.name, d.st, d.d, d.t, d.l]), um: tg.unmatched, files: tg.files };
  const ad = buildActDse(Array.isArray(targetItems) ? targetItems : [], X.TGT);
  X.ACT = ad.ACT; X.DSM = ad.DSM;

  // ASP / Bull associates
  X.ASP = await safe('asp', async () => {
    const track = SRC.aspTrackingSheetId ? await cached('asp-grid', TTL(), () => sheetGrid(SRC.aspTrackingSheetId)) : {};
    const [south] = SRC.aspSouthSheetId ? await readRanges(SRC.aspSouthSheetId, [SRC.aspSouthRange || 'A1:Z'], TTL(), 'FORMATTED_VALUE') : [[]];
    const r = aspBuild(track, { values: south }, GEO);
    return { rows: r.rows.map(x => [x.st, x.d, x.shop, x.dealer, x.status, x.cat, x.who || '', x.note || '']), um: r.unmatched.map(x => [x.st, x.raw, x.dealer, x.shop]), okT: Array.isArray(track.sheets), okS: south.length > 0 };
  }, { rows: [], um: [] });

  X.DP = await safe('dpms', async () => {
    const [v] = await readRanges(SRC.dpmsSheetId, [SRC.dpmsRange], TTL(), 'FORMATTED_VALUE');
    return buildDpms({ master, input: { values: v } });
  }, { ok: false });

  X.CPM = await safe('cost', async () => {
    const [v] = await readRanges(SRC.costSheetId, [SRC.costRange], TTL(), 'FORMATTED_VALUE');
    return buildCost({ master, input: { values: v } });
  }, { ok: false });

  X.SVC = await safe('service', async () => {
    const vr = await readRanges(SRC.serviceSheetId, SRC.serviceRanges, TTL());
    return buildService({ master, input: { valueRanges: vr.map(values => ({ values })) } });
  }, { ok: false, d: {} });

  X.SO = await safe('showroom', async () => {
    const [v] = await readRanges(SRC.showroomSheetId, [SRC.showroomRange || 'A1:H'], TTL(), 'FORMATTED_VALUE');
    return buildShowrooms(v);
  }, { status: 'error', rows: [] });

  // DO outstanding and loss pool: read straight from their Google Sheets (no n8n)
  X.DOD = await safe('do', async () => {
    if (!SRC.doSheetId) throw new Error('doSheetId not set in sources.json');
    const json = await cached('do-json', TTL(), async () => {
      const [book, cust, fin] = await Promise.all([
        sheetBook(SRC.doSheetId),
        SRC.doCustomerSheetId ? sheetGrid(SRC.doCustomerSheetId).catch(() => null) : null,
        readRanges(SRC.doSheetId, ['finance_approvals!A1:H'], TTL(), 'FORMATTED_VALUE').then(v => v[0]).catch(() => [])
      ]);
      return buildDoJson(book, cust, fin);
    });
    return buildDo({ master, input: json });
  }, { ok: false, rows: [] });
  X.LPD = await safe('losspool', async () => {
    if (!SRC.lossPoolSheetId) throw new Error('lossPoolSheetId not set in sources.json');
    const json = await cached('lp-json', TTL(), async () => buildLossPoolJson(await sheetBook(SRC.lossPoolSheetId)));
    return buildLossPool({ master, input: json });
  }, { ok: false, rows: [] });
  return X;
}

const getAll = () => cached('extras-all', TTL(), buildAll);
export const getAllExtras = getAll;

// ---------- cut to the signed-in person (ported Dealer Scope / Territory Scope / Territory Final Scope) ----------
const nmT = s => String(s || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\b(m s|ms|pvt|private|ltd|limited|llp|and|the|co|company|firm|since|from|new|dealer)\b/g, ' ').replace(/\s+/g, ' ').trim().split(' ').filter(w => w.length > 1 && !/^\d/.test(w));
export const sameDealer = (a, b) => { if (sq(a) && sq(a) === sq(b)) return true; const x = nmT(a), y = nmT(b); if (!x.length || !y.length || x[0] !== y[0]) return false; return !(x.length > 1 && y.length > 1 && x[1] !== y[1]); };

export function scopeExtras(X, user, P) {
  if (user.role === 'admin') return X;
  const C = { state: 0, district: 2, dealer: 10, zone: 12 };
  const states = new Set(), dists = new Set(), dealers = new Set(), zones = new Set();
  P.rows.forEach(r => {
    const st = P.dims.state[r[C.state]], di = P.dims.district[r[C.district]];
    states.add(sq(st)); dists.add(sq(st) + '|' + sq(di));
    const dl = P.dims.dealer[r[C.dealer]]; if (dl && dl !== '—' && !/^open$/i.test(dl)) dealers.add(dl);
    const z = P.dims.zone[r[C.zone]]; if (z && z !== '—') zones.add(sq(z));
  });
  const DL = user.role === 'dealer' ? [user.dealer] : [...dealers];
  // exact match for sources already keyed by the Master dealer name (DPMS, service, DO, loss pool);
  // fuzzy match (sheet spellings) only for targets and showrooms, and only inside the person's own states
  const exact = new Set(DL.map(sq));
  const isMine = n => !!n && exact.has(sq(n));
  const inDealers = (n, st) => !!n && (st == null || states.has(sq(st))) && DL.some(d => sameDealer(d, n));
  const inDist = (st, d) => {
    const s = sq(st), k = s + '|' + sq(d);
    if (dists.has(k)) return true;
    if (!states.has(s)) return false;
    const z = sq(d);
    for (const x of dists) { const p = x.split('|'); if (p[0] !== s) continue; if (z.length > 5 && p[1].length > 5 && (z.includes(p[1]) || p[1].includes(z))) return true; }
    return false;
  };
  const out = {};
  const T = X.TGT || { rows: [], dealers: [] };
  const myD = (T.dealers || []).filter(d => inDealers(d[0], d[1] || null) && (!d[1] || states.has(sq(d[1]))));
  const extra = new Set(); if (user.role === 'dealer') myD.forEach(d => (d[2] || []).forEach(x => extra.add(sq(d[1]) + '|' + sq(x))));
  out.TGT = { rows: (T.rows || []).filter(r => inDist(r[0], r[1]) || extra.has(sq(r[0]) + '|' + sq(r[1]))), dealers: myD, um: [], files: [] };
  const keepKeys = new Set(myD.map(d => d[0] + '|' + (d[3] || []).join(',')));
  out.ACT = Object.fromEntries(Object.entries(X.ACT || {}).filter(([k]) => keepKeys.has(k)));
  out.DSM = Object.fromEntries(Object.entries(X.DSM || {}).filter(([k]) => keepKeys.has(k)));
  const DP = X.DP || {};
  out.DP = DP.d ? { ...DP, d: Object.fromEntries(Object.entries(DP.d).filter(([k]) => isMine(k))) } : DP;
  const CPM = X.CPM || {};
  if (user.role === 'dealer' || !CPM.ok) out.CPM = { ok: false, err: user.role === 'dealer' ? 'Not available in the dealer view' : CPM.err };
  else {
    const D = (CPM.d || []).filter(x => inDist(x[0], x[1]));
    const used = [...new Set(D.map(x => x[2]))].sort((a, b) => a - b);
    const map = new Map(used.map((ei, i) => [ei, i]));
    out.CPM = { ok: true, fys: CPM.fys, e: used.map(ei => (CPM.e || [])[ei]).filter(Boolean), z: (CPM.z || []).filter(z => { const t = sq(String(z[0] || '') + ' ' + String(z[1] || '')); for (const zn of zones) if (zn && t.includes(zn)) return true; return false; }), d: D.map(x => [x[0], x[1], map.get(x[2])]) };
  }
  const A = X.ASP || {};
  out.ASP = { ...A, rows: (A.rows || []).filter(r => inDist(r[0], r[1])), um: [] };
  const S = X.SO || {};
  out.SO = { ...S, rows: (S.rows || []).filter(r => inDealers(r.d, r.st || null)) };
  const V = X.SVC || {};
  out.SVC = { ...V, d: Object.fromEntries(Object.entries(V.d || {}).filter(([k]) => isMine(k))) };
  out.DOD = { ...(X.DOD || {}), rows: ((X.DOD || {}).rows || []).filter(r => r && isMine(r[0])) };
  out.LPD = { ...(X.LPD || {}), rows: ((X.LPD || {}).rows || []).filter(r => r && isMine(r[0])) };
  return out;
}

export const sourcesRouter = express.Router();

sourcesRouter.get('/extras', requireUser, async (req, res) => {
  try {
    const X = await getAll();
    const [master, crm] = await readRanges(cfg.marketingSheetId, [cfg.masterRange, cfg.crmRange], TTL());
    const P = req.user.role === 'admin' ? null : buildPayload(master, crm, req.user);
    res.set('Cache-Control', 'private, no-store');
    res.json(P ? scopeExtras(X, req.user, P) : X);
  } catch (e) {
    console.error('extras', e.message);
    res.status(500).json({ error: 'extras', message: 'Additional data (targets, DPMS, ASP ...) could not be read right now.' });
  }
});
