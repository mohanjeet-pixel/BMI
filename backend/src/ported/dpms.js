// Ported verbatim from the n8n "RTO Market Intelligence Dashboard" workflow (node: DPMS Layer). Do not edit the parsing logic here;
// change the source sheet instead. The small shim at the top gives the code the same inputs it had in n8n.
/* eslint-disable */
export function buildDpms(I) {
  const PAGE = '<html><head></head><body></body></html>';
  const NODES = { 'BULL Score Ladder Animation': { html: PAGE }, 'Read Master Sheet': { values: I.master } };
  const $ = n => ({ first: () => ({ json: NODES[n] || {} }), all: () => [{ json: NODES[n] || {} }] });
  const $input = { first: () => ({ json: I.input || {} }), all: () => [{ json: I.input || {} }] };
  const $getWorkflowStaticData = () => ({});
  // DPMS layer (03-Dec-2026): dealer-wise DPMS score from CRM - CSD MASTER, tab 'Consolidated Months - API' (gid 1695130193).
  // Fields: cDelrName (dealer), cstatename, DT (date), CallBooked, Callclosed, OTSC (= DPMS score %). Target is 90 for every dealer.
  // Month-end rows give the last 6 months bars; rows of the latest month give the daily line; the latest date is the KPI value.
  // OTSC blank but calls booked: score = closed / booked x 100 (closed blank = 0). No calls: no score (never assumed).
  // CRM dealer names are matched to dashboard dealers (Master sheet): alias table first, then same name ignoring
  // punctuation / Pvt / Ltd / M/s, then a close spelling in the same state. Unmatched names are listed in dpmsNotes.
  // Adds: dealer popup DPMS card (latest score, 6-month bars, this-month daily line, target line) and a DPMS view on the
  // Traditional maps (district / state value = calls closed / booked of the dealers serving it, latest date).
  const DPMS_TARGET = 90;
  const ALIAS = { 'LRN MOTORS': 'LRN Motors Salem', 'LRN MOTORS UNIT-2': 'LRN Motors Trichy', 'GANAPATI INTERNATIONAL AMBASSA': 'GANPATI INTERNATIONAL' };
  // DPMS dealer matcher: CRM cDelrName -> dashboard dealer name. Used in the n8n node (server side).
  function dpNorm(s){return String(s||'').toLowerCase().replace(/&/g,' and ').replace(/\bm\s*\/\s*s\.?/g,' ').replace(/[^a-z0-9]+/g,' ')
    .replace(/\b(pvt|private|privtae|ltd|limited|llp|and|the|co|company|firm|unit|bull)\b/g,' ').replace(/\s+/g,' ').trim();}
  function dpSquash(s){return dpNorm(s).replace(/ /g,'');}
  function dpStateKey(s){s=String(s||'').toLowerCase().replace(/\(.*?\)/g,'').replace(/\s+-\s+.*$/,'').replace(/&/g,'and').replace(/[^a-z]/g,'');
    const A={orissa:'odisha',uttaranchal:'uttarakhand',jammuandkashmir:'jammuandkashmir'};return A[s]||s;}
  function lev(a,b){const m=a.length,n=b.length;if(!m)return n;if(!n)return m;let p=[...Array(n+1).keys()];for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c;}return p[n];}
  // returns Map crmName -> {dealer, how}
  function dpMatch(crm, dash, alias){ // crm: [{name,st}], dash: [{name,sts:[...]}], alias: {crmName:dashName}
    const out=new Map(), used=new Set();
    const dashBy=new Map(dash.map(d=>[d.name,d]));
    crm.forEach(c=>{const a=alias[c.name];if(a&&dashBy.has(a)){out.set(c.name,{dealer:a,how:'alias'});used.add(a);}});
    // pass 1: exact squashed name
    crm.forEach(c=>{if(out.has(c.name))return;const q=dpSquash(c.name);const hits=dash.filter(d=>!used.has(d.name)&&dpSquash(d.name)===q);
      if(hits.length===1){out.set(c.name,{dealer:hits[0].name,how:'name'});used.add(hits[0].name);}});
    // pass 2: same state, close spelling (edit distance <= 20% of length) or one name contains the other
    crm.forEach(c=>{if(out.has(c.name))return;const q=dpSquash(c.name);const sk=dpStateKey(c.st);
      const cand=dash.filter(d=>!used.has(d.name)).map(d=>{const z=dpSquash(d.name);const dist=lev(q,z);const inc=(q.length>=6&&z.length>=6)&&(q.indexOf(z)>=0||z.indexOf(q)>=0);
        const same=d.sts.some(s=>dpStateKey(s)===sk);return {d,dist,inc,same,ok:(dist<=Math.max(2,Math.round(Math.max(q.length,z.length)*0.2)))||inc};}).filter(x=>x.ok);
      const ss=cand.filter(x=>x.same).sort((a,b)=>a.dist-b.dist);
      let pick=null;if(ss.length===1||(ss.length>1&&ss[0].dist<ss[1].dist))pick=ss[0];else if(!ss.length&&cand.length===1)pick=cand[0];
      if(pick){out.set(c.name,{dealer:pick.d.name,how:pick.same?'fuzzy':'fuzzy-other-state'});used.add(pick.d.name);}});
    return out;
  }
  
  const item = $('BULL Score Ladder Animation').first().json || {};
  const prev = String(item.html || '');
  let html = prev;
  const notes = [];
  const swap = (a, b, label, expect) => {
    const n = html.split(a).length - 1;
    if (!n || (expect && n !== expect)) throw new Error('anchor ' + label + ' found ' + n);
    html = html.split(a).join(b); notes.push(label + ':' + n);
  };
  const num = v => { if (v === '' || v == null) return null; const n = typeof v === 'number' ? v : Number(String(v).replace(/,/g, '').replace('%', '')); return isFinite(n) ? n : null; };
  const toDate = v => {
    if (typeof v === 'number' && v > 20000) { const d = new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 86400000); return d.toISOString().slice(0, 10); }
    const s = String(v || '').trim(); if (!s) return null;
    let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return m[1] + '-' + m[2] + '-' + m[3];
    m = s.match(/^(\d{1,2})[-\/ ]([A-Za-z]{3})[A-Za-z]*[-\/ ](\d{4})$/);
    if (m) { const mi = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'].indexOf(m[2].toLowerCase()); if (mi >= 0) return m[3] + '-' + String(mi + 1).padStart(2, '0') + '-' + String(m[1]).padStart(2, '0'); }
    m = s.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/); if (m) return m[3] + '-' + String(m[2]).padStart(2, '0') + '-' + String(m[1]).padStart(2, '0');
    return null;
  };
  let DP = { ok: false, target: DPMS_TARGET, err: '' };
  try {
    // ---- 1. DPMS rows ----
    const src = $input.first().json || {};
    const V = Array.isArray(src.values) ? src.values : [];
    if (!V.length) throw new Error('DPMS sheet not readable: ' + ((src.error && (src.error.message || src.error)) || 'no rows'));
    let hr = -1; for (let i = 0; i < Math.min(10, V.length); i++) { const r = (V[i] || []).map(x => String(x).trim().toLowerCase()); if (r.indexOf('cdelrname') >= 0 && r.indexOf('otsc') >= 0) { hr = i; break; } }
    if (hr < 0) throw new Error('DPMS sheet: header cDelrName / OTSC not found');
    const H = V[hr].map(x => String(x).trim().toLowerCase());
    const ci = n => H.indexOf(n.toLowerCase());
    const C = { code: ci('cDelrCode'), name: ci('cDelrName'), st: ci('cstatename'), dt: ci('DT'), b: ci('CallBooked'), c: ci('Callclosed'), s: ci('OTSC') };
    ['name', 'dt', 's'].forEach(k => { if (C[k] < 0) throw new Error('DPMS sheet: column ' + k + ' missing'); });
    const by = new Map(); let maxD = '', computed = 0, badDate = 0;
    for (let i = hr + 1; i < V.length; i++) {
      const r = V[i] || []; const name = String(r[C.name] || '').trim(); if (!name) continue;
      const d = toDate(r[C.dt]); if (!d) { if (String(r[C.dt] || '').trim()) badDate++; continue; }
      const b = C.b >= 0 ? num(r[C.b]) : null, c = C.c >= 0 ? num(r[C.c]) : null; let s = num(r[C.s]);
      if (s == null && b > 0) { s = Math.round((c || 0) / b * 10000) / 100; computed++; }
      const key = (C.code >= 0 && String(r[C.code] || '').trim()) || name.toUpperCase();
      let o = by.get(key); if (!o) { o = { name, st: C.st >= 0 ? String(r[C.st] || '').trim() : '', rows: new Map() }; by.set(key, o); }
      o.rows.set(d, [d, b, c, s]); if (d > maxD) maxD = d;
    }
    if (!by.size) throw new Error('DPMS sheet: no dated rows');
    const cur = maxD.slice(0, 7);
    const mset = new Set(); by.forEach(o => o.rows.forEach((v, d) => { if (d.slice(0, 7) < cur) mset.add(d.slice(0, 7)); }));
    const months = [...mset].sort().slice(-6);
    // ---- 2. dashboard dealers from the Master sheet ----
    const MV = (($('Read Master Sheet').first().json || {}).values) || [];
    const mh = (MV[0] || []).map(x => String(x).trim().toLowerCase());
    const mdI = mh.indexOf('dealer'), msI = mh.indexOf('state');
    const dm = new Map();
    for (let i = 1; i < MV.length; i++) { const r = MV[i] || []; const n = String(r[mdI] || '').trim(); if (!n || /^open$/i.test(n)) continue; let x = dm.get(n); if (!x) { x = new Set(); dm.set(n, x); } x.add(String(r[msI] || '').trim()); }
    const dash = [...dm].map(([name, s]) => ({ name, sts: [...s] }));
    const crm = [...by.values()].map(o => ({ name: o.name, st: o.st }));
    const M = dpMatch(crm, dash, ALIAS);
    // ---- 3. per dealer series ----
    const d = {}; const crmUn = [];
    by.forEach(o => {
      const hit = M.get(o.name); if (!hit) { crmUn.push(o.name + ' (' + o.st + ')'); return; }
      const rows = [...o.rows.values()].sort((a, b) => a[0] < b[0] ? -1 : 1);
      const m = months.map(ym => { const r = rows.filter(x => x[0].slice(0, 7) === ym).pop(); return r ? [r[1], r[2], r[3]] : null; });
      const days = rows.filter(x => x[0].slice(0, 7) === cur);
      const last = rows[rows.length - 1];
      if (d[hit.dealer]) { notes.push('two CRM dealers for ' + hit.dealer); return; }
      d[hit.dealer] = { crm: o.name, st: o.st, how: hit.how, m, days, last };
    });
    const used = new Set(Object.keys(d));
    DP = { ok: true, target: DPMS_TARGET, months, cur, asOf: maxD, d };
    notes.push('rows-dealers:' + by.size, 'matched:' + used.size, 'computedScores:' + computed, 'badDates:' + badDate, 'asOf:' + maxD, 'months:' + months.join(','));
    if (crmUn.length) notes.push('CRM not matched: ' + crmUn.join('; '));
    const dashUn = dash.filter(x => !used.has(x.name)).map(x => x.name);
    if (dashUn.length) notes.push('dashboard dealers without DPMS: ' + dashUn.join('; '));
  } catch (e) { DP = { ok: false, target: DPMS_TARGET, err: e.message }; notes.push('data:' + e.message); }
  
  return DP;
}
