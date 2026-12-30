# HUSSAIN — telecom website

Works two ways:

**1. Without npm / without a server (static mode)**
Just open `public/index.html` in your browser (or use VS Code Live Server).
Plans, coverage checker, charts, live dashboard, speed test and all forms still work
using built-in sample data (`public/data.js`). Form submissions are saved in the
browser (localStorage) in this mode.

**2. With the Node backend (no npm install needed)**
    node server.js          # or: npm start
    open http://localhost:3000
Forms are stored in `data/submissions.json`, and the speed test measures your real
connection to the server.

## Latest update: new look, loader, dashboard v2
- **New colours:** default theme is *Sunset* (orange/pink on deep violet). Click the 🎨 button in the navbar to switch between Sunset, Ocean, Aurora and Emerald — your choice is remembered.
  Colours live in CSS variables at the top of the theme block in `public/style.css` (and `public/theme.js` for scripts), so you can add your own theme in a few lines.
- **No more curtain:** page changes show a small animated loading icon instead.
- **Dashboard v2:** animated aurora background, level ring and sliding menu, orbit banner with live speed, count-up numbers, live bandwidth monitor,
  "coming up" calendar, daily lucky wheel, daily check-in streak, achievements, data goal ring, security score, control center (boost mode, restart router, bedtime mode),
  guided tour, appearance settings (themes, calm mode) and "Install the Hussain app" (PWA: `manifest.webmanifest`, `sw.js`, works offline once visited over http/https).

## Accounts & customer dashboard
- **`signin.html`** — sign in / create account (password strength meter, show/hide, remember me, forgot-password dialog, demo account button).
- **`dashboard.html`** — protected customer dashboard: overview with KPIs and charts, usage (30-day chart, monthly history, hour-by-day heatmap),
  plan & add-ons (change plan), billing (pay bill, invoices download, autopay), offers & rewards (redeem codes, loyalty points, referrals),
  **videos & guides** (4 real MP4/WebM videos in `public/video/`, playlist player, tips gallery), devices & Wi-Fi (pause devices, rename Wi-Fi, guest network),
  support tickets, settings (profile, notifications, change password, export data, delete account), notification bell, speed test.
- **Demo login:** `demo@sadam.com` / `Demo@1234`
- **With the Node server:** accounts are stored in `data/users.json`; passwords are hashed with scrypt; sessions are signed HttpOnly cookies;
  login/sign-up are rate limited. Set `SESSION_SECRET` (and `COOKIE_SECURE=1` behind HTTPS) in production.
- **Without a server:** everything still works in demo mode — accounts live in your browser's localStorage (not secure storage, demo only).
- API: `POST /api/auth/signup|login|logout|logout-all|forgot|password|delete`, `GET /api/auth/me`, `GET /api/me/dashboard`, `POST /api/me/action` (actions: changePlan, toggleAddon, payBill, redeem, redeemReward, checkin, spin, setGoal, boost, reboot, setBedtime, createTicket, updateWifi, …).
- All dashboard numbers (usage, bills, devices, offers) are generated demo data, deterministic per account (`public/account-core.js`).

## New in the previous version
- **Hussain, the AI assistant** — floating chat on every page + full page `assistant.html`.
  Plans & budget recommendations, plan-finder flow, coverage by city, troubleshooting flow,
  order tracking, eSIM/roaming/devices answers, voice input, read-aloud, human hand-off.
  Works with NO server (rule-based engine in `public/assistant-engine.js`).
  Optional: set `ANTHROPIC_API_KEY` (and optionally `ANTHROPIC_MODEL`) before `node server.js`
  and free-form questions Hussain can't answer locally are sent to Claude from the server.
- Dialogs: plan details, plan finder quiz, order tracker, callback request, device specs, success dialog with confetti, cookie notice.
- Command palette: press **Ctrl/⌘ + K** (or `/`) to search pages and actions.
- Sections: AI assistant, cost & speed calculator, devices, app preview, comparison table, sustainability rings, support hub, gallery.
- Pages: `support.html` (searchable FAQ, guides) and `assistant.html`.
- Animations: curtain page transitions, word-by-word headings, magnetic + ripple buttons, wave dividers, animated borders.

## Contact details used on the site
Email: sadaminfo@gmail.com · Phone: 0708405090
(search for them in `public/layout.js` and the HTML files to change)

## Pages (public/)
index, about, services, support, assistant, 5g, fiber, business, cloud, iot, security,
innovation-iot, innovation-immersive, innovation-edge,
plans, coverage, network, enterprise, contact, journal,
article-5g, article-resilient, article-smart-cities, privacy, terms, 404.

- `layout.js`  – header + footer for every page (edit links once)
- `app.js`     – charts, forms, speed test, gallery, animations
- `data.js`    – plans, cities, chart data (used by browser AND server)
- `img/`       – local illustrations (also used if a remote photo fails to load)

## API (server mode)
GET  /api/health | /api/plans | /api/stats | /api/stats/live | /api/status | /api/coverage?q=
GET  /api/orders/:ref   (track an order/lead/callback by reference)
GET  /api/ping | /api/download?bytes=  ·  POST /api/upload
POST /api/assistant | /api/callback
POST /api/contact | /api/sales | /api/newsletter | /api/orders
GET  /api/admin/submissions   (header x-admin-token; default token: sadam-admin)
Env: PORT=8080  ADMIN_TOKEN=yourtoken

Charts load Chart.js from a CDN and photos from Unsplash, so those need internet.
All prices, stats and testimonials are demo data.
"# Tellecom" 
