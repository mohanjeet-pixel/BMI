import 'dotenv/config';
import path from 'node:path';

const env = process.env;
const demo = String(env.DEMO_MODE || '').toLowerCase() === 'true';

export const cfg = {
  port: Number(env.PORT) || 8080,
  demo,
  sessionSecret: env.SESSION_SECRET || (demo ? 'demo-only-secret-change-me-demo-only-secret' : ''),
  sessionDays: Number(env.SESSION_DAYS) || 15,
  googleClientId: env.GOOGLE_CLIENT_ID || '',
  staffDomain: (env.STAFF_DOMAIN || 'bullmachine.com').toLowerCase(),
  serviceAccountFile: env.GOOGLE_SERVICE_ACCOUNT_FILE || '',
  marketingSheetId: env.MARKETING_SHEET_ID || '',
  masterRange: env.MASTER_RANGE || "'Master'!A1:P",
  crmRange: env.CRM_RANGE || "'CRM MASTER'!A1:R",
  mailIdRange: env.MAIL_ID_RANGE || "'Mail Id'!A1:Z",
  dealerSheetId: env.DEALER_SHEET_ID || '',
  dealerCodesRange: env.DEALER_CODES_RANGE || "'Dealer user name '!A1:H600",
  cacheMinutes: Number(env.CACHE_MINUTES) || 10,
  accessCacheSeconds: Number(env.ACCESS_CACHE_SECONDS) || 60,
  geminiKey: env.GEMINI_API_KEY || '',
  geminiModel: env.GEMINI_MODEL || 'gemini-3.8-flash',
  dataDir: path.resolve(env.DATA_DIR || './data'),
  corsOrigin: env.CORS_ORIGIN || ''
};

export function checkConfig() {
  const problems = [];
  if (!cfg.sessionSecret || cfg.sessionSecret.length < 32) problems.push('SESSION_SECRET must be at least 32 characters');
  if (!cfg.demo) {
    if (!cfg.googleClientId) problems.push('GOOGLE_CLIENT_ID is empty');
    if (!cfg.serviceAccountFile) problems.push('GOOGLE_SERVICE_ACCOUNT_FILE is empty');
    if (!cfg.marketingSheetId) problems.push('MARKETING_SHEET_ID is empty');
  }
  return problems;
}
