// Ported verbatim from the n8n "RTO Market Intelligence Dashboard" workflow (node: Cost per Machine Layer). Do not edit the parsing logic here;
// change the source sheet instead. The small shim at the top gives the code the same inputs it had in n8n.
/* eslint-disable */
export function buildCost(I) {
  const PAGE = '<html><head></head><body></body></html>';
  const NODES = { 'DPMS Popup Layout': { html: PAGE }, 'Read Master Sheet': { values: I.master } };
  const $ = n => ({ first: () => ({ json: NODES[n] || {} }), all: () => [{ json: NODES[n] || {} }] });
  const $input = { first: () => ({ json: I.input || {} }), all: () => [{ json: I.input || {} }] };
  const $getWorkflowStaticData = () => ({});
  // Cost per machine layer (03-Dec-2026): 'Cost per machine SH wise' sheet (Sheet1): one row pair per state head
  // (FY2025-26 / FY2026-27, Apr..Mar, Rs per machine) plus zone rows (Over all north / Over all south).
  // 0 or blank = no data (agreed). Period value = average of the selected months that have data; LY = same months last FY.
  // Districts get the state head that owns them: the dashboard's own state head for the district when that person is in
  // the sheet, otherwise the sheet row whose states include the district's state (full-state rows before 'partial' ones).
  // Adds: Sales team tab - 'Cost / machine' column at every level (TM / AAM show their state head's figure) and a
  // state-head tracker card with monthly figures; Traditional maps and the dealer popup territory map - 'Cost / machine' view.
  const item = $('DPMS Popup Layout').first().json || {};
  const prev = String(item.html || '');
  let html = prev;
  const notes = [];
  const swap = (a, b, label, expect) => {
    const n = html.split(a).length - 1;
    if (!n || (expect && n !== expect)) throw new Error('anchor ' + label + ' found ' + n);
    html = html.split(a).join(b); notes.push(label + ':' + n);
  };
  const clean = v => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
  const num = v => { if (typeof v === 'number') return isFinite(v) && v > 0 ? v : null; const s = clean(v).replace(/,/g, ''); if (!s || isNaN(Number(s))) return null; const n = Number(s); return n > 0 ? n : null; };
  const nmT = s => clean(s).toLowerCase().replace(/\bmr\b\.?/g, ' ').replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim().split(' ').filter(w => w.length > 1);
  function lev(a, b) { const m = a.length, n = b.length; if (!m) return n; if (!n) return m; let p = [...Array(n + 1).keys()]; for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[n]; }
  // 2 = same first name or one name inside the other, 1 = first name spelt differently (Sowmiya / Soumya), 0 = different
  const sameP = (a, b) => { const x = nmT(a), y = nmT(b); if (!x.length || !y.length) return 0; if (x[0] === y[0]) return 2; if (x.every(w => y.indexOf(w) >= 0) || y.every(w => x.indexOf(w) >= 0)) return 2; return (x[0].length > 4 && y[0].length > 4 && lev(x[0], y[0]) <= 2 && (x.length < 2 || y.length < 2 || lev(x[x.length - 1], y[y.length - 1]) <= 3)) ? 1 : 0; };
  // sheet region words -> dashboard state names ('p' = only part of the state)
  const RG = [[/j\s*&\s*k|jammu/, 'Jammu and Kashmir'], [/ladakh/, 'Ladakh'], [/haryana/, 'Haryana'], [/himachal/, 'Himachal Pradesh'], [/punjab/, 'Punjab'],
    [/delhi/, 'Delhi'], [/up\s*-?\s*west|west\s*up/, 'Uttar Pradesh', 'p'], [/central\s*up|east\s*up/, 'Uttar Pradesh', 'p'], [/uttarakhand|uttaranchal/, 'Uttarakhand'],
    [/partial\s*mp/, 'Madhya Pradesh', 'p'], [/(^|[^a-z])mp([^a-z]|$)|madhya/, 'Madhya Pradesh'], [/chhattisgarh|chattisgarh/, 'Chhattisgarh'], [/rajasthan/, 'Rajasthan'],
    [/maharashtra/, 'Maharashtra'], [/gujarat/, 'Gujarat'], [/bihar/, 'Bihar'], [/jharkhand|jarkhand/, 'Jharkhand'], [/odisha|orissa/, 'Odisha'], [/west\s*bengal/, 'West Bengal'],
    [/north\s*east/, ['Assam', 'Arunachal Pradesh', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Tripura']], [/andhra/, 'Andhra Pradesh'], [/telangana/, 'Telangana'],
    [/tamil/, 'Tamil Nadu'], [/karnataka/, 'Karnataka'], [/kerala/, 'Kerala'], [/goa/, 'Goa']];
  let CPM = { ok: false, err: '' };
  try {
    const src = $input.first().json || {};
    const V = Array.isArray(src.values) ? src.values : [];
    if (!V.length) throw new Error('Cost per machine sheet not readable: ' + ((src.error && (src.error.message || src.error)) || 'no rows'));
    let hr = -1, c0 = -1;
    for (let i = 0; i < Math.min(10, V.length) && hr < 0; i++) { const r = V[i] || []; for (let c = 0; c < r.length - 1; c++) if (/^apr/i.test(clean(r[c])) && /^may/i.test(clean(r[c + 1]))) { hr = i; c0 = c; break; } }
    if (hr < 0) throw new Error('Cost per machine sheet: month header (Apr, May) not found');
    let fyC = -1; for (let c = 0; c < c0; c++) { for (let i = hr + 1; i < Math.min(V.length, hr + 6); i++) if (/fy\s*\d{4}\s*-\s*\d{2}/i.test(clean((V[i] || [])[c]))) { fyC = c; break; } if (fyC >= 0) break; }
    if (fyC < 0) throw new Error('Cost per machine sheet: FY column (FY2025-26) not found');
    const nameC = 0, regC = fyC - 1 > 0 ? fyC - 1 : 1;
    const E = [], Z = []; let cur = null, zone = 0, lastName = '';
    for (let i = hr + 1; i < V.length; i++) {
      const r = V[i] || []; const fyRaw = clean(r[fyC]); const m = fyRaw.match(/(\d{2})(\d{2})\s*-\s*(\d{2})/); const nm = clean(r[nameC]), rg = clean(r[regC]);
      if (nm || rg) {
        const name = nm || lastName; if (nm) lastName = nm;
        const isZ = /over\s*all/i.test(rg);
        if (isZ) zone = /south/i.test(rg) ? 1 : 0;
        cur = { n: name.replace(/^mr\.?\s*/i, '').trim(), reg: rg.replace(/^[,\s]+|[,\s]+$/g, ''), zone, isZ, fy: {} };
        if (isZ) Z.push(cur); else E.push(cur);
      }
      if (!cur || !m) continue;
      const key = m[2] + '-' + m[3];
      const arr = []; for (let j = 0; j < 12; j++) arr.push(num(r[c0 + j]));
      cur.fy[key] = arr;
    }
    if (!E.length) throw new Error('Cost per machine sheet: no state head rows');
    E.forEach(e => { e.st = []; e.part = {}; const t = e.reg.toLowerCase(); RG.forEach(([re, s, p]) => { if (re.test(t)) { (Array.isArray(s) ? s : [s]).forEach(x => { if (e.st.indexOf(x) < 0) e.st.push(x); if (p) e.part[x] = 1; else delete e.part[x]; }); } }); });
    // partial wins only when the full-state word is absent: 'Partial MP' must not also count as full MP
    E.forEach(e => { if (/partial\s*mp/i.test(e.reg) && !/(^|[^a-z])mp([^a-z]|$)/i.test(e.reg.replace(/partial\s*mp/ig, ''))) e.part['Madhya Pradesh'] = 1; });
    // ---- districts from the Master sheet with their dashboard state head ----
    const MV = (($('Read Master Sheet').first().json || {}).values) || [];
    const mh = (MV[0] || []).map(x => clean(x).toLowerCase());
    const sI = mh.indexOf('state'), dI = mh.indexOf('district'), hI = mh.indexOf('state head');
    const dd = new Map();
    for (let i = 1; i < MV.length; i++) { const r = MV[i] || []; const s = clean(r[sI]), d = clean(r[dI]); if (!s || !d) continue; const k = s + '|' + d; let x = dd.get(k); if (!x) { x = { s, d, h: new Map() }; dd.set(k, x); } const h = clean(r[hI]); if (h && !/^open$/i.test(h)) x.h.set(h, (x.h.get(h) || 0) + 1); }
    const D = []; const noOwner = new Set(); let byHead = 0, byState = 0;
    dd.forEach(x => {
      let ei = -1;
      const heads = [...x.h.entries()].sort((a, b) => b[1] - a[1]).map(p => p[0]);
      for (const h of heads) { const sc = E.map(e => sameP(e.n, h)); const best = Math.max(0, ...sc); const c = E.map((e, i) => i).filter(i => best > 0 && sc[i] === best); if (c.length) { ei = c.find(i => E[i].st.indexOf(x.s) >= 0); if (ei == null || ei < 0) ei = c[0]; break; } }
      if (ei >= 0) byHead++;
      else { const c = E.map((e, i) => i).filter(i => E[i].st.indexOf(x.s) >= 0); const full = c.filter(i => !E[i].part[x.s]); ei = full.length ? full[0] : (c.length ? c[0] : -1); if (ei >= 0) byState++; }
      if (ei >= 0) D.push([x.s, x.d, ei]); else noOwner.add(x.s);
    });
    CPM = { ok: true, fys: [...new Set(E.concat(Z).flatMap(e => Object.keys(e.fy)))].sort(), e: E.map(e => [e.n, e.reg, e.zone, e.st, e.fy]), z: Z.map(z => [z.n, z.reg, z.fy]), d: D };
    notes.push('entries:' + E.length, 'zones:' + Z.length, 'districts:' + D.length + ' (by state head ' + byHead + ', by state ' + byState + ')', 'fys:' + CPM.fys.join(','));
    const noSt = E.filter(e => !e.st.length).map(e => e.n + ' [' + e.reg + ']'); if (noSt.length) notes.push('rows with no state recognised: ' + noSt.join('; '));
    if (noOwner.size) notes.push('states with no state head in sheet: ' + [...noOwner].join(', '));
  } catch (e) { CPM = { ok: false, err: e.message }; notes.push('data:' + e.message); }
  
  return CPM;
}
