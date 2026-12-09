// Ported from the n8n nodes 'Activity Box Update' and 'DSE Productivity': dealer blocks of the state MRM planning sheets,
// rows 'Activity - T' / 'Activity - A' and 'DSE - T' / 'DSE - A' (Apr..Mar, FY 2026-27). Keyed like the n8n page:
// dealer name + '|' + the dealer's monthly target (so two dealers with the same name in different files stay apart).
/* eslint-disable */
export function buildActDse(items, TGT) {
  const clean = v => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
  const isNum = v => typeof v === 'number' || (typeof v === 'string' && v.trim() !== '' && !isNaN(Number(v.replace(/,/g, ''))));
  const num = v => { if (v === '' || v == null) return 0; if (typeof v === 'number') return v; const n = Number(String(v).replace(/,/g, '')); return isNaN(n) ? 0 : n; };
  const oldFY = l => /(^|[^0-9])(2[0-5])\s*-\s*(2[1-6])([^0-9]|$)|20(1[0-9]|2[0-5])\s*-/.test(l) && !/26\s*-\s*27/.test(l);
  const found = { act: new Map(), dse: new Map() };
  (items || []).forEach(it => {
    (it.valueRanges || []).forEach(vr => {
      const V = vr.values || [];
      const blocks = []; let cur = null;
      for (let i = 0; i < V.length; i++) {
        const r = V[i] || [];
        let started = false;
        for (let L = 2; L < r.length; L++) {
          const s = clean(r[L]).toLowerCase();
          if (s.startsWith('industry volume') && !oldFY(s) && r.slice(L + 1, L + 13).some(isNum)) {
            let name = '';
            for (let k = L - 1; k >= Math.max(0, L - 3); k--) { const c = clean(r[k]); if (c && !isNum(c)) { name = c; break; } }
            cur = { name, row: i, L, labels: [] }; blocks.push(cur); started = true; break;
          }
        }
        if (!started && cur) {
          const L = cur.L, lab = clean(r[L]), ll = lab.toLowerCase();
          if (lab) cur.labels.push(lab);
          const m12 = () => { const a = []; for (let j = 1; j <= 12; j++) a.push(num(r[L + j])); return a; };
          if (ll.startsWith('target sales') && !cur.tgt) cur.tgt = m12();
          if (/^activity\s*-\s*t$/.test(ll) && !cur.at) cur.at = m12();
          if (/^activity\s*-\s*a$/.test(ll) && !cur.aa) cur.aa = m12();
          if (/^dse\s*-\s*t$/.test(ll) && !cur.dt) cur.dt = m12();
          if (/^dse\s*-\s*a$/.test(ll) && !cur.da) cur.da = m12();
        }
      }
      blocks.forEach(b => {
        if (!b.labels.some(x => /^dse/i.test(x) || /^customer in touch/i.test(x))) return;
        let name = b.name;
        if (!name || isNum(name)) {
          for (let i = b.row - 1; i >= Math.max(0, b.row - 4) && !name; i--) { const r = V[i] || []; for (let k = b.L - 1; k >= Math.max(0, b.L - 5); k--) { const c = clean(r[k]); if (c && !isNum(c) && !/^(dse|industry|#ref)/i.test(c)) { name = c; break; } } }
        }
        if (!name) return;
        const key = name + '|' + (b.tgt || new Array(12).fill(0)).join(',');
        const z = () => new Array(12).fill(0);
        if (b.at || b.aa) found.act.set(key, [b.at || z(), b.aa || z()]);
        if (b.dt || b.da) found.dse.set(key, [b.dt || z(), b.da || z()]);
      });
    });
  });
  const ACT = {}, DSM = {};
  (TGT.dealers || []).forEach(d => {
    const k = d[0] + '|' + (d[3] || []).join(',');
    if (found.act.has(k)) ACT[k] = found.act.get(k);
    if (found.dse.has(k)) DSM[k] = found.dse.get(k);
  });
  return { ACT, DSM };
}

// Ported from 'Showroom & Outlet Pins': rows of the dealer details sheet (first tab): Dealer Name, Address, Type, District, State.
export function buildShowrooms(values) {
  values = Array.isArray(values) ? values : [];
  const clean = v => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
  const head = (values[0] || []).map(h => clean(h).toLowerCase());
  const col = (...ks) => head.findIndex(h => ks.some(k => h.indexOf(k) >= 0));
  const cN = col('dealer'), cA = col('address'), cT = col('type', 'category'), cD = col('district'), cS = col('state');
  const rows = [];
  for (let r = 1; r < values.length; r++) {
    const v = values[r] || [];
    const d = clean(v[cN]), a = clean(v[cA]);
    if (!d || !a) continue;
    const t = clean(cT >= 0 ? v[cT] : '').toLowerCase();
    rows.push({ d, a, t: t.indexOf('show') >= 0 ? 'S' : t.indexOf('outlet') >= 0 ? 'O' : '', di: clean(cD >= 0 ? v[cD] : ''), st: clean(cS >= 0 ? v[cS] : '') });
  }
  return { status: values.length ? 'ok' : 'empty', rows, hasType: cT >= 0 };
}
