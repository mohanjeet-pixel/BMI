# Bull Market Intelligence (React + Node.js)

Stand-alone copy of the n8n **RTO Market Intelligence / Bull Market Intelligence** dashboard (live n8n version v50).
Screens, tabs, filters, maps, graphs, AI cards and languages are the same as on the n8n page. All data is read
**directly from Google Sheets** by the Node.js backend. Nothing is read from n8n and no n8n executions are used.

```
backend/    Node.js 20+ / Express API: sign-in, access rules, Google Sheets, Gemini (AI + translation), view log, working time
frontend/   React 18 + Vite app: sign-in page and dashboard shell
frontend/public/n8n/   the dashboard screens (HTML, CSS, JavaScript) taken from the n8n page v50, unchanged except:
            data comes from /api/page-data, n8n links point to this API, libraries / fonts / India map are local files
```

## 1. Run on your computer with sample data (no Google access needed)

```bash
npm run install:all
cp backend/.env.example backend/.env      # DEMO_MODE=true is already set
npm run build                             # builds the frontend into frontend/dist
npm start                                 # http://localhost:8080
```
For development with live reload instead: `npm run dev:api` (terminal 1) and `npm run dev:web` (terminal 2, http://localhost:5173).

On the sign-in page a yellow **Demo mode** box appears (only when `DEMO_MODE=true`):

| Demo user | Sees |
|---|---|
| admin@example.com | all India, eye icon (view history), working time of everybody |
| gm.north@example.com / gm.south@example.com | own zone only (territory banner) |
| sh.tamilnadu@example.com | own state only |
| aam.uttarpradesh@example.com, tm1@example.com | mapped districts only |
| someone@bullmachine.com | refused (not mapped) |
| access code `DEALER1` + any email | one dealer only; tabs Dealer Performance Score and Traditional |

The sample data in `backend/demo` is invented. `npm run demo-data` recreates it. `npm test` runs 19 access and API tests.

## 2. Connect the real Google Sheets

1. **Service account** (Google Cloud Console → IAM → Service accounts): create one, download its JSON key and keep it
   outside the repository (for example `/etc/bmi/service-account.json`). Enable the **Google Sheets API**.
2. **Share every sheet below with the service-account email as Viewer.**
3. **Google sign-in**: Google Cloud Console → APIs & Services → Credentials → *OAuth client ID* (Web application).
   Add your addresses (`http://localhost:8080`, `https://<your server>`) under **Authorised JavaScript origins** and the same
   addresses with a trailing `/` under **Authorised redirect URIs** (the sign-in button returns to `/` with the Google ID token).
4. `backend/.env`: `DEMO_MODE=false`, `SESSION_SECRET` (random, 48+ characters), `GOOGLE_CLIENT_ID`,
   `GOOGLE_SERVICE_ACCOUNT_FILE`, `MARKETING_SHEET_ID`, `DEALER_SHEET_ID`, `GEMINI_API_KEY` (AI insights and translation).
5. `backend/sources.json`: IDs of the other sheets. The copy in this zip already holds the Bull sheet IDs. It is in
   `.gitignore`, so it is **not pushed to GitHub**; `backend/sources.example.json` is the template that is pushed.

| Sheet | Used for | Setting |
|---|---|---|
| CE MARKETING ANALYSIS YTD (tabs Master, CRM MASTER, Mail Id) | registrations, sales team, access rules, admins, DSE names / trained | `.env` MARKETING_SHEET_ID |
| Bull Dealer details (tab "Dealer user name ", first tab) | dealer access codes, showroom / outlet pins | `.env` DEALER_SHEET_ID, `sources.json` showroomSheetId |
| State MRM planning sheets FY 2026-27 (14 files) | target, knowingly lost, activity, DSE | `sources.json` targetFiles |
| BULL_ASP_Monthly_Tracking, ASP DATA South | ASP / Bull Associates | aspTrackingSheetId, aspSouthSheetId |
| CRM - CSD MASTER ('Consolidated Months - API') | DPMS score | dpmsSheetId |
| Cost per machine SH wise | cost per machine | costSheetId |
| Dealer Details - Service CRM | machine population, technicians | serviceSheetId |
| DO Outstanding (tab ZFI..., Sheet1 (1), remarks, finance_approvals) | DO outstanding > 30 days | doSheetId |
| DO OUTSTANDING LIST | end-customer names on DO lines | doCustomerSheetId |
| EMI Pending for more than 3 months | loss pool | lossPoolSheetId |

A sheet that is missing or not shared only empties its own boxes; the rest of the dashboard keeps working.

## 3. Who sees what (same rules as live n8n v50)

| Sign-in | Sees |
|---|---|
| Google account under **Admin** in the `Mail Id` tab | all India, view history (eye icon), everybody's working time |
| Google account in CRM MASTER (Zonal Head / SH / TM / AAM Mail Id columns) | only the districts mapped to that mail ID |
| Dealer access code + own email | only that dealer; no Forecast, AI Attack Plan or Sales Team tab, no cost per machine |
| Anyone else | refused, with a message to ask the CRM team |

- Filtering is done **on the server** (`backend/src/scope.js`, `scopeExtras` in `backend/src/sources.js`): rows and
  extra data (targets, DPMS, DO, loss pool, service, ASP, showrooms, cost per machine) of other territories never reach the browser.
  Dealer names are matched exactly (DPMS, service, DO, loss pool) or within the person's own states (targets, showrooms).
- The role is checked again on every request, so a mail ID added to or removed from CRM MASTER applies within a minute.
- Territory and dealer pages get the BULL score benchmark from all-India dealer totals **without names** (as on n8n).
- There are no built-in MD / ADMIN / RTO access codes.

## 4. Deploy on a server

```bash
git clone <your repo> && cd bull-market-intelligence
npm run install:all && npm run build
cp backend/.env.example backend/.env       # real values, DEMO_MODE=false; copy sources.json and the service-account key
NODE_ENV=production npm start              # port 8080; run with pm2 or systemd behind nginx with HTTPS
```
The session cookie is `Secure` outside demo mode, so the site needs HTTPS. Data kept in `DATA_DIR` (default `backend/data`):
translation memory per language, `viewlog.jsonl` (page opens and actions, for the eye icon) and `worktime.jsonl`
(active minutes). These hold personal data: keep them on the server, back them up and include them in your DPDPA records.

## 5. n8n executions

**0 per day.** Every sheet is read directly with the service account and cached for `CACHE_MINUTES` (default 10).
AI insights and translation call Gemini directly (`GEMINI_API_KEY`); translations are stored per language, so each label
is translated only once. The live n8n dashboard is not changed and keeps working on its own.

## 6. Differences from the n8n page

- DO escalation level text ("Pending with …", "Escalated to CFO / MD") came from an n8n data table; it is not in a sheet,
  so it is blank here. Everything else on the DO box and list is the same.
- The view history (eye icon) and working time start empty and fill from this app's own log
  (n8n kept them in the BMI VIEW sheet and an Apps Script). Working time is updated live instead of 3 times a day.
- DSE names are sent only for the districts in view (n8n sent the all-India list to dealer pages).

## 7. Configuration reference

`backend/.env.example` explains every setting. Never commit `.env`, `sources.json` or the service-account key
(all three are in `.gitignore`).
