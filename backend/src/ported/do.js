// Ported verbatim from the n8n "RTO Market Intelligence Dashboard" workflow (node: KPI Boxes & DO Outstanding). Do not edit the parsing logic here;
// change the source sheet instead. The small shim at the top gives the code the same inputs it had in n8n.
/* eslint-disable */
export function buildDo(I) {
  const PAGE = '<html><head></head><body></body></html>';
  const NODES = { 'Dealer Welcome & Chart Row': { html: PAGE }, 'Check Sign-in': { role: 'admin' }, 'Read Master Sheet': { values: I.master } };
  const $ = n => ({ first: () => ({ json: NODES[n] || {} }), all: () => [{ json: NODES[n] || {} }] });
  const $input = { first: () => ({ json: I.input || {} }), all: () => [{ json: I.input || {} }] };
  const $getWorkflowStaticData = () => ({});
  // KPI boxes and DO outstanding (05-Dec-2026), dealer and staff pages:
  // (1) Top KPI boxes: Total industry volume, Sales, Market share, Coverage and DO outstanding > 60 days show by default;
  //     the other boxes (and the SERVICE group) open with the "+ more KPIs" button.
  // (2) New box "DO outstanding > 60 days" from the AI Command Center DO data (this app reads the sheet directly in ported/do_source.js; was read by
  //     'Read DO Outstanding'): DOs whose document date is more than 60 days old, amount less payment received. Click = popup list.
  //     Dealers in view only; a dealer page carries only that dealer's DOs.
  // (3) Activity list and DSE in place boxes are no longer clickable (no list opens).
  // (4) DSE required = 1 DSE for every 50 machines of INDUSTRY volume a year (was 30 BULL machines).
  // Remove this node and 'Read DO Outstanding' and set Check Saved Page back to bmi-dv22 to undo.
  const item = $('Dealer Welcome & Chart Row').first().json || {};
  const prev = String(item.html || '');
  if (!prev || item.scopeFailed || prev.indexOf('id=bmi-dv23') >= 0) return [{ json: item }];
  let html = prev;
  const notes = [];
  const addEnd = (block) => { const j = html.lastIndexOf('</body>'); html = j >= 0 ? html.slice(0, j) + block + html.slice(j) : html + block; };
  let who = {};
  try { who = $('Check Sign-in').first().json || {}; } catch (e) {}
  const isDealer = who.role === 'dealer';
  
  // ---------- DO data ----------
  const squash = s => String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/\bm\s*\/\s*s\.?/g, ' ').replace(/[^a-z0-9]+/g, ' ')
    .replace(/\b(pvt|private|privtae|ltd|limited|llp|and|the|co|company|firm|unit|bull)\b/g, ' ').replace(/\s+/g, '');
  const toks = s => String(s || '').toLowerCase().replace(/&/g, ' ').replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\b(m s|ms|pvt|private|ltd|limited|llp|and|the|co|company|firm|unit|bull|dealer)\b/g, ' ').split(/\s+/).filter(w => w.length > 1);
  let DOD = { ok: false, err: '', asOf: '', rows: [] };
  try {
    const src = $input.first().json || {};
    if (!src.ok || !Array.isArray(src.rows) || !Array.isArray(src.cols)) throw new Error('DO data not readable: ' + ((src.error && (src.error.message || src.error)) || src.message || 'no rows'));
    const ix = {}; src.cols.forEach((c, i) => { ix[c] = i; });
    ['docDate', 'amount', 'customerName'].forEach(c => { if (ix[c] == null) throw new Error('DO data: column ' + c + ' missing'); });
    const MV = (($('Read Master Sheet').first().json || {}).values) || [];
    const mdI = (MV[0] || []).map(x => String(x).trim().toLowerCase()).indexOf('dealer');
    const dash = [...new Set(MV.slice(1).map(r => String((r || [])[mdI] || '').trim()).filter(n => n && !/^open$/i.test(n)))];
    const bySq = new Map(dash.map(n => [squash(n), n]));
    const dashT = dash.map(n => [n, toks(n)]);
    const find = raw => {
      const n = String(raw || '').trim(); if (!n) return null;
      if (bySq.has(squash(n))) return bySq.get(squash(n));
      const t = toks(n); if (!t.length) return null;
      const hits = dashT.filter(([, y]) => y.length && y[0] === t[0] && (t.length < 2 || y.length < 2 || y[1] === t[1]));
      return hits.length === 1 ? hits[0][0] : null;
    };
    const g = (r, c) => (ix[c] == null ? '' : r[ix[c]]);
    const num = v => { const x = Number(String(v == null ? '' : v).replace(/[^0-9.-]/g, '')); return isFinite(x) ? x : 0; };
    const unmatched = new Set();
    let rows = src.rows.map(r => {
      const name = String(g(r, 'customerName') || '').trim();
      const dl = find(name); if (!dl && name) unmatched.add(name);
      const amt = num(g(r, 'amount')), paid = num(g(r, 'payAmt'));
      return [dl || '', name, String(g(r, 'docDate') || ''), amt, Math.min(paid, amt), String(g(r, 'accountingDoc') || ''), String(g(r, 'invoiceNo') || ''),
        String(g(r, 'endCustomer') || ''), String(g(r, 'state') || ''), String(g(r, 'areaHead') || ''), String(g(r, 'remarks') || ''), String(g(r, 'commitDate') || ''), String(g(r, 'escText') || ''), String(g(r, 'bank') || '')];
    }).filter(r => r[2] && r[3] - r[4] > 0.5);
    if (isDealer) { const k = squash(who.dealer); rows = rows.filter(r => r[0] && squash(r[0]) === k); }
    DOD = { ok: true, asOf: String(src.asOf || ''), rows };
    notes.push('DO lines:' + rows.length, 'unmatched dealers:' + unmatched.size + (unmatched.size ? ' (' + [...unmatched].slice(0, 30).join('; ') + ')' : ''));
  } catch (e) { DOD = { ok: false, err: e.message, asOf: '', rows: [] }; notes.push('DO data:' + e.message); }
  
  
  return DOD;
}
