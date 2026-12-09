// Dashboard data API: reads the Master sheet (and CRM MASTER for TM / AAM), keeps only the person's rows and sends them in a
// compact form (names once in dims, rows as numbers). All aggregation is done in the browser on these rows.
import express from 'express';
import { cfg } from './config.js';
import { readRanges, clearCache, cacheTime } from './sheets.js';
import { requireUser } from './auth.js';
import { makeFilter } from './scope.js';

export const MONTHS = ['APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC', 'JAN', 'FEB', 'MAR'];
const norm = v => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
const low = v => norm(v).toLowerCase();
let lastRefresh = 0;

// Columns sent to the browser, in this order (index = position in each row)
export const COLS = ['state', 'rto', 'district', 'fy', 'month', 'company', 'qty', 'bull', 'zh', 'sh', 'dealer', 'dse', 'zone', 'tm', 'aam'];
const DIMS = ['state', 'rto', 'district', 'fy', 'company', 'zh', 'sh', 'dealer', 'dse', 'zone', 'tm', 'aam'];

export function buildPayload(master, crm, user) {
  const head = (master[0] || []).map(h => low(h));
  const c = n => head.indexOf(n);
  const C = {
    state: c('state'), rto: c('rto'), district: c('district'), year: c('year'), month: c('month'), company: c('company'),
    qty: c('qty'), bull: c('bull sales qty'), zh: c('zonal head'), sh: c('state head'), dealer: c('dealer'), dse: c('dse'), zone: c('zone')
  };
  ['state', 'district', 'year', 'month', 'company', 'qty'].forEach(k => { if (C[k] < 0) throw new Error('Master sheet: column ' + k + ' not found'); });

  // TM / AAM per state|district|dealer (then per district) from CRM MASTER - Bull staff only
  const byDealer = new Map(), byDistrict = new Map();
  if (user.role !== 'dealer' && crm && crm.length) {
    const ch = (crm[0] || []).map(low);
    const cS = ch.indexOf('state'), cD = ch.indexOf('district'), cDl = ch.indexOf('dealer'), cTM = ch.indexOf('tm'), cA = ch.indexOf('aam');
    for (let i = 1; i < crm.length; i++) {
      const r = crm[i] || [];
      const rec = { tm: norm(r[cTM]) || 'OPEN', aam: norm(r[cA]) || 'OPEN' };
      const kd = low(r[cS]) + '|' + low(r[cD]);
      if (!byDealer.has(kd + '|' + low(r[cDl]))) byDealer.set(kd + '|' + low(r[cDl]), rec);
      if (!byDistrict.has(kd)) byDistrict.set(kd, rec);
    }
  }

  const keep = makeFilter(head, user);
  const dims = Object.fromEntries(DIMS.map(d => [d, []]));
  const idx = Object.fromEntries(DIMS.map(d => [d, new Map()]));
  const id = (d, v) => { v = norm(v) || '—'; let i = idx[d].get(v); if (i === undefined) { i = dims[d].length; dims[d].push(v); idx[d].set(v, i); } return i; };
  const rows = [];
  for (let i = 1; i < master.length; i++) {
    const r = master[i] || [];
    if (!r.length || !keep(r)) continue;
    const fy = norm(r[C.year]).replace(/\s+/g, '');
    const m = MONTHS.indexOf(norm(r[C.month]).toUpperCase().slice(0, 3));
    const qty = Number(r[C.qty]) || 0;
    if (!fy || m < 0 || !norm(r[C.company])) continue;
    const kd = low(r[C.state]) + '|' + low(r[C.district]);
    const team = byDealer.get(kd + '|' + low(r[C.dealer])) || byDistrict.get(kd) || null;
    rows.push([
      id('state', r[C.state]), id('rto', C.rto >= 0 ? r[C.rto] : ''), id('district', r[C.district]), id('fy', fy), m,
      id('company', norm(r[C.company]).toUpperCase()), qty, C.bull >= 0 ? (Number(r[C.bull]) || 0) : 0,
      id('zh', C.zh >= 0 ? r[C.zh] : ''), id('sh', C.sh >= 0 ? r[C.sh] : ''), id('dealer', C.dealer >= 0 ? r[C.dealer] : ''),
      id('dse', C.dse >= 0 ? r[C.dse] : ''), id('zone', C.zone >= 0 ? r[C.zone] : ''),
      id('tm', team ? team.tm : (user.role === 'dealer' ? '' : 'OPEN')), id('aam', team ? team.aam : (user.role === 'dealer' ? '' : 'OPEN'))
    ]);
  }
  // FY order: oldest first; map rows to sorted FY index
  const order = dims.fy.map((f, i) => [f, i]).sort((a, b) => a[0].localeCompare(b[0]));
  const remap = new Map(order.map(([, old], n) => [old, n]));
  dims.fy = order.map(x => x[0]);
  rows.forEach(r => { r[3] = remap.get(r[3]); });
  return { cols: COLS, months: MONTHS, dims, rows };
}

export const dataRouter = express.Router();

dataRouter.get('/dashboard', requireUser, async (req, res) => {
  try {
    const [master, crm] = await readRanges(cfg.marketingSheetId, [cfg.masterRange, cfg.crmRange], cfg.cacheMinutes * 60);
    const p = buildPayload(master, crm, req.user);
    if (req.user.role !== 'admin' && !p.rows.length) return res.status(403).json({ error: 'norows', message: 'None of the districts mapped to you has data in the Master sheet yet.' });
    res.set('Cache-Control', 'private, no-store');
    res.json({
      ...p,
      user: { email: req.user.email, name: req.user.name, role: req.user.role, admin: req.user.admin, dealer: req.user.dealer || '', label: req.user.territory ? req.user.territory.label : '' },
      asOf: new Date(cacheTime(cfg.marketingSheetId, [cfg.masterRange, cfg.crmRange]) || Date.now()).toISOString()
    });
  } catch (e) {
    console.error('dashboard', e.message);
    res.status(500).json({ error: 'data', message: 'The data could not be read right now. Please try again in a minute.' });
  }
});

// Read the sheets again (at most once a minute for everybody)
dataRouter.post('/dashboard/refresh', requireUser, (req, res) => {
  if (Date.now() - lastRefresh > 60000) { clearCache(); lastRefresh = Date.now(); }
  res.json({ ok: true });
});
