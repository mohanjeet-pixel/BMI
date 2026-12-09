// Ported verbatim from the n8n "RTO Market Intelligence Dashboard" workflow (node: Service Data). Do not edit the parsing logic here;
// change the source sheet instead. The small shim at the top gives the code the same inputs it had in n8n.
/* eslint-disable */
export function buildService(I) {
  const PAGE = '<html><head></head><body></body></html>';
  const NODES = { 'Service Cards': { html: PAGE }, 'Check Sign-in': { role: 'admin' }, 'Read Master Sheet': { values: I.master } };
  const $ = n => ({ first: () => ({ json: NODES[n] || {} }), all: () => [{ json: NODES[n] || {} }] });
  const $input = { first: () => ({ json: I.input || {} }), all: () => [{ json: I.input || {} }] };
  const $getWorkflowStaticData = () => ({});
  // Service data (04-Dec-2026): 'Dealer Details - Service CRM' sheet. Tab 'machine population' (Dealer, SAPCode, Mch. Population)
  // and only the Dealer column of tab 'service technicians' (one row = one technician; names and mobile numbers are not read).
  // Fills the two SERVICE boxes and adds DPMS / Machine population / Technicians map views. A dealer page carries only that
  // dealer's figures. Remove this node and 'Read Service Sheet' to undo (marker back to bmi-dv16).
  const item = $('Service Cards').first().json || {};
  const prev = String(item.html || '');
  if (!prev || item.scopeFailed || prev.indexOf('id=bmi-dv17') >= 0) return [{ json: item }];
  let html = prev;
  const notes = [];
  const addEnd = (block) => { const j = html.lastIndexOf('</body>'); html = j >= 0 ? html.slice(0, j) + block + html.slice(j) : html + block; };
  const ALIAS = { 'LRN MOTORS': 'LRN Motors Salem', 'LRN MOTORS UNIT-2': 'LRN Motors Trichy', 'GANAPATI INTERNATIONAL AMBASSA': 'GANPATI INTERNATIONAL' };
  const squash = s => String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/\bm\s*\/\s*s\.?/g, ' ').replace(/[^a-z0-9]+/g, ' ')
    .replace(/\b(pvt|private|privtae|ltd|limited|llp|and|the|co|company|firm|unit|bull)\b/g, ' ').replace(/\s+/g, '');
  let SVC = { ok: false, err: '', d: {} };
  try {
    const src = $input.first().json || {};
    const VR = Array.isArray(src.valueRanges) ? src.valueRanges : [];
    if (VR.length < 2) throw new Error('service sheet not readable: ' + ((src.error && (src.error.message || src.error)) || 'no data'));
    const P = VR[0].values || [], T = VR[1].values || [];
    const ph = (P[0] || []).map(x => String(x).trim().toLowerCase());
    const pd = ph.indexOf('dealer'), pm = ph.findIndex(x => x.indexOf('population') >= 0);
    if (pd < 0 || pm < 0) throw new Error('machine population tab: Dealer / Mch. Population column not found');
    if (String((T[0] || [])[0] || '').trim().toLowerCase() !== 'dealer') throw new Error('service technicians tab: column D is not Dealer');
    const MV = (($('Read Master Sheet').first().json || {}).values) || [];
    const mdI = (MV[0] || []).map(x => String(x).trim().toLowerCase()).indexOf('dealer');
    const dash = [...new Set(MV.slice(1).map(r => String((r || [])[mdI] || '').trim()).filter(n => n && !/^open$/i.test(n)))];
    const bySq = new Map(dash.map(n => [squash(n), n]));
    const find = raw => { const n = String(raw || '').trim(); if (!n) return null; const a = ALIAS[n.toUpperCase()]; if (a && bySq.has(squash(a))) return bySq.get(squash(a)); return bySq.get(squash(n)) || null; };
    const d = {}, unmatched = new Set();
    const get = n => d[n] || (d[n] = { pop: null, tech: null });
    for (let i = 1; i < P.length; i++) {
      const r = P[i] || []; const raw = String(r[pd] || '').trim(); if (!raw) continue;
      const v = Number(String(r[pm] == null ? '' : r[pm]).replace(/,/g, '').trim());
      const n = find(raw); if (!n) { unmatched.add(raw); continue; }
      if (String(r[pm] || '').trim() && isFinite(v)) get(n).pop = (get(n).pop || 0) + v;
    }
    for (let i = 1; i < T.length; i++) {
      const raw = String((T[i] || [])[0] || '').trim(); if (!raw) continue;
      const n = find(raw); if (!n) { unmatched.add(raw); continue; }
      get(n).tech = (get(n).tech || 0) + 1;
    }
    const who = $('Check Sign-in').first().json || {};
    let out = d;
    if (who.role === 'dealer') { out = {}; const k = squash(who.dealer); Object.keys(d).forEach(n => { if (squash(n) === k) out[n] = d[n]; }); }
    SVC = { ok: true, d: out };
    notes.push('matched:' + Object.keys(d).length, 'unmatched:' + unmatched.size + (unmatched.size ? ' (' + [...unmatched].join('; ') + ')' : ''));
  } catch (e) { SVC = { ok: false, err: e.message, d: {} }; notes.push('data:' + e.message); }
  
  return SVC;
}
