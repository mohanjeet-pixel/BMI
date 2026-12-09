// Ported verbatim from the n8n "RTO Market Intelligence Dashboard" workflow (node: Receivables & Loss Pool KPI). Do not edit the parsing logic here;
// change the source sheet instead. The small shim at the top gives the code the same inputs it had in n8n.
/* eslint-disable */
export function buildLossPool(I) {
  const PAGE = '<html><head></head><body></body></html>';
  const NODES = { 'Growth Table % Lines': { html: PAGE }, 'Check Sign-in': { role: 'admin' }, 'Read Master Sheet': { values: I.master } };
  const $ = n => ({ first: () => ({ json: NODES[n] || {} }), all: () => [{ json: NODES[n] || {} }] });
  const $input = { first: () => ({ json: I.input || {} }), all: () => [{ json: I.input || {} }] };
  const $getWorkflowStaticData = () => ({});
  // Receivables group, loss pool KPI and score card colours (07-Dec-2026, v40), dealer and staff pages:
  // (1) v42: BULL Score Card (RTO / District) and Dealer Score Card: the coloured cells (Deal visibility, Coverage, Conversion and the
  //     other graded cells) are a red / green heatmap on the same limits as before (e.g. 40% red, 80% green): pale near the middle
  //     of the range, darker red the further below, darker green the further above.
  // (2) DO outstanding box: limit changed from 60 to 30 days (DOs whose document date is more than 30 days before today).
  //     It is no longer in the default set of top boxes: it opens with the "+ more KPIs" button.
  // (3) New box "Delinquency (loss pool)" from the AI Command Center Loss Pool data (this app reads the sheet directly in ported/losspool_source.js; was read by
  //     'Read Loss Pool'): accounts in the latest month of the 'EMI pending for more than 3 months' sheet. Main figure = BULL risk
  //     money (principal outstanding x BULL loss share %), with principal outstanding and account count under it.
  //     Click = dealer-wise list (dealer row opens its accounts). Dealers in view only; a dealer page carries only that dealer's accounts.
  //     Accounts whose dealer is blank or not matched to a dashboard dealer are counted only on staff pages when no dealer is selected,
  //     and only for the states in view; they are listed as 'Dealer not given / not matched'.
  // (4) The DO and Delinquency boxes sit together inside one red-bordered rectangle 'RECEIVABLES' (like the yellow SERVICE group).
  // Remove this node and 'Read Loss Pool' and set Check Saved Page back to bmi-dv39 to undo (or to bmi-dv40 for the earlier solid colours).
  const item = $('Growth Table % Lines').first().json || {};
  const prev = String(item.html || '');
  if (!prev || item.scopeFailed || prev.indexOf('id=bmi-dv42') >= 0) return [{ json: item }];
  let html = prev;
  const notes = [];
  const addEnd = (block) => { const j = html.lastIndexOf('</body>'); html = j >= 0 ? html.slice(0, j) + block + html.slice(j) : html + block; };
  let who = {};
  try { who = $('Check Sign-in').first().json || {}; } catch (e) {}
  const isDealer = who.role === 'dealer';
  
  // ---------- loss pool data ----------
  const squash = s => String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/\bm\s*\/\s*s\.?/g, ' ').replace(/[^a-z0-9]+/g, ' ')
    .replace(/\b(pvt|private|privtae|ltd|limited|llp|and|the|co|company|firm|unit|bull|b)\b/g, ' ').replace(/\s+/g, '');
  const toks = s => String(s || '').toLowerCase().replace(/&/g, ' ').replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\b(m s|ms|pvt|private|ltd|limited|llp|and|the|co|company|firm|unit|bull|dealer|b)\b/g, ' ').split(/\s+/).filter(w => w.length > 1);
  let LPD = { ok: false, err: '', asOf: '', month: '', rows: [] };
  try {
    const src = $input.first().json || {};
    if (!src.ok || !Array.isArray(src.rows) || !Array.isArray(src.cols)) throw new Error('Loss pool data not readable: ' + ((src.error && (src.error.message || src.error)) || src.message || 'no rows'));
    const ix = {}; src.cols.forEach((c, i) => { ix[c] = i; });
    ['month', 'dealer', 'prinPaise', 'riskPaise', 'state'].forEach(c => { if (ix[c] == null) throw new Error('Loss pool data: column ' + c + ' missing'); });
    const g = (r, c) => (ix[c] == null ? '' : r[ix[c]]);
    const MV = (($('Read Master Sheet').first().json || {}).values) || [];
    const mdI = (MV[0] || []).map(x => String(x).trim().toLowerCase()).indexOf('dealer');
    const dash = [...new Set(MV.slice(1).map(r => String((r || [])[mdI] || '').trim()).filter(n => n && !/^open$/i.test(n)))];
    const bySq = new Map(dash.map(n => [squash(n), n]));
    const dashT = dash.map(n => [n, toks(n), squash(n)]);
    const find = raw => {
      const n = String(raw || '').trim(); if (!n) return null;
      const q = squash(n); if (!q) return null;
      if (bySq.has(q)) return bySq.get(q);
      // sheet names are often cut short ('SHREE GURU CHARAN ENTERPR'): unique dashboard name that starts with it
      if (q.length >= 8) { const pre = dashT.filter(([, , s]) => s.startsWith(q) || q.startsWith(s)); if (pre.length === 1) return pre[0][0]; }
      const t = toks(n); if (!t.length) return null;
      const hits = dashT.filter(([, y]) => y.length && y[0] === t[0] && (t.length < 2 || y.length < 2 || y[1] === t[1] || y[1].startsWith(t[1]) || t[1].startsWith(y[1])));
      return hits.length === 1 ? hits[0][0] : null;
    };
    const months = [...new Set(src.rows.map(r => String(g(r, 'month') || '')).filter(m => /^\d{4}-\d{2}$/.test(m)))].sort();
    const last = months[months.length - 1] || '';
    const unmatched = new Set();
    let monthRaw = '';
    let rows = src.rows.filter(r => !last || String(g(r, 'month')) === last).map(r => {
      const name = String(g(r, 'dealer') || '').trim();
      const dl = find(name); if (!dl && name) unmatched.add(name);
      if (!monthRaw) monthRaw = String(g(r, 'monthRaw') || '');
      const prin = (+g(r, 'prinPaise') || 0) / 100, risk = g(r, 'riskPaise') == null ? null : (+g(r, 'riskPaise') || 0) / 100;
      return [dl || '', name, String(g(r, 'state') || ''), String(g(r, 'financier') || ''), String(g(r, 'customer') || ''), String(g(r, 'location') || ''),
        String(g(r, 'model') || ''), String(g(r, 'band') || g(r, 'delay') || ''), String(g(r, 'cat') || ''), prin, g(r, 'sharePct') == null ? null : +g(r, 'sharePct'), risk, String(g(r, 'remark') || '')];
    });
    if (isDealer) { const k = squash(who.dealer); rows = rows.filter(r => r[0] && squash(r[0]) === k); }
    LPD = { ok: true, asOf: String(src.asOf || ''), month: monthRaw || last, rows };
    notes.push('loss pool lines:' + rows.length + ' (month ' + last + ')', 'matched:' + rows.filter(r => r[0]).length, 'unmatched names:' + unmatched.size + (unmatched.size ? ' (' + [...unmatched].slice(0, 30).join('; ') + ')' : ''));
  } catch (e) { LPD = { ok: false, err: e.message, asOf: '', month: '', rows: [] }; notes.push('loss pool:' + e.message); }
  
  
  return LPD;
}
