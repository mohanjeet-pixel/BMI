// Sign-in: Google (ID token from Google Identity Services) or dealer access code + own email.
// The session cookie holds only who signed in; the role is worked out again on every request from the current sheets.
import express from 'express';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import { cfg } from './config.js';
import { getAccess, resolveUser, codeKey } from './access.js';

const COOKIE = 'bmi_s';
const googleClient = new OAuth2Client();
const okEmail = e => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);

export const MESSAGES = {
  notmapped: 'Your account is not mapped to any territory in CRM MASTER, so no data can be shown. Please ask the CRM team to add your mail ID against your districts.',
  notstaff: 'This Google account is not a Bull Machines account. Dealers: please sign in with your access code.',
  mapdown: 'Your access cannot be checked right now (CRM MASTER not readable). Please try again in a few minutes.',
  codechanged: 'Your access code has been changed. Please sign in with the new code.',
  codesdown: 'Access codes cannot be checked right now. Please try again in a few minutes.',
  badcode: 'This access code is not recognised. Please check it, or contact Bull Machines.',
  needemail: 'Please enter your access code and your own email address.',
  denied: 'Google could not confirm this account. Please try again.'
};

function setSession(res, identity) {
  const token = jwt.sign(identity, cfg.sessionSecret, { expiresIn: cfg.sessionDays + 'd' });
  res.cookie(COOKIE, token, {
    httpOnly: true, sameSite: 'lax', secure: !cfg.demo, path: '/', maxAge: cfg.sessionDays * 86400000
  });
}

function readSession(req) {
  const t = req.cookies && req.cookies[COOKIE];
  if (!t) return null;
  try { return jwt.verify(t, cfg.sessionSecret); } catch (e) { return null; }
}

// Middleware: attaches req.user (with role and scope) or answers 401 / 403 / 503.
export async function requireUser(req, res, next) {
  const id = readSession(req);
  if (!id) return res.status(401).json({ error: 'signin' });
  try {
    const user = resolveUser(id, await getAccess());
    if (user.denied) {
      if (user.denied !== 'mapdown' && user.denied !== 'codesdown') res.clearCookie(COOKIE, { path: '/' });
      return res.status(user.denied.endsWith('down') ? 503 : 403).json({ error: user.denied, message: MESSAGES[user.denied] });
    }
    req.user = user;
    next();
  } catch (e) {
    console.error('access check failed', e.message);
    res.status(503).json({ error: 'mapdown', message: MESSAGES.mapdown });
  }
}

export const authRouter = express.Router();

authRouter.get('/config', (req, res) => res.json({ googleClientId: cfg.googleClientId, demo: cfg.demo }));

authRouter.post('/auth/google', async (req, res) => {
  try {
    const credential = String((req.body || {}).credential || '');
    if (!credential || !cfg.googleClientId) return res.status(400).json({ error: 'denied', message: MESSAGES.denied });
    const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: cfg.googleClientId });
    const p = ticket.getPayload() || {};
    const email = String(p.email || '').toLowerCase();
    if (!p.email_verified || !okEmail(email)) return res.status(403).json({ error: 'denied', message: MESSAGES.denied });
    const identity = { email, name: String(p.name || '').slice(0, 80) };
    const user = resolveUser(identity, await getAccess());
    if (user.denied) return res.status(403).json({ error: user.denied, message: MESSAGES[user.denied], email });
    setSession(res, identity);
    res.json({ ok: true });
  } catch (e) {
    console.error('google sign-in', e.message);
    res.status(403).json({ error: 'denied', message: MESSAGES.denied });
  }
});

authRouter.post('/auth/code', async (req, res) => {
  const code = String((req.body || {}).code || '').trim();
  const email = String((req.body || {}).email || '').trim().toLowerCase().slice(0, 120);
  if (!code || !okEmail(email)) return res.status(400).json({ error: 'needemail', message: MESSAGES.needemail });
  const identity = { email, name: '', code: codeKey(code) };
  const user = resolveUser(identity, await getAccess());
  if (user.denied) return res.status(403).json({ error: user.denied === 'codechanged' ? 'badcode' : user.denied, message: MESSAGES[user.denied === 'codechanged' ? 'badcode' : user.denied] });
  setSession(res, identity);
  res.json({ ok: true });
});

// Local testing only: sign in as any email without Google (DEMO_MODE=true).
authRouter.post('/auth/demo', async (req, res) => {
  if (!cfg.demo) return res.status(404).json({ error: 'not found' });
  const email = String((req.body || {}).email || '').trim().toLowerCase();
  if (!okEmail(email)) return res.status(400).json({ error: 'needemail', message: 'Enter an email address.' });
  const identity = { email, name: 'Demo user' };
  const user = resolveUser(identity, await getAccess());
  if (user.denied) return res.status(403).json({ error: user.denied, message: MESSAGES[user.denied] });
  setSession(res, identity);
  res.json({ ok: true });
});

authRouter.post('/auth/logout', (req, res) => { res.clearCookie(COOKIE, { path: '/' }); res.json({ ok: true }); });

authRouter.get('/me', requireUser, (req, res) => {
  const u = req.user;
  res.json({ email: u.email, name: u.name, role: u.role, admin: u.admin, dealer: u.dealer || '', label: u.territory ? u.territory.label : '' });
});
