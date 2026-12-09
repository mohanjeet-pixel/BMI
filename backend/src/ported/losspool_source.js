// Loss pool, read directly from the 'EMI Pending for more than 3 months' Google Sheet (no n8n).
// Same code as the n8n workflow 'AI Command Center - Loss Pool' (node Build Loss Pool Data), copied unchanged except that the
// sheet comes in as an argument and the India map shapes are not built (the dashboard draws its own map).
// book = spreadsheets.get(includeGridData, formattedValue + effectiveValue) of sheet 1Ag9bSAIL8sSL15QdxU-_ncNQhEGdORD8n80SC5a-Shg
export function buildLossPoolJson(book) {
// Builds the Loss Pool JSON for the AI Command Center 'Loss Pool' tab from the live 'EMI Pending for more than 3 months' sheet.
// DATA: every tab whose header row has 'Financier Name' + 'Principal Outstanding' (e.g. 'Data'). One row = one account in that month's
// EMI-pending (>90 days) list. Each row is taken exactly as it is in the sheet: principal = the cell's own number (no rounding, no estimate).
// BULL RISK %: per account from the row's 'Loss share for BULL' cell; if that is blank, from the 'Bull Risk %' tab (Financier | Bull Loss Share %).
//   Risk of Bull money = Principal Outstanding x Bull share %. Accounts with no % anywhere are shown as 'share % not filled' - never guessed.
// ZONE / AREA HEAD: from the row's own 'Zone' / 'Area Head' columns if the sheet has them; else from the 'Area Mapping' tab
//   (Dealer Name row wins over State row). Unmatched accounts are shown as 'Not mapped'.
// The Dashboard / Dashboard_Calc tabs are NOT read - every number is recomputed from the rows.
const resp = book || {};
const mapResp = null; // the map is drawn by the dashboard itself
const SHEET_ID = '1Ag9bSAIL8sSL15QdxU-_ncNQhEGdORD8n80SC5a-Shg';
const sheets = resp.sheets || [];
const issues = [];
const norm = function (s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().toLowerCase(); };
function cell(r, i) { return (((r && r.values) || [])[i]) || {}; }
function txt(r, i) { if (i < 0) return ''; const v = cell(r, i); return v.formattedValue == null ? '' : String(v.formattedValue).replace(/\s+/g, ' ').trim(); }
function num(r, i) {
  if (i < 0) return null; const v = cell(r, i);
  if (v.effectiveValue && typeof v.effectiveValue.numberValue === 'number') return v.effectiveValue.numberValue;
  let s = txt(r, i).replace(/[,\s₹]/g, ''); let neg = false;
  if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
  if (s === '' || !/^-?\d+(\.\d+)?$/.test(s)) return null;
  return neg ? -Number(s) : Number(s);
}
// percent cell -> number 0..100 (70% / 0.7 / 70 all -> 70)
function pct(r, i) {
  if (i < 0) return null; const t = txt(r, i); if (!t) return null;
  const v = cell(r, i); let n = (v.effectiveValue && typeof v.effectiveValue.numberValue === 'number') ? v.effectiveValue.numberValue : null;
  if (n == null) { const m = t.replace(/[,\s]/g, '').match(/^(-?\d+(?:\.\d+)?)%?$/); if (!m) return undefined; n = Number(m[1]); if (/%$/.test(t)) return n; }
  if (/%/.test(t)) return Math.round(n * 1e6) / 1e4; // formatted as percent: 0.7 -> 70
  return n <= 1 ? Math.round(n * 1e6) / 1e4 : n;
}
function headerRow(grid, test) {
  for (let i = 0; i < Math.min(grid.length, 12); i++) { const H = (((grid[i] || {}).values) || []).map(function (v) { return norm(v && v.formattedValue); }); if (test(H)) return { i: i, H: H }; }
  return null;
}
function colOf(H, re) { for (let i = 0; i < H.length; i++) if (re.test(H[i])) return i; return -1; }
const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
function monthKey(r, i) {
  const t = txt(r, i), v = cell(r, i); if (!t) return '';
  let m = t.match(/([a-z]{3})[a-z]*[\s\-\/'.,]*(\d{2,4})/i);
  if (m && MON[m[1].toLowerCase()]) { let y = +m[2]; if (y < 100) y += 2000; return y + '-' + ('0' + MON[m[1].toLowerCase()]).slice(-2); }
  if (v.effectiveValue && typeof v.effectiveValue.numberValue === 'number' && v.effectiveValue.numberValue > 30000) return new Date(Math.round((v.effectiveValue.numberValue - 25569) * 864e5)).toISOString().slice(0, 7);
  m = t.match(/^(\d{4})-(\d{1,2})/); if (m) return m[1] + '-' + ('0' + m[2]).slice(-2);
  m = t.match(/^(\d{1,2})[\/\-.](\d{4})$/); if (m) return m[2] + '-' + ('0' + m[1]).slice(-2);
  return 'raw:' + t;
}
const gridOf = function (s) { return ((s.data || [])[0] || {}).rowData || []; };
const titleOf = function (s) { return String((s.properties || {}).title || ''); };
const keyName = function (s) { return norm(s).replace(/^m\/s\.?\s*/, '').replace(/[^a-z0-9]+/g, ' ').trim(); };

// ---------- 1. Bull Risk % tab (bank-wise share) ----------
const shareTab = {}; let shareTabTitle = '', shareTabRows = [];
sheets.forEach(function (s) {
  if (shareTabTitle) return;
  const g = gridOf(s), h = headerRow(g, function (H) { return H.some(function (x) { return /financier|bank/.test(x); }) && H.some(function (x) { return /share|%|risk/.test(x); }) && !H.some(function (x) { return /principal/.test(x); }); });
  if (!h || !/risk|share|bank/i.test(titleOf(s))) return;
  shareTabTitle = titleOf(s);
  const cF = colOf(h.H, /financier|bank/), cP = colOf(h.H, /share|%|risk/), cN = colOf(h.H, /note|remark|basis|source/);
  for (let i = h.i + 1; i < g.length; i++) {
    const f = txt(g[i], cF); if (!f) continue;
    const p = pct(g[i], cP), note = txt(g[i], cN);
    shareTabRows.push({ financier: f, pct: p == null ? null : (p === undefined ? null : p), raw: txt(g[i], cP), note: note, row: i + 1 });
    if (p === undefined) issues.push("'" + shareTabTitle + "' row " + (i + 1) + ": '" + txt(g[i], cP) + "' is not a percentage - ignored");
    else if (p != null) { if (p < 0 || p > 100) issues.push("'" + shareTabTitle + "' row " + (i + 1) + ': ' + p + '% is outside 0-100 - check'); shareTab[keyName(f)] = { pct: p, note: note }; }
  }
});

// ---------- 2. Area Mapping tab (dealer / state -> zone, area head) ----------
const mapDealer = {}, mapState = {}; let mapTabTitle = '', mapTabRows = [];
sheets.forEach(function (s) {
  if (mapTabTitle) return;
  const g = gridOf(s), h = headerRow(g, function (H) { return H.some(function (x) { return /zone|area head|region/.test(x); }) && H.some(function (x) { return /^state|dealer/.test(x); }) && !H.some(function (x) { return /principal/.test(x); }); });
  if (!h || !/area|zone|map|region/i.test(titleOf(s))) return;
  mapTabTitle = titleOf(s);
  const cS = colOf(h.H, /^state/), cD = colOf(h.H, /dealer/), cZ = colOf(h.H, /zone|region/), cA = colOf(h.H, /area head|head/);
  for (let i = h.i + 1; i < g.length; i++) {
    const st = txt(g[i], cS), dl = txt(g[i], cD), z = txt(g[i], cZ), a = txt(g[i], cA);
    if (!st && !dl) continue;
    mapTabRows.push({ state: st, dealer: dl, zone: z, areaHead: a, row: i + 1 });
    if (!z && !a) continue;
    if (dl) mapDealer[keyName(dl)] = { zone: z, areaHead: a, by: 'dealer' }; else mapState[keyName(st)] = { zone: z, areaHead: a, by: 'state' };
  }
});

// ---------- 3. Account rows ----------
function band(fin, delay, cat) {
  // returns the days band. Bands: 91-120 | 121-150 | 151-180 | 181-270 | 271-365 | >365; else '91-180 (not split)' / '>180 (not split)'
  const d = String(delay || '').toLowerCase().replace(/\s+/g, ' ').trim();
  let lo = null, hi = null, m;
  if ((m = d.match(/^(\d+)\s*-\s*(\d+)$/))) { lo = +m[1]; hi = +m[2]; }
  else if ((m = d.match(/^>\s*(\d+)$/))) { lo = +m[1] + 1; hi = Infinity; }
  else if ((m = d.match(/^(\d+)\s*months?$/))) { lo = hi = +m[1] * 30; }
  else if ((m = d.match(/^(\d+)\s*days?$/))) { lo = hi = +m[1]; }
  const B = [[91, 120], [121, 150], [151, 180], [181, 270], [271, 365], [366, Infinity]];
  if (lo != null) for (let k = 0; k < B.length; k++) if (lo >= B[k][0] && hi <= B[k][1]) return k === 5 ? '>365' : B[k][0] + '-' + B[k][1];
  return /above 180/i.test(cat) ? '>180 (not split)' : '91-180 (not split)';
}
const dataTabs = [];
sheets.forEach(function (s) { const g = gridOf(s), h = headerRow(g, function (H) { return H.some(function (x) { return /financier/.test(x); }) && H.some(function (x) { return /principal outstanding/.test(x); }) && H.some(function (x) { return /customer name/.test(x); }); }); if (h && !/dashboard|calc/i.test(titleOf(s))) dataTabs.push({ s: s, g: g, h: h }); });
if (!dataTabs.length) throw new Error("No tab with 'Financier Name', 'Customer Name' and 'Principal Outstanding' headers found in the EMI sheet");
const rows = []; let sumPaise = 0;
const hasCol = { zone: false, areaHead: false, share: false };
dataTabs.forEach(function (t) {
  const H = t.h.H, g = t.g, title = titleOf(t.s), gid = (t.s.properties || {}).sheetId;
  const C = { month: colOf(H, /^month/), fin: colOf(H, /financier/), dcode: colOf(H, /dealer code/), dealer: colOf(H, /dealer name|^dealer$/), cust: colOf(H, /customer name/), loc: colOf(H, /location|city/), state: colOf(H, /^state/), loan: colOf(H, /loan amount/), model: colOf(H, /model/), engine: colOf(H, /engine/), chassis: colOf(H, /chassis/), delay: colOf(H, /delay as per|current delay/), cat: colOf(H, /bull delay|delay category/), prin: colOf(H, /principal/), reg: colOf(H, /vehicle reg|reg(istration)? ?(no|num)/), share: colOf(H, /loss share|bull share|share/), zone: colOf(H, /^zone|^region/), area: colOf(H, /area head/), remark: colOf(H, /remark/) };
  if (C.zone >= 0) hasCol.zone = true; if (C.area >= 0) hasCol.areaHead = true; if (C.share >= 0) hasCol.share = true;
  for (let i = t.h.i + 1; i < g.length; i++) {
    const r = g[i]; const fin = txt(r, C.fin), cust = txt(r, C.cust), p = num(r, C.prin);
    if (!fin && !cust && p == null) continue;
    const rowNo = i + 1;
    if (p == null) { issues.push("'" + title + "' row " + rowNo + ' (' + (cust || fin) + '): no principal outstanding - not counted'); continue; }
    const dealer = txt(r, C.dealer), state = txt(r, C.state).toUpperCase(), cat = txt(r, C.cat);
    // Bull share %
    let sh = pct(r, C.share), shSrc = '';
    if (sh === undefined) { issues.push("'" + title + "' row " + rowNo + ": Loss share '" + txt(r, C.share) + "' is not a percentage - ignored"); sh = null; }
    if (sh != null) shSrc = 'row';
    else if (shareTab[keyName(fin)]) { sh = shareTab[keyName(fin)].pct; shSrc = 'bank'; }
    // zone / area head
    let zone = txt(r, C.zone), ah = txt(r, C.area), mapBy = (zone || ah) ? 'row' : '';
    const md = dealer ? mapDealer[keyName(dealer)] : null, ms = mapState[keyName(state)];
    if (!zone) { if (md && md.zone) { zone = md.zone; mapBy = mapBy || 'dealer'; } else if (ms && ms.zone) { zone = ms.zone; mapBy = mapBy || 'state'; } }
    if (!ah) { if (md && md.areaHead) { ah = md.areaHead; mapBy = mapBy || 'dealer'; } else if (ms && ms.areaHead) { ah = ms.areaHead; mapBy = mapBy || 'state'; } }
    const pP = Math.round(p * 100); sumPaise += pP;
    const riskPaise = sh == null ? null : Math.round(pP * sh / 100);
    rows.push([rowNo, monthKey(r, C.month), txt(r, C.month), fin, txt(r, C.dcode), dealer, cust, txt(r, C.loc), state, num(r, C.loan), txt(r, C.model), txt(r, C.engine), txt(r, C.chassis), txt(r, C.delay), cat, pP, txt(r, C.reg), sh, shSrc, riskPaise, zone, ah, mapBy, band(fin, txt(r, C.delay), cat), title, gid, txt(r, C.remark)]);
    if (!/91\s*-\s*180|above 180/i.test(cat)) issues.push("'" + title + "' row " + rowNo + ' (' + cust + "): BULL Delay Category '" + cat + "' is not '91 - 180 Days' or 'Above 180 days'");
    if (p < 0) issues.push("'" + title + "' row " + rowNo + ' (' + cust + ', ' + fin + '): principal outstanding is negative (' + p + ') - counted as in the sheet');
    if (!state) issues.push("'" + title + "' row " + rowNo + ' (' + cust + '): state blank');
  }
});
// month keys that could not be read
rows.forEach(function (x) { if (/^raw:|^$/.test(x[1])) issues.push("Row " + x[0] + ": month '" + x[2] + "' could not be read"); });

// ---------- 4. India map (same source as the DO tab) ----------
let map = null;
try {
  const t = mapResp && mapResp.objects ? mapResp : (typeof mapResp === 'string' ? JSON.parse(mapResp) : (mapResp && mapResp.data ? (typeof mapResp.data === 'string' ? JSON.parse(mapResp.data) : mapResp.data) : null));
  if (t && t.objects && t.objects.states) {
    const sc = t.transform.scale, tr = t.transform.translate;
    const arcs = t.arcs.map(function (a) { let x = 0, y = 0; return a.map(function (p) { x += p[0]; y += p[1]; return [x * sc[0] + tr[0], y * sc[1] + tr[1]]; }); });
    const TOL = 0.03;
    function dp(pts) {
      if (pts.length < 3) return pts;
      const keep = new Array(pts.length).fill(false); keep[0] = keep[pts.length - 1] = true; const st = [[0, pts.length - 1]];
      while (st.length) { const s = st.pop(), a = s[0], b = s[1]; let md = -1, mi = -1; const ax = pts[a][0], ay = pts[a][1], bx = pts[b][0], by = pts[b][1], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy);
        for (let k = a + 1; k < b; k++) { const d = L ? Math.abs(dy * pts[k][0] - dx * pts[k][1] + bx * ay - by * ax) / L : Math.hypot(pts[k][0] - ax, pts[k][1] - ay); if (d > md) { md = d; mi = k; } }
        if (md > TOL) { keep[mi] = true; st.push([a, mi], [mi, b]); } }
      return pts.filter(function (_, k) { return keep[k]; });
    }
    const sarcs = arcs.map(dp);
    const K = Math.cos(22.5 * Math.PI / 180), minx = 68, maxy = 37.2, W = 1000, S = W / ((97.5 - 68) * K);
    function P(p) { return ((p[0] - minx) * K * S).toFixed(1) + ',' + ((maxy - p[1]) * S).toFixed(1); }
    function ring(idx) { let out = []; idx.forEach(function (i) { const a = i >= 0 ? sarcs[i] : sarcs[~i].slice().reverse(); out = out.length ? out.concat(a.slice(1)) : a.slice(); }); return out; }
    function area(pts) { let s = 0; for (let k = 0; k < pts.length - 1; k++) s += pts[k][0] * pts[k + 1][1] - pts[k + 1][0] * pts[k][1]; return Math.abs(s / 2); }
    const small = { 'Lakshadweep': 1, 'Puducherry': 1, 'Chandigarh': 1, 'Andaman and Nicobar Islands': 1, 'Dadra and Nagar Haveli and Daman and Diu': 1, 'Goa': 1, 'Delhi': 1 };
    const out = {};
    t.objects.states.geometries.forEach(function (g) {
      const name = (g.properties || {}).st_nm; if (!name) return;
      const polys = g.type === 'MultiPolygon' ? g.arcs : [g.arcs]; let d = '';
      polys.forEach(function (poly) { poly.forEach(function (rr) { const pts = ring(rr); if (pts.length < 4) return; const ar = area(pts); if (ar < 0.0004 || (ar < 0.004 && !small[name])) return; d += 'M' + pts.slice(0, -1).map(P).join('L') + 'Z'; }); });
      if (d) out[name] = d;
    });
    map = { w: W, h: Math.round((maxy - 6.5) * S), s: out };
  }
} catch (e) { map = null; }

const now = new Date(Date.now() + 330 * 60000);
return {
  ok: true, asOf: now.toISOString().slice(0, 16).replace('T', ' ') + ' IST', today: now.toISOString().slice(0, 10),
  sheetUrl: 'https://docs.google.com/spreadsheets/d/' + SHEET_ID + '/edit', dataTabs: dataTabs.map(function (t) { return { title: titleOf(t.s), gid: (t.s.properties || {}).sheetId }; }),
  cols: ['row', 'month', 'monthRaw', 'financier', 'dealerCode', 'dealer', 'customer', 'location', 'state', 'loan', 'model', 'engine', 'chassis', 'delay', 'cat', 'prinPaise', 'reg', 'sharePct', 'shareSrc', 'riskPaise', 'zone', 'areaHead', 'mapBy', 'band', 'tab', 'gid', 'remark'],
  rows: rows, count: rows.length, totalPaise: sumPaise,
  template: { shareTab: shareTabTitle, shareRows: shareTabRows, mapTab: mapTabTitle, mapRows: mapTabRows, rowCols: hasCol },
  issues: issues, map: map };
}
