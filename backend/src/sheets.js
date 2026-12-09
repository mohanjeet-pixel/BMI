// Google Sheets reader with an in-memory cache. In DEMO_MODE the sample files in backend/demo are used instead.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { google } from 'googleapis';
import { cfg } from './config.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const DEMO_DIR = path.join(here, '..', 'demo');
const cache = new Map(); // key -> { at, data, pending }
let api = null;

function sheetsApi() {
  if (!api) {
    const auth = new google.auth.GoogleAuth({
      keyFile: cfg.serviceAccountFile,
      scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly']
    });
    api = google.sheets({ version: 'v4', auth });
  }
  return api;
}

// demo file for a range: 'Master'!A1:P -> master.json, 'CRM MASTER'!A1:R -> crm-master.json
function demoFile(range) {
  const tab = String(range).split('!')[0].replace(/'/g, '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return path.join(DEMO_DIR, tab + '.json');
}

async function fetchRanges(spreadsheetId, ranges, render = 'UNFORMATTED_VALUE') {
  if (cfg.demo) {
    return ranges.map(r => {
      const f = demoFile(r);
      return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : [];
    });
  }
  const res = await sheetsApi().spreadsheets.values.batchGet({
    spreadsheetId,
    ranges,
    valueRenderOption: render,
    majorDimension: 'ROWS'
  });
  return (res.data.valueRanges || []).map(v => v.values || []);
}

// Read one or more ranges; results are kept for ttlSeconds. Concurrent callers share one request.
export async function readRanges(spreadsheetId, ranges, ttlSeconds, render = 'UNFORMATTED_VALUE') {
  const key = spreadsheetId + '|' + ranges.join('|') + (render === 'UNFORMATTED_VALUE' ? '' : '|' + render);
  const hit = cache.get(key);
  const now = Date.now();
  if (hit && hit.data && now - hit.at < ttlSeconds * 1000) return hit.data;
  if (hit && hit.pending) return hit.pending;
  const pending = fetchRanges(spreadsheetId, ranges, render)
    .then(data => { cache.set(key, { at: Date.now(), data }); return data; })
    .catch(err => { cache.delete(key); if (hit && hit.data) return hit.data; throw err; });
  cache.set(key, { ...(hit || {}), pending });
  return pending;
}

export function clearCache() { cache.clear(); }

// When the given ranges were last read from Google (ms), or 0
export function cacheTime(spreadsheetId, ranges) { const h = cache.get(spreadsheetId + '|' + ranges.join('|')); return h && h.at ? h.at : 0; }

// Generic cached loader (used for sheet tab lists and grid data)
export async function cached(key, ttlSeconds, fn) {
  const hit = cache.get(key);
  if (hit && hit.data && Date.now() - hit.at < ttlSeconds * 1000) return hit.data;
  if (hit && hit.pending) return hit.pending;
  const pending = Promise.resolve().then(fn)
    .then(data => { cache.set(key, { at: Date.now(), data }); return data; })
    .catch(err => { cache.delete(key); if (hit && hit.data) return hit.data; throw err; });
  cache.set(key, { ...(hit || {}), pending });
  return pending;
}

// Tab titles of a spreadsheet
export async function sheetTitles(spreadsheetId) {
  const r = await sheetsApi().spreadsheets.get({ spreadsheetId, fields: 'spreadsheetId,properties.title,sheets.properties.title' });
  return { title: (r.data.properties || {}).title || '', tabs: (r.data.sheets || []).map(s => s.properties.title) };
}

// Whole spreadsheet with formatted cell values (ASP tracking sheet layout)
export async function sheetGrid(spreadsheetId) {
  const r = await sheetsApi().spreadsheets.get({ spreadsheetId, includeGridData: true, fields: 'sheets(properties(title),data(rowData(values(formattedValue))))' });
  return r.data;
}

// Whole spreadsheet with cell values (formatted + effective), with the sheetId of every tab - used for the DO and loss-pool sheets
export async function sheetBook(spreadsheetId) {
  const r = await sheetsApi().spreadsheets.get({ spreadsheetId, includeGridData: true, fields: 'sheets(properties(title,sheetId),data(rowData(values(formattedValue,effectiveValue))))' });
  return r.data;
}
