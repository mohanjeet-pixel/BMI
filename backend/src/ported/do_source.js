// DO outstanding, read directly from Google Sheets (no n8n). Same rules as the n8n workflow
// 'AI Command Center - DO Outstanding Data' (Build DO Data -> Add Remarks -> Add Customer Name -> Add Escalation):
//  - DO sheet: tab whose name starts with 'ZFI' (SAP extract) = master list; blank details filled from the old 'Sheet1 (1)' tab
//    (sheetId 423475586) for the same accounting doc; grand-total line is not a DO.
//  - 'remarks' tab (sheetId 1764067011): remarks, commitment date, payment received ... keyed by accounting doc.
//  - 'DO OUTSTANDING LIST' sheet: retail (end) customer name by invoice / Bill No, then SO no.
//  - 'finance_approvals' tab: finance decisions (payment verified / rejected).
//  The escalation level text came from an n8n data table ('DO Escalation Ladder'); it is not available outside n8n, so
//  escText is left blank here.
// Output: { ok, asOf, today, cols, rows, ... } with the same columns as the n8n endpoint, so ported/do.js can read it.

const OLD_SHEET_ID = 423475586, REMARKS_SHEET_ID = 1764067011;
const norm = s => String(s == null ? '' : s).trim().toLowerCase().replace(/[_\s]+/g, ' ');
const cell = (r, i) => (((r && r.values) || [])[i]) || {};
const txt = (r, i) => { if (i < 0) return ''; const v = cell(r, i); return v.formattedValue == null ? '' : String(v.formattedValue).trim(); };
function num(r, i) {
  if (i < 0) return null; const v = cell(r, i);
  if (v.effectiveValue && typeof v.effectiveValue.numberValue === 'number') return v.effectiveValue.numberValue;
  const s = txt(r, i).replace(/[,\s₹]/g, ''); if (s === '' || !/^-?\d+(\.\d+)?$/.test(s)) return null; return Number(s);
}
const serialToIso = n => new Date(Math.round((n - 25569) * 86400000)).toISOString().slice(0, 10);
function isoOf(r, i) {
  if (i < 0) return '';
  const v = cell(r, i), s = txt(r, i);
  let m = s.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (m) return m[1] === '0000' ? '' : m[1] + '-' + m[2] + '-' + m[3];
  if (v.effectiveValue && typeof v.effectiveValue.numberValue === 'number') return serialToIso(v.effectiveValue.numberValue);
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); if (m) return m[3] + '-' + ('0' + m[1]).slice(-2) + '-' + ('0' + m[2]).slice(-2);
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return m[0];
  return '';
}
const pad10 = d => { d = String(d || '').trim(); return /^\d{1,9}$/.test(d) ? ('0000000000' + d).slice(-10) : d; };

function readTab(tab) {
  const grid = ((tab.data || [])[0] || {}).rowData || [];
  let hIdx = -1, H = [];
  for (let i = 0; i < Math.min(grid.length, 15); i++) {
    const row = ((grid[i] || {}).values || []).map(v => norm(v && v.formattedValue));
    if (row.indexOf('amount') >= 0 && row.some(h => /^(document|doc) date$/.test(h))) { hIdx = i; H = row; break; }
  }
  if (hIdx < 0) throw new Error("DO sheet '" + ((tab.properties || {}).title || '') + "': header row (Amount / Doc Date) not found");
  const col = re => { for (let i = 0; i < H.length; i++) if (re.test(H[i])) return i; return -1; };
  const C = { cust: col(/^customer( code)?$/), name: col(/^customer name$/), inv: col(/^invoice( no)?/), so: col(/^so( no)?\b/), area: col(/^area head/), doc: col(/^accounting doc/), fy: col(/^fiscal/), date: col(/^(document|doc) date$/), amt: col(/^amount$/), due: col(/^due date$/), region: col(/^text$/), state: col(/^state$/), ba: col(/^business area/), bank: col(/^payment terms/) };
  const recs = []; let total = null;
  for (let i = hIdx + 1; i < grid.length; i++) {
    const r = grid[i], amt = num(r, C.amt);
    const doc = txt(r, C.doc), cust = txt(r, C.cust), inv = txt(r, C.inv), dt = txt(r, C.date);
    const anyText = ['cust', 'name', 'inv', 'so', 'area', 'doc', 'date', 'region', 'state', 'bank'].some(k => C[k] >= 0 && txt(r, C[k]) !== '');
    if (amt == null && !anyText) continue;
    if (amt != null && !doc && !cust && !inv && !dt) { total = amt; continue; }
    const due = txt(r, C.due);
    recs.push({ row: i + 1, iso: isoOf(r, C.date), amt, cust, name: txt(r, C.name), inv, so: txt(r, C.so), area: txt(r, C.area), doc: pad10(doc), fy: txt(r, C.fy), region: txt(r, C.region), state: txt(r, C.state), ba: txt(r, C.ba), bank: txt(r, C.bank), due: /^0+$/.test(due) ? '' : due });
  }
  return { recs, total, title: (tab.properties || {}).title || '' };
}

