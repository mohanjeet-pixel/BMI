// Page data in the same shape as the n8n dashboard page (scripts __data, __team and __dse), so the React screens can use
// the same calculations as the n8n page. Built only from the Master rows the signed-in person may see.
//   D.rows: 13 numbers per registration row:
//   [state, rto, district, fy, month(0=APR), company, qty, dealer, sh, zh, zone, tm, aam]
//   (index names in the n8n page: ST=0, RT=1, DI=2, FY=3, MO=4, CO=5, Q=6, DL=7, SH=8, ZH=9, ZN=10, TM=11, AAM=12)
import express from 'express';
import { cfg } from './config.js';
import { readRanges, cacheTime } from './sheets.js';
import { requireUser } from './auth.js';
import { makeFilter } from './scope.js';

const MONTHS = ['APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC', 'JAN', 'FEB', 'MAR'];
const norm = v => (v == null ? '' : String(v)).replace(/\s+/g, ' ').trim();
const low = v => norm(v).toLowerCase();

export function buildPageData(master, crm, user, asOf = new Date()) {
  const head = (master[0] || []).map(h => low(h));
  const col = n => head.indexOf(n.toLowerCase());
  const C = {
    state: col('State'), rto: col('RTO'), district: col('District'), year: col('Year'), month: col('Month'),
    company: col('Company'), qty: col('Qty'), zh: col('Zonal Head'), sh: col('State Head'), dealer: col('Dealer'), zone: col('Zone')
  };
  for (const k of ['state', 'rto', 'year', 'month', 'company', 'qty']) if (C[k] < 0) throw new Error('Column not found in Master sheet: ' + k);

  // TM / AAM from CRM MASTER (state|district|dealer, then state|district), DSE names per state|district
  const ch = (crm[0] || []).map(low);
  const cS = ch.indexOf('state'), cD = ch.indexOf('district'), cDl = ch.indexOf('dealer'), cTM = ch.indexOf('tm'), cAAM = ch.indexOf('aam'), cDse = ch.indexOf('dse');
  const byDealer = new Map(), byDistrict = new Map(), DSE = {};
  for (let r = 1; r < crm.length; r++) {
    const v = crm[r]; if (!v) continue;
    const rec = { tm: norm(v[cTM]) || 'OPEN', aam: norm(v[cAAM]) || 'OPEN' };
    const kd = low(v[cS]) + '|' + low(v[cD]);
    if (!byDealer.has(kd + '|' + low(v[cDl]))) byDealer.set(kd + '|' + low(v[cDl]), rec);
    if (!byDistrict.has(kd)) byDistrict.set(kd, rec);
    const name = String(v[cDse] == null ? '' : v[cDse]).replace(/\(dist\.?:?\s*\d+\)/i, '').replace(/\s+/g, ' ').trim();
    if (name && name.toUpperCase() !== 'OPEN') { (DSE[kd] = DSE[kd] || []); if (!DSE[kd].includes(name)) DSE[kd].push(name); }
  }

  const keys = ['state', 'rto', 'district', 'company', 'dealer', 'sh', 'zh', 'zone', 'fy', 'tm', 'aam'];
  const dims = {}, ix = {};
  keys.forEach(k => { dims[k] = []; ix[k] = new Map(); });
  const id = (k, v, upper) => {
    let s = norm(v);
    if (upper) s = s.toUpperCase();
    if (!s) s = k === 'dealer' || k === 'sh' ? 'OPEN' : '(Not set)';
    let i = ix[k].get(s);
    if (i === undefined) { i = dims[k].length; dims[k].push(s); ix[k].set(s, i); }
    return i;
  };
  const keep = makeFilter(head, user);
  const cell = (r, c) => (c >= 0 ? r[c] : '');
  const rows = [];
  let rowCount = 0, matched = 0;
  for (let r = 1; r < master.length; r++) {
    const v = master[r];
    if (!v || !v.length || !keep(v)) continue;
    const co = cell(v, C.company), qty = Number(cell(v, C.qty));
    const fy = String(cell(v, C.year) || '').replace(/\s+/g, '');
    const mo = MONTHS.indexOf(String(cell(v, C.month) || '').trim().toUpperCase().slice(0, 3));
    if (!co || !fy || mo < 0 || !isFinite(qty) || qty <= 0) continue;
    rowCount++;
    const kd = low(cell(v, C.state)) + '|' + low(cell(v, C.district));
    const t = byDealer.get(kd + '|' + low(cell(v, C.dealer))) || byDistrict.get(kd);
    rows.push(id('state', cell(v, C.state)), id('rto', cell(v, C.rto)), id('district', cell(v, C.district)), id('fy', fy), mo,
      id('company', co, true), qty, id('dealer', cell(v, C.dealer)), id('sh', cell(v, C.sh)), id('zh', cell(v, C.zh)), id('zone', cell(v, C.zone)),
      id('tm', t ? t.tm : 'OPEN'), id('aam', t ? t.aam : 'OPEN'));
    if (t) matched++;
  }
  const order = dims.fy.map((f, i) => i).sort((a, b) => dims.fy[a].localeCompare(dims.fy[b]));
  const remap = []; order.forEach((old, n) => { remap[old] = n; });
  for (let i = 3; i < rows.length; i += 13) rows[i] = remap[rows[i]];
  const fys = order.map(i => dims.fy[i]);
  delete dims.fy;
  // DSE names: all India for admins, else only the districts in view (as the n8n territory / dealer pages)
  const inView = new Set();
  for (let i = 0; i < rows.length; i += 13) inView.add(low(dims.state[rows[i]]) + '|' + low(dims.district[rows[i + 2]]));
  const dse = {}; for (const k of Object.keys(DSE)) if (user.role === 'admin' || inView.has(k)) dse[k] = DSE[k];
  const updated = asOf.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  // n8n page format: __data rows have 11 numbers, TM / AAM come separately in __team
  const n = rows.length / 13, rows11 = new Array(n * 11), team = new Array(n * 2);
  for (let i = 0; i < n; i++) { for (let j = 0; j < 11; j++) rows11[i * 11 + j] = rows[i * 13 + j]; team[i * 2] = rows[i * 13 + 11]; team[i * 2 + 1] = rows[i * 13 + 12]; }
  const tdims = { tm: dims.tm, aam: dims.aam };
  const ddims = { ...dims }; delete ddims.tm; delete ddims.aam;
  return {
    D: { updated, rowCount, fys, dims, rows }, DSE: dse,
    data: { updated, rowCount, fys, dims: ddims, rows: rows11 }, team: { dims: tdims, team, matched }, dse
  };
}

// (kept for compatibility: the route moved to pageapi.js as /api/page-data)
export const pageRouter = express.Router();
