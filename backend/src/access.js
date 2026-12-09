// Who may see what. Same rules as the live n8n dashboard (v48+):
//  - Admin (all-India + view history): Google accounts under the heading 'Admin' in the 'Mail Id' tab, or rows in the dealer
//    access-code tab whose dealer name is ADMIN / MD / ALL INDIA / PAN INDIA with an email in the code column.
//  - Territory: a mail ID in CRM MASTER (Zonal Head / SH / TM / AAM Mail Id) sees only the districts mapped to it.
//  - Dealer: an access code from the dealer tab sees only that dealer's rows.
//  - Anyone else is refused. Sheets are re-read every ACCESS_CACHE_SECONDS, so changes apply within a minute.
import crypto from 'node:crypto';
import { cfg } from './config.js';
import { readRanges } from './sheets.js';

export const sq = s => String(s == null ? '' : s).toLowerCase().replace(/&/g, ' and ').replace(/\bm\s*\/\s*s\.?/g, ' ').replace(/[^a-z0-9]+/g, '');
const okEmail = e => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
const ADMIN_NAME = /^(admin|md|all india|pan india)$/i;
export const codeKey = code => crypto.createHmac('sha256', cfg.sessionSecret).update('code|' + String(code).trim().toLowerCase()).digest('hex');

function emailsIn(cell) {
  return String(cell == null ? '' : cell).split(/[,;\s/]+/).map(x => x.trim().toLowerCase()).filter(okEmail);
}

export function buildAccess(crm, mailId, codeRows) {
  const admins = new Set();
  const territory = new Map();
  const crmStates = new Set();
  const codes = new Map();
  let mapOk = false;

  // ---- Admin column of the 'Mail Id' tab ----
  for (let i = 0; i < Math.min(3, mailId.length); i++) {
    const c = (mailId[i] || []).findIndex(x => String(x == null ? '' : x).trim().toLowerCase() === 'admin');
    if (c < 0) continue;
    for (let r = i + 1; r < mailId.length; r++) emailsIn((mailId[r] || [])[c]).forEach(e => admins.add(e));
    break;
  }

  // ---- CRM MASTER mail-ID columns ----
  const h = (crm[0] || []).map(x => String(x == null ? '' : x).trim().toLowerCase());
  const iS = h.indexOf('state'), iD = h.indexOf('district'), iDl = h.indexOf('dealer'), iGM = h.indexOf('gm'), iSH = h.indexOf('am (sh)');
  const MC = [['zonal head mail id', 'GM'], ['sh mail id', 'SH'], ['tm mail id', 'TM'], ['aam mail id', 'AAM']]
    .map(x => [h.indexOf(x[0]), x[1]]).filter(x => x[0] >= 0);
  if (iS >= 0 && iD >= 0 && MC.length) {
    mapOk = true;
    for (let i = 1; i < crm.length; i++) {
      const r = crm[i] || [];
      const st = String(r[iS] == null ? '' : r[iS]).trim(), di = String(r[iD] == null ? '' : r[iD]).trim();
      if (!st || !di) continue;
      crmStates.add(sq(st));
      const dl = iDl >= 0 ? String(r[iDl] == null ? '' : r[iDl]).trim() : '';
      const nm = c => { const v = String(c >= 0 && r[c] != null ? r[c] : '').trim(); return v && !/^open$/i.test(v) ? v : ''; };
      for (const [col, role] of MC) {
        for (const em of emailsIn(r[col])) {
          let a = territory.get(em);
          if (!a) { a = { roles: new Set(), keys: new Set(), dealers: new Set(), gm: new Set(), sh: new Set() }; territory.set(em, a); }
          a.roles.add(role); a.keys.add(st + '|' + di);
          if (dl && !/^open$/i.test(dl)) a.dealers.add(dl);
          if (role === 'GM' && nm(iGM)) a.gm.add(nm(iGM));
          if (role === 'SH' && nm(iSH)) a.sh.add(nm(iSH));
        }
      }
    }
  }

  // ---- dealer access codes ----
  let hr = -1, cN = -1, cC = -1;
  for (let i = 0; i < Math.min(5, codeRows.length) && hr < 0; i++) {
    const hh = (codeRows[i] || []).map(x => String(x == null ? '' : x).trim().toLowerCase());
    const n = hh.findIndex(x => x.includes('dealer name'));
    const k = hh.findIndex(x => x.includes('code') && !x.includes('checked') && !x.includes('found'));
    if (n >= 0 && k >= 0) { hr = i; cN = n; cC = k; }
  }
  if (hr >= 0) {
    const seen = new Map();
    for (let i = hr + 1; i < codeRows.length; i++) {
      const r = codeRows[i] || [];
      const name = String(r[cN] == null ? '' : r[cN]).trim(), code = String(r[cC] == null ? '' : r[cC]).trim().toLowerCase();
      if (!name || !code) continue;
      if (code.includes('@')) { if (ADMIN_NAME.test(name) && okEmail(code)) admins.add(code); continue; }
      const k = codeKey(code);
      seen.set(k, seen.has(k) ? null : name); // a code used twice is ignored
    }
    seen.forEach((name, k) => {
      if (!name) return;
      codes.set(k, ADMIN_NAME.test(name) ? { role: 'admin', name } : { role: 'dealer', name, dealer: name });
    });
  }

  return { admins, territory, crmStates, codes, mapOk, codesOk: hr >= 0 };
}

let cached = null, cachedAt = 0, pending = null;
export async function getAccess() {
  if (cached && Date.now() - cachedAt < cfg.accessCacheSeconds * 1000) return cached;
  if (pending) return pending;
  pending = (async () => {
    const [crm, mailId] = await readRanges(cfg.marketingSheetId, [cfg.crmRange, cfg.mailIdRange], cfg.accessCacheSeconds);
    let codeRows = [];
    if (cfg.dealerSheetId || cfg.demo) {
      try { [codeRows] = await readRanges(cfg.dealerSheetId || 'demo', [cfg.dealerCodesRange], cfg.accessCacheSeconds); } catch (e) { codeRows = []; }
    }
    cached = buildAccess(crm || [], mailId || [], codeRows || []);
    cachedAt = Date.now();
    return cached;
  })().finally(() => { pending = null; });
  return pending;
}

// Resolve the signed-in identity (from the session) to a user with role and scope; null = no access.
export function resolveUser(identity, access) {
  const email = String(identity.email || '').toLowerCase();
  if (identity.code) {
    const c = access.codes.get(identity.code);
    if (!c) return { denied: access.codesOk ? 'codechanged' : 'codesdown' };
    return { email, name: c.name, role: c.role, admin: c.role === 'admin', dealer: c.dealer || '', via: 'code' };
  }
  if (access.admins.has(email)) return { email, name: identity.name || '', role: 'admin', admin: true, via: 'google' };
  const t = access.territory.get(email);
  if (t) {
    const roles = ['GM', 'SH', 'AAM', 'TM'].filter(x => t.roles.has(x));
    return {
      email, name: identity.name || '', role: 'territory', admin: false, via: 'google',
      territory: {
        roles, keys: [...t.keys].sort(), dealers: [...t.dealers].sort(), gm: [...t.gm], sh: [...t.sh], states: [...access.crmStates],
        label: roles.join(' / ') + ' · ' + t.keys.size + ' district' + (t.keys.size === 1 ? '' : 's')
      }
    };
  }
  if (!access.mapOk) return { denied: 'mapdown' };
  return { denied: email.endsWith('@' + cfg.staffDomain) ? 'notmapped' : 'notstaff' };
}