const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const p2 = n => ('0' + n).slice(-2);
function isoDate(r, i) {
  const v = cell(r, i), s = txt(r, i);
  if (!s) return '';
  if (v.effectiveValue && typeof v.effectiveValue.numberValue === 'number' && v.effectiveValue.numberValue > 30000) return new Date(Math.round((v.effectiveValue.numberValue - 25569) * 864e5)).toISOString().slice(0, 10);
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return m[1] + '-' + p2(m[2]) + '-' + p2(m[3]);
  m = s.match(/^(\d{4})(\d{2})(\d{2})$/); if (m) return m[1] + '-' + m[2] + '-' + m[3];
  m = s.match(/^(\d{1,2})[/](\d{1,2})[/](\d{4})$/); if (m) return m[3] + '-' + p2(m[1]) + '-' + p2(m[2]);
  m = s.match(/^(\d{1,2})[-.](\d{1,2})[-.](\d{4})$/); if (m) return m[3] + '-' + p2(m[2]) + '-' + p2(m[1]);
  m = s.match(/^(\d{1,2})[-\s/]([a-z]{3})[a-z]*[-\s/,]*(\d{4})$/i); if (m && MON[m[2].toLowerCase()]) return m[3] + '-' + p2(MON[m[2].toLowerCase()]) + '-' + p2(m[1]);
  return s;
}

