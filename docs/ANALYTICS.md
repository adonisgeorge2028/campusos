# CampusOS analytics

CampusOS uses **first-party anonymous analytics** stored in Supabase. There is
no ad tracker, no third-party analytics script, and no paid service.

## What is collected

Each event stores:

| Field | Example | Notes |
| --- | --- | --- |
| `name` | `landing_view` | Event name |
| `path` | `/` | Page path |
| `session_id` | random UUID | Per-browser-tab id from `sessionStorage` |
| `device` | `phone` / `tablet` / `desktop` | Derived from viewport and user agent |
| `referrer` | `google.com` | Hostname only |
| `ref_code` | `maya-ucla` | First-touch `?ref=` or `?utm_source=` value |
| `metadata` | `{"source":"landing_hero"}` | Small flat object (max 12 keys) |
| `created_at` | timestamp | Server-side `now()` |

No email, name, IP address, user id, or workspace content is stored. The API
route hashes the client IP only for rate limiting through the existing
`rate_limits` table.

## Setup (existing deployment)

1. Open the Supabase dashboard → **SQL Editor**.
2. Run [`supabase/analytics.sql`](../../supabase/analytics.sql). This creates
   `public.analytics_events` with RLS enabled, revokes access from `anon` and
   `authenticated`, and grants only the service role.
3. Make sure `SUPABASE_SERVICE_ROLE_KEY` is set in Vercel Production. It already
   is needed for reports, the owner console, and push.
4. Deploy. Events start flowing immediately from `/`.

Fresh projects get the table from `supabase/schema.sql` automatically.

## Funnel events

| Event | When it fires |
| --- | --- |
| `landing_view` | First time the landing page is opened in a browser tab |
| `demo_started` | Visitor clicks **Try the live demo** (hero, pricing, or footer) or uses the login page's local demo |
| `signup_started` | Visitor submits the signup form or clicks a signup CTA |
| `signup_pending_confirmation` | Supabase requires an email confirmation before login |
| `signup_completed` | Account created and signed in immediately |
| `signin_started` / `signin_completed` | Existing user signs in |
| `onboarding_completed` | First-run profile setup and tour are finished |
| `first_task_created` | First task is added to an empty workspace |
| `ambassador_link_copied` | Referral link is copied on `/ambassadors` |
| `ambassador_applied` | Application email link is clicked |

## Report

```bash
npm run analytics        # last 30 days
npm run analytics -- 7   # last 7 days
```

The script reads `.env.local` through Node's `--env-file` flag, fetches events
with the service-role key, and prints unique-session counts, conversion rates,
ambassador codes, and landing views by day. It never writes to the database.

## Privacy choices

- Analytics calls are fire-and-forget and never block navigation or form
  submission.
- If Supabase is not configured, `/api/analytics/event` returns
  `{ ok: true, stored: false }` and no local file is written.
- The table is service-role only. Browser clients cannot read event rows.
- Referral codes are lowercased and stripped to `[a-z0-9_-]` before storage.
