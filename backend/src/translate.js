// Translation of page labels into the main Indian languages with Gemini. Each language keeps its own translation memory
// (DATA_DIR/translations/<code>.json), so every label is translated only once. Names, numbers and codes stay in English.
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { cfg } from './config.js';
import { requireUser } from './auth.js';

export const LANGS = {
  hi: ['Hindi', 'Devanagari'], ta: ['Tamil', 'Tamil'], te: ['Telugu', 'Telugu'], kn: ['Kannada', 'Kannada'], ml: ['Malayalam', 'Malayalam'],
  mr: ['Marathi', 'Devanagari'], gu: ['Gujarati', 'Gujarati'], bn: ['Bengali', 'Bengali (Bangla)'], pa: ['Punjabi', 'Gurmukhi'], or: ['Odia', 'Odia']
};
const memory = new Map();
const dir = () => path.join(cfg.dataDir, 'translations');

function load(lang) {
  if (memory.has(lang)) return memory.get(lang);
  let m = {};
  try { m = JSON.parse(fs.readFileSync(path.join(dir(), lang + '.json'), 'utf8')); } catch (e) { m = {}; }
  memory.set(lang, m);
  return m;
}
function save(lang) {
  fs.mkdirSync(dir(), { recursive: true });
  const f = path.join(dir(), lang + '.json');
  fs.writeFileSync(f + '.tmp', JSON.stringify(memory.get(lang) || {}));
  fs.renameSync(f + '.tmp', f);
}

async function gemini(lang, texts) {
  const [name, script] = LANGS[lang];
  const prompt = 'Translate each English string in the JSON array below into simple, formal ' + name + ' (' + script + ' script) for a sales dashboard of Bull Machines, an Indian construction equipment manufacturer. Return ONLY a JSON array of strings with exactly the same number of items and the same order as the input. Keep unchanged: numbers, percentages, currency, dates, units, codes and abbreviations (BULL, JCB, TIV, DSE, RTO, DPMS, KPI, YTD, FY, ASP, AM, TM, AAM, GM, LY, pp, Q1-Q4), names of people, dealers, companies, brands, places, districts, states and RTOs. Keep punctuation and symbols such as · – ÷ = + % ▲ ▼ exactly. English business terms that are normal in ' + name + '-speaking offices (dealer, target, market share) may be written in ' + script + ' script. Do not add explanations or notes.\n\nINPUT:\n' + JSON.stringify(texts);
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(cfg.geminiModel) + ':generateContent';
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': cfg.geminiKey },
    body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.1, maxOutputTokens: 24000, responseMimeType: 'application/json' } }),
    signal: AbortSignal.timeout(60000)
  });
  const j = await r.json();
  const parts = (((j.candidates || [])[0] || {}).content || {}).parts || [];
  const tx = parts.filter(p => !p.thought).map(p => p.text || '').join('').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  const arr = JSON.parse(tx);
  if (!Array.isArray(arr) || arr.length !== texts.length) throw new Error('translation count mismatch');
  return arr;
}

// Shared with the n8n-style page API: returns { map } for the texts (memory first, then Gemini)
export async function translateTexts(lang, list) {
  const texts = [...new Set((list || []).filter(t => typeof t === 'string' && t.trim() && t.length <= 600))].slice(0, 300);
  const mem = load(lang);
  const map = {}, missing = [];
  texts.forEach(t => { if (mem[t] != null) map[t] = mem[t]; else missing.push(t); });
  if (missing.length && cfg.geminiKey) {
    for (let i = 0; i < missing.length; i += 80) {
      const part = missing.slice(i, i + 80);
      const out = await gemini(lang, part);
      part.forEach((t, k) => { if (typeof out[k] === 'string' && out[k].trim()) { mem[t] = out[k]; map[t] = out[k]; } });
    }
    save(lang);
  }
  return map;
}

export const translateRouter = express.Router();

translateRouter.post('/translate', requireUser, async (req, res) => {
  const lang = String((req.body || {}).lang || '');
  if (!LANGS[lang]) return res.status(400).json({ error: 'lang' });
  const texts = [...new Set(((req.body || {}).texts || []).filter(t => typeof t === 'string' && t.trim() && t.length <= 600))].slice(0, 300);
  const mem = load(lang);
  const map = {}, missing = [];
  texts.forEach(t => { if (mem[t] != null) map[t] = mem[t]; else missing.push(t); });
  if (missing.length) {
    if (!cfg.geminiKey) return res.json({ map, note: 'translation service not configured' });
    try {
      for (let i = 0; i < missing.length; i += 80) {
        const part = missing.slice(i, i + 80);
        const out = await gemini(lang, part);
        part.forEach((t, k) => { if (typeof out[k] === 'string' && out[k].trim()) { mem[t] = out[k]; map[t] = out[k]; } });
      }
      save(lang);
    } catch (e) {
      console.error('translate', lang, e.message);
      if (!Object.keys(map).length) return res.status(502).json({ error: 'translate', message: 'Translation is not available right now.' });
    }
  }
  res.json({ map });
});
