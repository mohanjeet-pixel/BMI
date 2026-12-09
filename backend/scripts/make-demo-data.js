// Creates invented sample data in backend/demo (same tab layouts as the real sheets) for DEMO_MODE.
// No real names, mail IDs or figures. Run: npm run demo-data
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'demo');
fs.mkdirSync(out, { recursive: true });
let seed = 42;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = a => a[Math.floor(rnd() * a.length)];

const ZONES = {
  North: { gm: 'Demo GM North', mail: 'gm.north@example.com', states: { 'Uttar Pradesh': ['Agra', 'Lucknow', 'Meerut', 'Varanasi'], Rajasthan: ['Jaipur', 'Jodhpur', 'Kota'], Maharashtra: ['Pune', 'Nagpur', 'Nashik'] } },
  South: { gm: 'Demo GM South', mail: 'gm.south@example.com', states: { 'Tamil Nadu': ['Coimbatore', 'Madurai', 'Salem', 'Chennai'], Karnataka: ['Bengaluru Urban', 'Mysuru', 'Belagavi'] } }
};
const OEMS = [['BULL', 0.07], ['JCB', 0.55], ['CASE', 0.07], ['MAHINDRA', 0.1], ['ACE', 0.06], ['CATERPILLAR', 0.08], ['TATA HITACHI', 0.07]];
const MONTHS = ['APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC', 'JAN', 'FEB', 'MAR'];
const FYS = [['25 - 26', 12], ['26 - 27', 8]];

const master = [['State', 'RTO', 'District', 'Year', 'Qtr', 'Month', 'Company', 'Qty', 'Bull Sales Qty', 'Zonal Head', 'State Head', 'BSE', 'Dealer', 'DSE', 'Blank', 'Zone']];
const crm = [['Unique', 'State', 'StateCode', 'District', 'DistrictCode', 'Dealer', 'DealerCode', 'ReportsTo', 'DSE', 'TM', 'AAM', 'AM (SH)', 'GM', 'Zonal Head Mail Id', 'SH Mail Id', 'Dealer Mail Id', 'TM Mail Id', 'AAM Mail Id']];
const codes = [['S.No', 'Dealer name', 'Dealer code (login ID)'], [1, 'ADMIN', 'ADMINDEMO']];
let dealerNo = 0, tmNo = 0, n = 2;

