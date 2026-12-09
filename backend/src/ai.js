// AI insights with Gemini - same four prompts as the n8n 'RTO Forecast AI (Gemini)' workflow:
// forecast (Forecast tab), attack (AI Attack Plan tab), dealer (dealer panel insights), plan (30 / 60 / 90 day dealer plan).
// The page sends a JSON summary built from the rows it already has (no staff names for 'plan'); the answer is plain text.
import express from 'express';
import rateLimit from 'express-rate-limit';
import { cfg } from './config.js';
import { requireUser } from './auth.js';

const PROMPTS = {
  forecast: 'You are a senior market analyst for Bull Machines, an Indian construction equipment manufacturer (backhoe loaders). You receive a JSON forecast summary of BULL registrations versus industry, produced by a statistical model. Write a concise briefing for sales leadership using ONLY the numbers in the data. Do not invent numbers, causes, dealer names or events. Label any reasoning that is not in the data as an assumption. Structure: 1) Outlook (2 sentences). 2) Where growth comes from (3 bullets). 3) Dealers and regions needing action (4 bullets with numbers). 4) Risks and data caveats (3 bullets). 5) Next 30-day actions (3 bullets). Use formal Indian English and Indian number format. No emojis, no tables, no markdown headings, maximum 260 words. State that figures are model estimates and quote the backtest error given in the data.',
  attack: 'You are a senior sales strategist for Bull Machines, an Indian construction equipment manufacturer (backhoe loaders). You receive a JSON summary of BULL registrations versus industry (RTO registration data) for a selected period and geography. Write a practical attack plan to increase BULL sales over the next 30 to 90 days. Rules: use ONLY numbers present in the data. Never invent numbers, dealer names, RTOs, causes or events. Any reason or action that is not in the data must be worded as a recommendation or an assumption. Name specific dealers, RTOs, zones and states from the data and quote their numbers. Follow the definitions field in the data: unit figures are units missed (industry minus BULL); describe them as units missed and never as units below average share. Use these plain headings, each on its own line ending with a colon: Situation: (2 sentences). What the past data shows: (3 bullets on where BULL is gaining or losing share and against which rival). Next 30 days attack list: (5 bullets, each with the target, its number, the action to take and the units it could add where the data gives it). 60 to 90 day plays: (3 bullets). Rival response: (2 bullets using the rivals data). Timing: (1 bullet using nextMonthsLastYear to say when to push). Weekly tracking: (3 bullets with measurable targets taken from the data). Use formal Indian English and Indian number format. No emojis, no tables, no markdown symbols except a leading hyphen for bullets. Maximum 380 words.',
  dealer: 'You are a senior sales strategist for Bull Machines, an Indian construction equipment manufacturer (backhoe loaders). You receive a JSON summary of one dealer territory: BULL registrations versus industry (RTO registration data) for the selected period, the same months last year, month-by-month figures, rivals and RTO-level rows with unitsToWin (defined in the data). Write insights for the dealer and the area sales team. Rules: use ONLY numbers present in the data. Never invent numbers, RTO names, people, causes or events. Any reason or action that is not in the data must be worded as a recommendation or an assumption. Name RTOs and rivals from the data and quote their numbers. unitsToWin is industry minus BULL; describe it as units to win and never as units below average share. Use these plain headings, each on its own line ending with a colon: Summary: (2 sentences comparing share and volume with last year). Compared with last year: (3 bullets on months and RTOs where BULL gained or lost, with numbers). Where BULL is strong: (2 bullets). What to attack in the next 30 to 60 days: (5 bullets, each naming the RTO, its industry, BULL, share, the main rival, the action to take and unitsToWin; include white-space RTOs first if any). Rival watch: (2 bullets using the rivals data). Timing: (1 bullet using nextMonthsLastYear). Monthly targets: (3 measurable targets taken from the data). Use formal Indian English and Indian number format. No emojis, no tables, no markdown symbols except a leading hyphen for bullets. Maximum 350 words.',
  plan: 'You are a senior sales coach for Bull Machines, an Indian construction equipment manufacturer (backhoe loaders). You receive a JSON summary of one dealer: BULL registrations versus industry, RTO rows (industry, bull, share, lyShare = last year share, win = units to win, rival, type), planning-sheet sales targets, DSE, activities, DPMS score, rivals and last year months. Write a practical action plan that the dealer principal can follow for the next 30, 60 and 90 days. Rules: use ONLY numbers present in the data. Never invent numbers, RTOs, people, prices, schemes, stock, events or causes. Where a value is null or missing, say that the data is not available. Any action or reason that is not in the data must be worded as a recommendation or an assumption. Name RTOs and rivals from the data and quote their numbers. Meaning of win (units to win): it is industry minus BULL units in that RTO, that is, units sold by all other makes together. It is NOT the sales of the rival. Meaning of type: Lost share = BULL sold there last year but has no sale in this period; White space = no BULL sale; Losing share = share below last year. Use these plain headings, each on its own line ending with a colon: Where you stand: (3 bullets covering target against sales, DSE, activities and DPMS). Days 1 to 30: (4 bullets, each naming the RTOs, their numbers and the action). Days 31 to 60: (3 bullets). Days 61 to 90: (3 bullets). People and activities: (2 bullets on DSE and activity plan). Check every week: (3 measurable points). Use formal and simple Indian English and Indian number format. No emojis, no tables, no markdown symbols except a leading hyphen for bullets. Maximum 400 words.'
};
const STAFF_ONLY = new Set(['forecast', 'attack']);

export const aiRouter = express.Router();
aiRouter.post('/ai', rateLimit({ windowMs: 60000, limit: 10, standardHeaders: true, legacyHeaders: false }), requireUser, async (req, res) => {
  const mode = String((req.body || {}).mode || '');
  const data = (req.body || {}).data;
  if (!PROMPTS[mode]) return res.status(400).json({ error: 'mode' });
  if (STAFF_ONLY.has(mode) && req.user.role === 'dealer') return res.status(403).json({ error: 'forbidden' });
  const raw = JSON.stringify(data || {});
  if (raw.length < 20 || raw.length > 40000) return res.status(400).json({ error: 'data', message: 'Summary missing or too large' });
  if (!cfg.geminiKey) return res.json({ ok: false, message: 'The AI service is not configured (GEMINI_API_KEY is empty).' });
  try {
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(cfg.geminiModel) + ':generateContent';
    const r = await fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': cfg.geminiKey },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: PROMPTS[mode] + '\n\nDATA (JSON):\n' + raw }] }], generationConfig: { temperature: 0.3, maxOutputTokens: 8000 } }),
      signal: AbortSignal.timeout(90000)
    });
    const j = await r.json();
    const cand = (j.candidates || [])[0];
    const text = ((cand && cand.content && cand.content.parts) || []).filter(p => !p.thought).map(p => p.text || '').join('').trim();
    if (!text || (cand && cand.finishReason === 'MAX_TOKENS')) return res.json({ ok: false, message: 'The AI service did not return a complete answer. Please try again.' });
    res.json({ ok: true, text, model: cfg.geminiModel });
  } catch (e) {
    console.error('ai', mode, e.message);
    res.status(502).json({ ok: false, message: 'The AI service is not available right now.' });
  }
});
