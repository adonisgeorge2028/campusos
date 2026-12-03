# Deployment and install guide

CampusOS is a Next.js app backed by Supabase. This guide covers a production
deployment, the security settings that must be in place before real users, and
how the app installs on macOS, Android, iPhone, iPad, Windows, and Linux.

The app is a PWA (progressive web app). There is no App Store or Play Store
bundle: the browser installs the same production site, and the installed app
opens in its own window with an offline shell. Android can later be wrapped as a
Trusted Web Activity if store distribution is ever required.

## 1. Before deploying

You need:

- A GitHub repository containing this project.
- A Supabase project with `supabase/schema.sql` applied.
- A Vercel account (or any Node 20+ host that supports Next.js 15).

Set these environment variables in the host dashboard. Never commit them.

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL, copied from Project Settings → API. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Public anon/publishable key used by the browser. |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server-only key used for config, reports, and rate limits. Never expose it to the browser. |
| `ADMIN_URL_KEY` | Yes | Secret path segment for the owner console, `/ops/<value>`. Use 24+ random characters. |
| `ADMIN_PASSCODE` | Yes in production | Unlocks the owner console. The console stays locked if this is missing in production. |
| `ADMIN_SESSION_SECRET` | Recommended | Dedicated HMAC key for owner session cookies. Without it, the app derives a secret. |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | For push | Public Web Push key generated with `web-push`. |
| `VAPID_PRIVATE_KEY` | For push | Server-only Web Push private key. Never expose it. |
| `VAPID_SUBJECT` | For push | `https://` URL or `mailto:` contact for push services. |
| `SUPABASE_URL` | Optional | Alias for the project URL on the server. |

Generate secrets locally:

```bash
openssl rand -base64 32   # ADMIN_URL_KEY or ADMIN_SESSION_SECRET
```

Use a password manager for `ADMIN_PASSCODE`, and change it from the console
after the first login. The local fallback `Admin@123` is never accepted in a
production build.

## 2. Apply the database schema

In the Supabase SQL Editor, run the current `supabase/schema.sql`. It is
idempotent: tables use `if not exists`, policies are dropped before being
recreated, and the rate-limit function is replaced.

If the project already existed before this version, run `supabase/rate-limit.sql`
(or rerun the whole schema) so that `rate_limits` and `consume_rate_limit`
exist. Without them, the app falls back to an in-memory limiter, which resets on
every serverless instance.

Then verify the database:

```bash
npm run verify:supabase
```

The script uses the service-role key to check schema access, creates two
temporary users, proves workspace isolation with the public anon key, checks
report permissions, exercises the rate-limit function, and deletes everything
it created.

### Resource file storage

No dashboard step is needed for uploaded Resources files. On the first cloud
upload, the server creates a **private** Supabase Storage bucket named
`resources` (10 MB per-file limit) with the service-role key. The browser then
uploads directly to Supabase using a short-lived signed token, and every
download uses a one-hour signed URL. Object paths always start with the signed-in
user's id, and deleting an account removes that user's folder. Files attached in
local demo mode are stored only in that browser's IndexedDB.

### Device notifications and push

Browser notification permission and the on-device test alert need no setup.
Background push needs a VAPID key pair; generate one and add all three values
to the host environment:

```bash
npx web-push generate-vapid-keys
```

Set `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and
`VAPID_SUBJECT=https://your-domain.example`. Keep the private key server-only.
Without these values the app still enables permission and on-device alerts, but
it reports "On" instead of "Push on" and skips background registration.

Device subscriptions are stored in the existing `profiles` table under
`notifications.pushSubscriptions` (JSONB), so no schema change is required. The
server keeps at most five devices per account and drops expired endpoints after
a failed test. The service worker displays incoming pushes and opens the linked
page when one is clicked.

## 3. Deploy to Vercel

1. Push the repository to GitHub.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Framework preset: **Next.js**. Build command: `npm run build`. Output: the
   default `.next`.
4. Add every environment variable from the table above for **Production** and
   **Preview**.
5. Deploy.
6. Add the production domain to Supabase under **Authentication → URL
   Configuration**:
   - Site URL: `https://your-domain.example`
   - Redirect URLs: `https://your-domain.example/**`
7. In **Authentication → Providers → Email**, decide whether sign-ups must
   confirm their address. Disable confirmation for instant onboarding; leave it
   on for public launches.
8. Open `/login` on the deployed site and create a real account. Confirm the
   first-run profile screen appears, then that the dashboard has zero tasks and
   events and a task survives a reload. Sign in as a second user and confirm the
   workspace is empty too.