for (const [zone, Z] of Object.entries(ZONES)) {
  for (const [state, districts] of Object.entries(Z.states)) {
    const slug = state.toLowerCase().replace(/[^a-z]+/g, '');
    const sh = 'Demo SH ' + state;
    const dealer = ['Agni', 'Bharat', 'Chola', 'Deccan', 'Everest', 'Falcon'][dealerNo++] + ' Demo Earthmovers';
    codes.push([n++, dealer, 'DEALER' + dealerNo]);
    districts.forEach((district, di) => {
      const tm = di % 2 === 0 ? 'Demo TM ' + (++tmNo) : 'OPEN';
      const tmMail = tm === 'OPEN' ? '' : 'tm' + tmNo + '@example.com';
      const aam = di === 0 ? 'Demo AAM ' + state : 'OPEN';
      const aamMail = aam === 'OPEN' ? '' : 'aam.' + slug + '@example.com';
      const dse = di % 3 === 2 ? '' : 'Demo DSE ' + district;
      crm.push([state + '-' + district, state, '', district, '', dealer, dealerNo, sh, dse || 'OPEN', tm, aam, sh, Z.gm, Z.mail, 'sh.' + slug + '@example.com', '', tmMail, aamMail]);
      const rtos = [district + ' RTO', ...(rnd() > 0.5 ? [district + ' Rural RTO'] : [])];
      const size = 20 + Math.floor(rnd() * 60);
      for (const [fy, nm] of FYS) {
        for (let m = 0; m < nm; m++) {
          const season = 1 + 0.35 * Math.sin((m - 1) / 12 * 2 * Math.PI);
          for (const rto of rtos) {
            for (const [oem, share] of OEMS) {
              let s = share * (oem === 'BULL' ? (fy === '26 - 27' ? 1.25 : 1) * (zone === 'South' ? 1.4 : 0.9) : 1);
              const q = Math.round(size / rtos.length * season * s * (0.6 + rnd() * 0.8));
              if (q <= 0) continue;
              master.push([state, rto, district, fy, Math.floor(m / 3) + 1, MONTHS[m], oem, q, oem === 'BULL' ? q : 0, Z.gm, sh, '', dealer, dse, 'Not Blank', zone]);
            }
          }
        }
      }
    });
  }
}
const mail = [['ZH', 'MAIL ID', '', 'SH', 'SH Mail Id', '', 'Dealer', 'Dealer Mail Id', '', 'TM', 'TM Mail Id', 'Zone', '', 'AAM', 'AAM Mail Id', 'Zone', '', 'Admin'],
  ['', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', 'admin@example.com']];

// ---------- Parts 2-4 sample data (same shapes the ported n8n parsers produce) ----------
const dealersByState = {};
crm.slice(1).forEach(r => { (dealersByState[r[5]] = dealersByState[r[5]] || { st: r[1], d: [] }).d.push(r[3]); });
const bullBy = {};
master.slice(1).forEach(r => { if (r[6] !== 'BULL' || r[3] !== '26 - 27') return; const k = r[0] + '|' + r[2]; (bullBy[k] = bullBy[k] || Array(12).fill(0))[MONTHS.indexOf(r[5])] += r[7]; });
const m12 = f => Array.from({ length: 12 }, (_, i) => f(i));
const TGT = { rows: [], dealers: [], um: [], files: [['Demo MRM 2026-27', 1]] };
const ACT = {}, DSM = {};
for (const [name, g] of Object.entries(dealersByState)) {
  const dt = Array(12).fill(0), dl = Array(12).fill(0);
  g.d.forEach(d => {
    const b = bullBy[g.st + '|' + d] || Array(12).fill(0);
    const t = m12(i => Math.max(1, Math.round((b[i] || 3) * (1.1 + rnd() * 0.3)))), l = m12(i => Math.round(rnd() * 4));
    TGT.rows.push([g.st, d, t, l]); t.forEach((v, i) => { dt[i] += v; dl[i] += l[i]; });
  });
  TGT.dealers.push([name, g.st, g.d, dt, dl]);
  const key = name + '|' + dt.join(',');
  ACT[key] = [m12(() => 12), m12(i => (i < 8 ? 6 + Math.round(rnd() * 8) : 0))];
  DSM[key] = [m12(() => 3), m12(i => (i < 8 ? 1 + Math.round(rnd() * 2) : 0))];
}
const ASP = { rows: [], um: [], okT: true, okS: true };
crm.slice(1).forEach((r, i) => { for (let k = 0; k < 1 + (i % 3); k++) ASP.rows.push([r[1], r[3], 'Demo ASP ' + r[3] + ' ' + (k + 1), r[5], k === 2 ? 'Inactive' : 'Active', k === 1 ? 'BA' : 'ASP', '', '']); });
const dpMonths = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];
const DP = { ok: true, target: 90, months: dpMonths, cur: '2026-12', asOf: '2026-12-07', d: {} };
const SVC = { ok: true, d: {} }, SO = { status: 'ok', rows: [], hasType: true };
const DOD = { ok: true, asOf: '2026-12-07', rows: [] }, LPD = { ok: true, asOf: '2026-12-07', month: 'NOV', rows: [] };
Object.entries(dealersByState).forEach(([name, g], n) => {
  const m = dpMonths.map(() => { const b = 10 + Math.round(rnd() * 20), c = Math.round(b * (0.6 + rnd() * 0.4)); return [b, c, Math.round(c / b * 10000) / 100]; });
  const days = [1, 2, 3, 4, 5, 6, 7].map(d => { const b = 4 + Math.round(rnd() * 4), c = Math.round(b * (0.5 + rnd() * 0.5)); return ['2026-12-0' + d, b, c, Math.round(c / b * 10000) / 100]; });
  DP.d[name] = { crm: name.toUpperCase(), st: g.st.toUpperCase(), how: 'name', m, days, last: days[days.length - 1] };
  SVC.d[name] = { pop: 80 + Math.round(rnd() * 300), tech: 1 + Math.round(rnd() * 5) };
  g.d.forEach((d, i) => SO.rows.push({ d: name, a: 'Main Road, ' + d + ', ' + g.st, t: i === 0 ? 'S' : 'O', di: d, st: g.st }));
  for (let k = 0; k < 3; k++) DOD.rows.push([name, name, '2026-' + String(8 + k).padStart(2, '0') + '-15', 1200000 + Math.round(rnd() * 900000), Math.round(rnd() * 300000), 'DOC' + n + k, 'INV' + n + k, 'Demo Customer ' + (k + 1), g.st, 'Demo Area Head', '', '', '', 'Demo Bank']);
  for (let k = 0; k < 2; k++) LPD.rows.push([name, name, g.st, 'Demo Finance', 'Demo Borrower ' + (k + 1), g.d[0], 'BL-76', '90-180 days', 'Sub-standard', 300000 + Math.round(rnd() * 400000), null, null, '']);
});
const sh = Object.keys(dealersByState).map(n => dealersByState[n].st);
const CPM = { ok: true, fys: ['25-26', '26-27'], e: [], z: [], d: [] };
[...new Set(sh)].forEach((st, i) => { CPM.e.push(['Demo SH ' + st, st, 0, [st], { '25-26': m12(() => 60000 + Math.round(rnd() * 90000)), '26-27': m12(k => (k < 8 ? 55000 + Math.round(rnd() * 90000) : null)) }]); crm.slice(1).filter(r => r[1] === st).forEach(r => CPM.d.push([st, r[3], i])); });
CPM.z.push(['Demo GM North', 'Over all north', { '25-26': m12(() => 90000), '26-27': m12(k => (k < 8 ? 85000 : null)) }], ['Demo GM South', 'Over all south', { '25-26': m12(() => 80000), '26-27': m12(k => (k < 8 ? 76000 : null)) }]);
fs.writeFileSync(path.join(out, 'extras.json'), JSON.stringify({ TGT, ACT, DSM, ASP, DP, CPM, SVC, SO, DOD, LPD }));

fs.writeFileSync(path.join(out, 'master.json'), JSON.stringify(master));
fs.writeFileSync(path.join(out, 'crm-master.json'), JSON.stringify(crm));
fs.writeFileSync(path.join(out, 'mail-id.json'), JSON.stringify(mail));
fs.writeFileSync(path.join(out, 'dealer-user-name.json'), JSON.stringify(codes));
console.log('demo data written:', master.length - 1, 'Master rows,', crm.length - 1, 'CRM rows,', codes.length - 1, 'codes');
console.log('demo logins: admin@example.com (all India), gm.north@example.com, gm.south@example.com, sh.tamilnadu@example.com, tm1@example.com; dealer code DEALER1 (+ any email)');
