# CampusOS v0.2

A personal college operating system: tasks, calendar, subjects, projects, notes,
resources, device notifications, automations, a local assistant,
Supabase-ready accounts, and a Pro plan — in one fast, installable workspace
that runs on Mac, Android, tablets, and phones.

Built with **Next.js 15 (App Router)**, **React 19**, **TypeScript**,
**Tailwind CSS**, **Zod**, **Supabase**, and **Lucide** icons. No paid services
and no API keys in the browser.

---

## Open and install

**Live app: [campusos2028.vercel.app](https://campusos2028.vercel.app)**

CampusOS runs in any modern browser and installs as an app without an app store.
No account is needed to try local demo mode; sign in to sync a cloud workspace
across devices.

| Device | Install |
| --- | --- |
| **Mac** | Open the link in Chrome or Edge and click the install icon in the address bar. Safari 17+: **File → Add to Dock**. |
| **Windows / Linux** | Open the link in Chrome or Edge and click the install icon in the address bar. |
| **Android phone / tablet** | Open the link in Chrome, tap **⋮**, then **Install app**. |
| **iPhone / iPad** | Open the link in Safari, tap **Share**, then **Add to Home Screen**. |

The same platform-aware install card is available in **Settings** and on the
**Introduction** page.

---

## Run it

```bash
npm install
cp .env.example .env.local   # optional: add Supabase values
npm run dev                  # http://localhost:3000
npm run typecheck            # tsc --noEmit
npm run build                # production build
npm start                    # serve the production build
```

Node 20+ is recommended.

### Code study guide

A generated PDF guide lives at `docs/CampusOS-Code-Guide.pdf`. It walks through
the actual source with annotated excerpts and explanations. To rebuild it after
code changes:

```bash
node scripts/build-guide.mjs
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --headless --disable-gpu --no-pdf-header-footer \
  --print-to-pdf="docs/CampusOS-Code-Guide.pdf" "docs/code-guide.html"
```

The guide template is `docs/code-guide.template.html`; code blocks are inserted
from the real files so the excerpts stay accurate.

A product overview for readers who do not need the source lives at
`docs/CampusOS-Intro.pdf` (source: `docs/CampusOS-Intro.html`). Rebuild it with
the same Chrome command:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --headless --disable-gpu --no-pdf-header-footer \
  --print-to-pdf="docs/CampusOS-Intro.pdf" "docs/CampusOS-Intro.html"
```

### Environment variables

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL. Enables cloud accounts. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public anon key used by the browser client. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key for product config, reports, and shared rate limits. Never expose it with `NEXT_PUBLIC_`. |
| `ADMIN_PASSCODE` | Unlocks the private owner console. Required in production. Local fallback: `Admin@123`. |
| `ADMIN_URL_KEY` | Secret URL segment for the owner console. Visit `/ops/<value>`; `/admin` returns 404. |
| `ADMIN_SESSION_SECRET` | Optional dedicated signing key for owner session cookies. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Optional public contact address shown on the About page and ambassador page. |
| `NEXT_PUBLIC_SITE_URL` | Optional canonical public URL for metadata, sitemap, and referral links. |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Public Web Push key. Enables background push for device notifications. |
| `VAPID_PRIVATE_KEY` | Server-only Web Push key. Never expose it with `NEXT_PUBLIC_`. |
| `VAPID_SUBJECT` | `https://` URL or `mailto:` contact sent to push services. |
| `SUPABASE_URL` | Optional server-side URL; falls back to the public URL. |

With no Supabase values, CampusOS runs entirely locally in demo mode. Nothing
breaks; the login page explains how to connect a project.

---

## What is implemented

### Workspace
- Collapsible sidebar, topbar search, quick-add menu, notifications, profile menu.
- Command palette (`⌘K` / `Ctrl+K`), keyboard shortcuts, toasts, modals,
  empty states, validation messages, and accessible focus handling.
- Four themes (Graphite, Midnight, Paper, and Sand) and five accent colors, applied live.
- Responsive layouts down to phone widths.

### Tasks, subjects, projects
- Full task CRUD with subtasks, priority, status, category, subject/project
  links, due dates, estimates, notes, and list/kanban/calendar views.
- Complete/reopen, archive/restore, delete with confirmation, and bulk archive.
- Subject CRUD with modules, syllabus, faculty, semester, colour, and progress.
- Project CRUD with status, priority, dates, milestones, progress, notes, and a
  task board grouped by status.
- Detail pages for subjects and projects with related tasks, notes, and resources.

### Calendar, notes, resources
- Month/week calendar with classes, exams, deadlines, study blocks, and events.
- Tasks and project deadlines are overlaid from their source records.
- Split Markdown note editor with autosave, pinning, search, and subject filters.
- Typed resources (link, PDF, video, book, code, other) with URL validation.
- Attach one file up to 10 MB per resource: cloud accounts use a private
  Supabase Storage bucket with short-lived signed links; local demo files stay in
  this browser in IndexedDB.

### Glass widgets & notifications
- `/widgets` shows four live panels: **Today**, **Focus**, **This week**, and
  **Alerts**.
- Four glass finishes (Aurora, Frost, Tint, Noir) and Mac, tablet, and phone
  preview widths.
- Widgets are interactive: complete a task, open a task or event, mark alerts
  read, and jump into the related tab.
- Device notifications request real browser permission, show the current
  permission/connection state, send a test alert, and turn off cleanly.
- Cloud accounts register up to five devices for background Web Push; clicking
  a push opens the linked CampusOS page. Local demo mode supports on-device
  notifications while the app is open.
- Push subscriptions live in `profiles.notifications.pushSubscriptions` as
  JSONB, so no schema migration is required. VAPID keys are optional: without
  them the app still shows local notifications.
- `/widgets/display` is a chromeless board for a pinned browser window, and
  `/widgets/embed/<widget>` renders one widget for embedding.
- `native/macos/CampusOSWidgets` is a separate macOS app that places the same
  four widgets in transparent desktop windows with a menu-bar controller. It
  loads the embed routes and needs no Xcode project, paid certificate, or App
  Store account; run `./build.sh` there to install it.

### Automations
- Transparent `TRIGGER → CONDITION → ACTION` rules:
  - overdue tasks
  - tasks due within N days
  - exams within N days (Pro)
  - project with every task complete (Pro)
- Actions: create a deduplicated notification, or complete a project (Pro).
- Enable/pause, run-now, edit, delete, and run history.
- **Foreground only:** rules run on app open, after relevant data changes
  (debounced), and on manual "Run now". Nothing runs while the app is closed.

### Assistant
- Deterministic local logic — not a language model and no network calls.
- Answers from real tasks, exams, subjects, and projects: plan my day, deadline
  scan, revision timetable, project breakdown.
- Project breakdowns return draft tasks that you explicitly apply.

### Accounts & sync (Supabase)
- Email/password sign-up and sign-in with session restore and sign-out.
- The browser client is created only when both public Supabase values exist.
- A `workspaces` table stores one validated `AppData` JSON document per user.
- Row Level Security scopes every row to `auth.uid()`.
- New accounts get a first-run profile screen and an empty workspace: no sample
  tasks, events, subjects, or projects.
- The local-first workspace still ships with sample data for offline demos;
  existing local workspaces can connect an account from Settings.
- Users can delete their own account from Settings (email confirmation, then
  the login and workspace are removed). The owner console can list and delete
  any account, with the same typed-email confirmation.
- If the cloud workspace cannot be read, the app shows a read-only demo and
  refuses to overwrite the server copy until it reconnects.

### Pro plan
- Free: limited automation rules (configurable, default 2), notification
  actions, overdue/due-soon triggers, manual runs, and the 5 latest runs.
- Pro: unlimited rules, all triggers and filters, project auto-complete, and the
  full run history.
- Pricing comes from product configuration, not hardcoded UI.
- Activation is an explicit **demo entitlement**; no card or payment is
  processed. Switching back to Free keeps rules but pauses them, and Pro-only
  rules stay disabled until the workspace is Pro again.

### Installable app (PWA)
- `src/app/manifest.ts` and `public/sw.js` make the production build installable
  on macOS, Android, iPhone, iPad, Windows, and Linux without an app store.
- A versioned service worker caches only static assets and the `/offline` shell;
  HTML and API responses are never cached.
- Settings and the introduction page include a platform-aware install card.
- The service worker also receives Web Push messages and focuses the right tab
  when a notification is clicked.
- Icons live in `public/icons/` and `src/app/icon.svg`; `scripts/icon-source.html`
  and `scripts/icon-source-maskable.html` regenerate the PNGs.

### Themes
- Graphite (dark), Midnight (deeper dark), Paper (cool light), and Sand (warm
  beige) are defined as CSS tokens in `src/app/globals.css`.
- Sand swaps in warmer teal/terracotta accent variants for comfortable daytime
  reading; appearance changes apply instantly and persist per workspace.

### Public pages
- `/` is the public landing page with the live demo CTA, free account signup,
  install guide, pricing, FAQ, and links to the product tour and ambassador
  pilot. The workspace itself lives at `/app`.
- `/intro` is a guided product tour covering the modules, the Free/Pro
  comparison, the privacy model, and install instructions.
- `/ambassadors` explains the campus ambassador pilot, generates a personal
  referral link, and links to the application email/contact form.
- `/about` explains the project and hosts working contact and issue-report forms.
- `/sitemap.xml`, `/robots.txt`, and `/opengraph-image` provide public SEO and
  share metadata. `/app`, `/login`, `/api/`, and `/ops/` are excluded from
  indexing.
- Submissions are validated and rate-limited, then written to Supabase
  `reports` or `.data/reports.json` when no service key is configured.
- Anonymous product analytics (landing views, demo starts, signup starts and
  completions, first task created, ambassador link copies and applications) are
  stored in `analytics_events` through `/api/analytics/event`. No email, name,
  IP, or workspace content is stored. See `docs/ANALYTICS.md`.

### Private owner console
The console is not a public route. It lives at `/ops/<ADMIN_URL_KEY>`; `/admin`
returns 404 and the UI contains no link to it. The passcode is exchanged for a
signed, HttpOnly session cookie; failed unlocks are rate-limited, and
state-changing requests check the origin. The passcode can be rotated from
inside the console and is stored as a salted scrypt hash. With a service-role
key the hash lives in a dedicated Supabase `app_config` row, so changes survive
redeploys; without Supabase it falls back to `.data/admin-auth.json`.

- Publish Pro monthly/yearly pricing, currency, and availability.
- Set Free and Pro automation-rule limits and run-history limits (0 = unlimited).
- Toggle every product feature per tier in the plan feature matrix.
- Pause any workspace tab individually. Paused tabs show a "coming soon" panel
  and a "Soon" marker in the sidebar; the rest of the app keeps working.
- Publish a dismissible announcement banner and release notes.
- Edit the displayed app version.
- Toggle global maintenance mode, which replaces the workspace while keeping the
  owner console reachable.
- Read the contact/report inbox.
- Config is stored in Supabase `app_config` when a service key is present, or in
  `.data/app-config.json` for local development.

### Security hardening
- Strict security headers and a CSP configured in `next.config.ts`.
- Rate limits are stored in Postgres (`rate_limits` + `consume_rate_limit`) with
  an in-memory fallback, so limits survive serverless instances.
- Client keys are SHA-256 hashed before storage; raw IPs are not persisted.
- Production refuses owner-console login unless `ADMIN_PASSCODE` is set.
- The deploy guide is in `docs/DEPLOYMENT.md`.

---

## Architecture

```
src/
  app/                     Route segments (one page per feature)
    page.tsx               Public landing page
    app/                   Workspace overview (authenticated app home)
    api/config/            Public, sanitized app configuration
    api/analytics/event/   Anonymous funnel event ingestion
    api/reports/           Validated contact and issue submissions
    api/resources/files/    Signed upload/delete tokens for resource files
    api/resources/files/sign/ Short-lived download links for resource files
    api/notifications/      Device push registration and test delivery
    intro/ about/ pro/     Product tour, support, and plan pages
    ambassadors/           Campus ambassador pilot page
    login/                 Account and local-mode entry
    ops/[key]/             Private owner console (secret URL segment)
    sitemap.ts robots.ts opengraph-image.tsx  Public SEO metadata
  components/
    layout/                Sidebar, topbar, notifications, command palette, shell
    providers/             Toast, app config, auth, and campus store composition
    ui/                    Button, Card, Badge, Modal, Tabs, Switch, etc.
    site/                  Landing page, ambassador page, public nav/footer
    tasks/ calendar/ subjects/ projects/ notes/ resources/ widgets/
    notifications/ automations/ assistant/ settings/ dashboard/
  hooks/
    use-campus-store.tsx   Single store: state, CRUD actions, persistence, plan gates
    use-notifications.ts   Browser permission and device push state
  lib/
    app-config.ts          Shared config type, defaults, normalization, pricing
    server/app-config.ts   Server-only product config persistence
    server/admin-auth.ts   Owner session cookies, login attempts, origin checks
    server/admin-credentials.ts  Scrypt passcode storage + rotation
    server/reports.ts      Contact/report storage with local fallback
    analytics.ts           Anonymous browser event + referral capture
    server/resource-storage.ts  Private bucket setup and per-user file cleanup
    server/push.ts         VAPID setup and Web Push delivery
    server/push-subscriptions.ts  Per-profile device subscriptions
    notifications/client.ts Browser permission, subscribe, test, and local alerts
    resource-files.ts      Browser upload/open/delete for cloud and local files
    resource-file-config.ts Shared file limits, accepted types, type inference
    supabase/client.ts     Browser Supabase client (null when unconfigured)
    services/repository.ts Local + Supabase CampusRepository adapters
    services/automation-engine.ts
    services/assistant.ts
    validation.ts          Zod schemas for every entity, form, and plan
    storage.ts             localStorage helpers
    seed.ts                Demo data and the empty new-account workspace
    markdown.ts            Sanitized Markdown renderer
  types/index.ts           Domain model
supabase/schema.sql        Workspaces, app_config, normalized tables, RLS
```

### Data flow

```
UI  →  useCampus() actions  →  AppData state  →  CampusRepository.save()
                                       ↓                ↓
                          automation + reminder pass   localStorage | Supabase
```

- The UI never touches `localStorage` or Supabase directly.
- `CampusRepository` is async for both adapters, so the UI is storage-agnostic.
- `AuthProvider` selects cloud or local mode; `CampusProvider` picks the matching
  repository and user id.
- Persisted data is validated with `appDataSchema` on load. Invalid cloud data is
  reported instead of crashing the workspace.
- Product configuration is separate from user data: it lives in `app_config`
  (or a local JSON file) and is served through `/api/config`.

### Database setup

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the SQL editor. It creates:
   - `workspaces` — one JSONB `AppData` document per user, with RLS.
   - `app_config` — global product configuration, service-role only.
   - `reports` — contact and issue submissions, service-role only.
   - `analytics_events` — anonymous funnel events, service-role only
     (`supabase/analytics.sql` is the standalone migration).
   - normalized reference tables for tasks, subjects, projects, notes,
     resources, events, and automations.
3. Add the URL and anon key to `.env.local`, then restart the dev server.
4. Optionally add `SUPABASE_SERVICE_ROLE_KEY` so product config and reports
   persist to Supabase instead of the local `.data` folder.
5. Set `ADMIN_PASSCODE` and a long random `ADMIN_URL_KEY` before deploying.

Email confirmation must be disabled in Supabase Auth if you want immediate
sign-in after sign-up; otherwise the login page tells the user to confirm first.

### Live Supabase verification

A step-by-step walkthrough lives in `docs/SUPABASE-SETUP.md`. After the schema
is applied and `.env.local` has the project URL, anon key, and service-role key,
run:

```bash
npm run verify:supabase
```

The script creates two temporary users, signs in with the public anon key, and
checks that each user can read and write only their own workspace. It also
confirms that anonymous requests cannot read workspaces or reports, verifies the
shared rate-limit function, and checks that the service role can insert and read
a report. Temporary rows and users are removed at the end, including when a
check fails.

### Deploying

## Marketing & growth

- **Landing page:** `/` with the live demo, install guide, pricing, and FAQ.
  The workspace opens at `/app`; the installed PWA starts there directly.
- **Anonymous analytics:** landing views and funnel events (`demo_started`,
  `signup_started`, `signup_completed`, `onboarding_completed`,
  `first_task_created`, `ambassador_applied`) are stored in Supabase. Run
  `npm run analytics` for a funnel report. Setup and event reference are in
  `docs/ANALYTICS.md`.
- **Ambassador pilot:** the public page at `/ambassadors` generates personal
  referral links and links to the application. Program details, outreach
  templates, and the four-week plan are in `docs/marketing/AMBASSADORS.md`.
- **Referral tracking:** `?ref=<code>` is stored on first visit and sent to
  Supabase as `referred_by` in signup metadata.

For a step-by-step launch with no jargon, follow `docs/LAUNCH.md`. The full
production checklist — Vercel environment variables, Supabase auth URLs, security
headers, install instructions for macOS and Android, and post-deploy verification
commands — is in `docs/DEPLOYMENT.md`.

---

## Verification performed

- `npx tsc --noEmit` passes.
- `npm run build` passes; all routes compile.
- All main routes return 200: `/`, `/tasks`, `/calendar`, `/subjects`,
  `/projects`, `/notes`, `/resources`, `/automations`, `/assistant`,
  `/settings`, `/pro`, `/login`, `/intro`, `/about`.
- Browser-tested tasks, calendar, resources, assistant drafts, automations,
  theme switching, demo Pro activation, free-tier limits, report submission,
  announcement banner, and the local login fallback.
- `npm run verify:supabase` passed against a live project: two real users,
  workspace isolation, blocked anonymous reads, report access, and rate limits.

---

## Honest limitations (v0.2)

- **Pro activation is a demo flag.** There is no checkout, invoice, or server-side
  entitlement verification. Add Stripe/Lemon Squeezy and verify entitlements
  server-side before charging.
- **Install flows were not tested on physical devices.** The manifest, service
  worker, icons, and platform instructions are implemented and the install UI was
  exercised in a browser; final on-device installation still needs a manual pass.
- **The owner console is a single-passcode surface.** It is not a staff/roles
  system. Use Supabase custom claims or a server-side role check for a team.
- **Product config without a service key** is written to `.data/app-config.json`,
  which is fine locally but not durable on ephemeral/serverless hosting.
- **Automations are foreground-only.** There is no cron or background worker.
- **The assistant is a deterministic mock.** It does not call an LLM.
- **Files are one per resource and capped at 10 MB.** Cloud files live in the
  private Supabase Storage bucket `resources`; local demo files live in the
  browser's IndexedDB and are not included in JSON backups, so keep the original
  file if you rely on it.
- **No external calendar sync.**
- **Import replaces the workspace** after validation; it is not a merge.
- **Local and cloud workspaces are separate.** Switching modes does not merge
  data; export a backup first.

---

**Ready to use CampusOS? [Open the live app →](https://campusos2028.vercel.app)**
and install it from your browser.
