// Server-side scoping (same rules as 'Scope Rows' in the n8n dashboard): the browser only ever receives the rows the person may see.
//  - admin: all rows
//  - dealer: rows whose Dealer column is that dealer
//  - territory: rows of the districts mapped to the person's mail ID in CRM MASTER (State + District; district name alone when the
//    Master state is spelt differently from every CRM MASTER state), plus rows whose Zonal Head / State Head names a GM / SH login.
import { sq } from './access.js';

export function makeFilter(head, user) {
  const ix = name => head.indexOf(name);
  const iD = ix('dealer'), iS = ix('state'), iDi = ix('district'), iZH = ix('zonal head'), iSH = ix('state head');
  if (user.role === 'admin') return () => true;
  if (user.role === 'dealer') {
    if (iD < 0) throw new Error('Dealer column not found in Master sheet');
    const want = sq(user.dealer);
    return r => sq(r[iD]) === want;
  }
  if (user.role === 'territory') {
    const T = user.territory || {};
    if (!(T.keys || []).length) throw new Error('No districts mapped');
    if (iS < 0 || iDi < 0) throw new Error('State / District column not found in Master sheet');
    const K = new Set(), DONLY = new Set();
    T.keys.forEach(k => { const p = String(k).split('|'); K.add(sq(p[0]) + '|' + sq(p[1])); DONLY.add(sq(p[1])); });
    const CRMST = new Set((T.states || []).map(sq));
    const GM = new Set((T.gm || []).map(sq)), SH = new Set((T.sh || []).map(sq));
    return r => {
      const st = sq(r[iS]), di = sq(r[iDi]);
      if (K.has(st + '|' + di)) return true;
      if (CRMST.size && !CRMST.has(st) && DONLY.has(di)) return true;
      if (GM.size && iZH >= 0 && GM.has(sq(r[iZH]))) return true;
      if (SH.size && iSH >= 0 && SH.has(sq(r[iSH]))) return true;
      return false;
    };
  }
  return () => false; // unknown role: nothing
}