// doBook: spreadsheets.get(includeGridData) of the DO sheet; custBook: same for 'DO OUTSTANDING LIST' (or null);
// finValues: values of finance_approvals!A1:H (or [])
export function buildDoJson(doBook, custBook, finValues) {
  const sheets = (doBook && doBook.sheets) || [];
  const zfi = sheets.find(s => s.properties && /^zfi/i.test(String(s.properties.title || '').trim()));
  const oldSh = sheets.find(s => s.properties && s.properties.sheetId === OLD_SHEET_ID);
  const sh = zfi || oldSh;
  if (!sh) throw new Error("DO sheet not found: no tab starting with 'ZFI' and no 'Sheet1 (1)'");
  const main = readTab(sh);
  const issues = [];
  let filled = 0, invFix = 0;
  if (zfi && oldSh) {
    let old = null; try { old = readTab(oldSh); } catch (e) { issues.push("Old tab 'Sheet1 (1)' could not be read: " + e.message); }
    if (old) {
      const O = {}; old.recs.forEach(o => { if (o.doc) O[o.doc] = o; });
      main.recs.forEach(x => {
        const o = O[x.doc];
        if (x.cust && !x.inv && ((o && x.cust === o.inv) || /^14\d{8}$/.test(x.cust))) { x.inv = x.cust; x.cust = ''; invFix++; }
        if (!o) return;
        let used = false;
        ['cust', 'name', 'inv', 'so', 'area', 'region', 'state', 'bank', 'ba'].forEach(k => { if (!x[k] && o[k]) { x[k] = o[k]; used = true; } });
        if (used) filled++;
      });
    }
  }
  const rows = [];
  main.recs.forEach(x => { if (x.amt == null) return; rows.push([x.row, x.iso, x.amt, x.cust, x.name, x.inv, x.so, x.area, x.doc, x.fy, x.region, x.state, x.ba, x.bank, x.due]); });
  const now = new Date(Date.now() + 330 * 60000);
  const out = {
    ok: true, asOf: now.toISOString().slice(0, 16).replace('T', ' ') + ' IST', today: now.toISOString().slice(0, 10), sheetTitle: main.title,
    cols: ['sheetRow', 'docDate', 'amount', 'customer', 'customerName', 'invoiceNo', 'soNo', 'areaHead', 'accountingDoc', 'fiscalYear', 'region', 'state', 'businessArea', 'bank', 'dueDate'],
    rows, count: rows.length, sheetTotal: main.total, issues
  };

  // remarks
  const rm = sheets.find(s => s.properties && s.properties.sheetId === REMARKS_SHEET_ID) || sheets.find(s => s.properties && String(s.properties.title).trim().toLowerCase() === 'remarks');
  const numCell = (r, i) => { const v = cell(r, i); if (v.effectiveValue && typeof v.effectiveValue.numberValue === 'number') return v.effectiveValue.numberValue; const s = txt(r, i).replace(/[,\s₹]/g, ''); return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : ''; };
  const M = {};
  if (rm) {
    const g = ((rm.data || [])[0] || {}).rowData || [];
    if (txt(g[0], 0).toLowerCase() === 'accounting doc') for (let i = 1; i < g.length; i++) {
      let k = txt(g[i], 0); if (!k) continue;
      if (/^\d{1,9}$/.test(k)) k = ('0000000000' + k).slice(-10);
      M[k] = [txt(g[i], 12), isoDate(g[i], 13), txt(g[i], 14), txt(g[i], 15), txt(g[i], 11), txt(g[i], 16), txt(g[i], 17), isoDate(g[i], 20), txt(g[i], 21), txt(g[i], 22), numCell(g[i], 23)];
    }
  }
  let ix = {}; out.cols.forEach((c, i) => { ix[c] = i; });
  out.rows = out.rows.map(r => { const k = r[ix.accountingDoc] || (r[ix.invoiceNo] ? 'INV ' + r[ix.invoiceNo] : 'ROW ' + r[ix.sheetRow]); return r.concat([k], M[k] || ['', '', '', '', '', '', '', '', '', '', '']); });
  out.cols = out.cols.concat(['key', 'remarks', 'commitDate', 'remarkBy', 'remarkAt', 'firstSeen', 'alert48', 'esc72', 'paidOn', 'payRef', 'payMail', 'payAmt']);

  // end customer name from 'DO OUTSTANDING LIST'
  const n2 = s => String(s == null ? '' : s).trim().toLowerCase().replace(/[_\s.]+/g, ' ').trim();
  const key = s => { const d = String(s == null ? '' : s).replace(/\D/g, '').replace(/^0+/, ''); return d.length >= 6 ? d : ''; };
  const byInv = {}, bySo = {};
  const put = (Mp, k, name) => { if (k && name) Mp[k] = { name }; };
  ((custBook && custBook.sheets) || []).forEach(s => {
    const g = ((s.data || [])[0] || {}).rowData || [];
    let h = -1, H = [];
    for (let i = 0; i < Math.min(g.length, 15); i++) {
      const row = ((g[i] || {}).values || []).map(v => n2(v && v.formattedValue));
      if (row.some(x => x === 'customer name') && row.some(x => /^(bill no|invoice no|invoice number|so no|so number|sales order|sale order)/.test(x))) { h = i; H = row; break; }
    }
    if (h < 0) return;
    const cN = H.indexOf('customer name'), cI = H.findIndex(x => /^(bill no|invoice no|invoice number)/.test(x)), cS = H.findIndex(x => /^(so no|so number|sales order|sale order)/.test(x));
    for (let i = h + 1; i < g.length; i++) { const name = txt(g[i], cN); if (!name) continue; put(byInv, key(txt(g[i], cI)), name); put(bySo, key(txt(g[i], cS)), name); }
  });
  out.rows = out.rows.map(r => { const m = byInv[key(r[ix.invoiceNo])] || bySo[key(r[ix.soNo])]; return r.concat([m ? m.name : '']); });
  out.cols = out.cols.concat(['endCustomer']);

  // payment verification from finance_approvals (escalation ladder text is n8n-only: left blank)
  const tx = v => String(v == null ? '' : v).trim();
  const nm = v => Number(String(v == null ? '' : v).replace(/[^0-9.-]/g, '')) || 0;
  const ALL = (finValues || []).slice(1).map((r, i) => ({ id: i + 2, doc: tx(r[0]), pay_ref: tx(r[1]), amount: nm(r[2]), decision: tx(r[3]), finance_remark: tx(r[4]), verified_by: tx(r[5]), verified_at: tx(r[6]) })).filter(x => x.doc);
  const T = ALL.filter(x => x.decision.toLowerCase() !== 'rejected');
  const LAST = {}; ALL.forEach(x => { if (!LAST[x.doc] || x.id > LAST[x.doc].id) LAST[x.doc] = x; });
  ix = {}; out.cols.forEach((c, i) => { ix[c] = i; });
  out.rows = out.rows.map(r => {
    const doc = r[ix.key], paid = r[ix.paidOn], ref = String(r[ix.payRef] || ''), total = nm(r[ix.payAmt]) || (paid ? nm(r[ix.amount]) : 0);
    const tick = paid ? T.find(t => t.doc === doc && t.pay_ref === ref && Math.abs(t.amount - total) < 0.01) : null;
    const ld = LAST[doc];
    const finNote = ld && ld.decision.toLowerCase() === 'rejected' ? ld.verified_by.replace(/@bullmachine\.com$/i, '') + ' ' + ld.verified_at + ': ' + ld.finance_remark : '';
    return r.concat(['', paid ? (tick ? 'ok' : 'wait') : '', tick ? tick.verified_by + ' ' + tick.verified_at : '', finNote]);
  });
  out.cols = out.cols.concat(['escText', 'payState', 'verBy', 'finNote']);
  if (filled) out.issues.unshift(filled + ' DO(s): details taken from the old tab');
  if (invFix) out.issues.unshift(invFix + ' DO(s): customer column held invoice numbers');
  return out;
}