9. Test deletion with a throwaway account: Settings → Delete my account, type
   the email, confirm, then check that the login and workspace are gone. The
   owner console lists accounts and offers the same deletion with typed
   confirmation.

The owner console is at `https://your-domain.example/ops/<ADMIN_URL_KEY>`. It is
not linked from the app, `/admin` returns 404, and the route sends
`X-Robots-Tag: noindex, nofollow, noarchive`.

## 4. Install on each platform

Installing requires HTTPS in production. `http://localhost` also counts as a
secure origin, so the install button works locally in a production build
(`npm run build && npm start`).

### macOS

- **Chrome or Edge:** open the site, click the install icon in the address bar,
  then **Install**. The app appears in Launchpad and Applications.
- **Safari 17+:** choose **File → Add to Dock**. The app appears in the Dock.

### Android phones and tablets

- Open the site in Chrome.
- Tap the three-dot menu and choose **Install app** (or **Add to Home screen**).
- The app appears in the launcher and app drawer. It opens full-screen without
  browser chrome.

### iPhone and iPad

- Open the site in Safari.
- Tap **Share** → **Add to Home Screen** → **Add**.
- iOS does not show an in-app install prompt; the Settings install card shows
  these steps automatically.

### Windows, Linux, and ChromeOS

- Open the site in Chrome or Edge.
- Click the install icon in the address bar and confirm.

### What the installed app does

- Own window, app icon, and theme color.
- Shortcuts for Tasks, Calendar, and New task on supported launchers.
- Offline shell at `/offline` when the network is unavailable.
- Static assets cached with a versioned service worker; HTML and API responses
  are never cached, so one account cannot see another account's data from disk.
- Supabase auth requests are not intercepted by the worker.

## 5. Security hardening included

| Area | Setting |
| --- | --- |
| Transport | HSTS in production (`max-age=31536000; includeSubDomains`). |
| Headers | CSP, `X-Content-Type-Options`, `X-Frame-Options: DENY`, Referrer Policy, Permissions Policy, COOP, CORP. |
| Owner console | Secret URL, HttpOnly + SameSite=Strict cookie, timing-safe comparison, 8-hour session, rate-limited login, passcode stored as a salted scrypt hash. Rotations persist to a service-role-only Supabase row, with a local file fallback. |
| Rate limits | Shared Postgres counter, hashed client keys, 5 reports / 10 min and 5 failed logins / 10 min. |
| Data | RLS on every table; `app_config`, `reports`, and `rate_limits` have no client policy; service key is server-only. |
| Resource files | Private Storage bucket, per-user path prefixes, short-lived signed upload/download tokens, 10 MB and 60-uploads/hour limits. |
| Indexing | `/ops/*` is `noindex, nofollow, noarchive` and `no-store`. Legacy `/admin` returns 404. |
| Production lock | The owner console reports “No passcode” and refuses login when `ADMIN_PASSCODE` is unset in production. |

The CSP allows inline scripts because Next.js emits hydration data inline. A
nonce-based policy is possible, but it requires threading a nonce through
middleware and every render. If you use a custom Supabase domain, add it to
`connect-src` in `next.config.ts`.

## 6. Operations checklist

- Enable **daily backups** in Supabase (Database → Backups) and test one restore
  into a throwaway project.
- Decide report retention. Delete old rows on a schedule with the service role
  if your policy says so; there is no automatic deletion.
- Watch the Supabase logs for `permission denied` or rate-limit RPC errors.
- Rotate `SUPABASE_SERVICE_ROLE_KEY` if it is ever pasted into chat, a ticket, or
  a client bundle. Rotate the console passcode from inside the console after
  staff changes: the stored hash then overrides `ADMIN_PASSCODE`, so update or
  remove the environment variable afterward to avoid confusion.
- Keep `ADMIN_URL_KEY` private. Changing it invalidates old bookmarks but not
  the passcode.
- Test the installed app after each deploy: the service worker updates on the
  next online load, and old caches are deleted on activation.

## 7. Post-deploy verification

```bash
curl -I https://your-domain.example              # CSP and security headers
curl -I https://your-domain.example/manifest.webmanifest
curl -I https://your-domain.example/icons/icon-512.png
curl -s -o /dev/null -w "%{http_code}\n" https://your-domain.example/admin   # 404
```

In a browser:

1. DevTools → Application → Manifest: name, icons, and installability.
2. Application → Service Workers: `/sw.js` is activated.
3. Lighthouse → PWA/installability checks.
4. `/assistant` and `/pro` show their maintenance panels while those tabs are
   paused in the owner console.
5. Toggle a tab back on in the console, publish, and confirm it renders.
6. Switch Settings → Appearance → **Sand** and check contrast on tasks, notes,
   and the calendar.
