# Launch in 15 minutes (no jargon)

This is the shortest path from this folder to a real `https://` URL that you can
install on your Mac, phone, and tablet. The long version is in
`docs/DEPLOYMENT.md`.

You need two free accounts: **Vercel** (hosting) and **Supabase** (already set
up). No credit card is required for either.

---

## Step 1 — Log in to Vercel from Terminal

```bash
cd "/Users/adonisgeorged/Documents/Default Project"
npx vercel login
```

A browser window opens. Approve the login, then come back to Terminal.

## Step 2 — Create the project

```bash
npx vercel link
```

Answer the prompts:

- Set up and deploy? **Y**
- Which scope? press **Enter** (your account)
- Link to existing project? **N**
- Project name? press **Enter** (`campusos`)
- In which directory is your code? press **Enter** (`.`)
- Want to modify settings? **N**

## Step 3 — Add the secrets

Run each command, then paste the value when asked and press **Enter**.
The values are already in your `.env.local`. Open it with:

```bash
open -a TextEdit .env.local
```

Copy the part **after** the `=` sign.

```bash
npx vercel env add NEXT_PUBLIC_SUPABASE_URL production
npx vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY production
npx vercel env add SUPABASE_SERVICE_ROLE_KEY production
npx vercel env add ADMIN_URL_KEY production
npx vercel env add ADMIN_PASSCODE production
```

For device notifications and background push, add the keys already in
`.env.local` (or generate a new pair with `npx web-push generate-vapid-keys`):

```bash
npx vercel env add NEXT_PUBLIC_VAPID_PUBLIC_KEY production
npx vercel env add VAPID_PRIVATE_KEY production
npx vercel env add VAPID_SUBJECT production
```

Optional, recommended for a stable login cookie:

```bash
openssl rand -base64 32
npx vercel env add ADMIN_SESSION_SECRET production
```

`ADMIN_URL_KEY` is the secret path of your owner console. Reuse the one in
`.env.local` so your bookmark keeps working. `ADMIN_PASSCODE` is the password
for that console — use a long one, not `Admin@123`.

> The service-role key is secret. Only paste it into the Vercel prompt. Never
> put it in a `NEXT_PUBLIC_` variable, a chat, or a screenshot.

## Step 4 — Deploy

```bash
npx vercel --prod
```

The last line prints your URL, for example
`https://campusos-xxxx.vercel.app`. Open it.

## Step 5 — Tell Supabase about the domain

In the Supabase dashboard: **Authentication → URL Configuration**

- **Site URL**: your Vercel URL
- **Redirect URLs**: your Vercel URL followed by `/**`

Save. Then open `https://your-url/login`, create an account, add one task, and
reload the page. If the task is still there, cloud sync works.

Then open **Resources → Add resource**, attach a small PDF or image, and save.
Click **Open file**: it should open through a private, expiring link. The
`resources` storage bucket is created automatically on that first upload, so
there is no dashboard step for files.

Then open **Widgets**. Switch between Aurora, Frost, Tint, and Noir, preview the
Mac, tablet, and phone widths, and choose **Enable notifications** followed by
**Send test**. Background push needs the VAPID values from Step 3; without them
the test still appears as an on-device alert while CampusOS is open.

Finally, in the Supabase SQL Editor run `supabase/analytics.sql` once. It
creates the private `analytics_events` table used by the landing page funnel.
Without it the site still works; analytics events simply return `stored: false`.
After collecting some visits, run `npm run analytics` locally for a funnel
report. See `docs/ANALYTICS.md`.

## Step 6 — Install it

- **Mac (Chrome/Edge):** click the install icon in the address bar → Install.
- **Mac (Safari 17+):** File → Add to Dock.
- **Android:** Chrome menu → Install app.
- **iPhone/iPad:** Safari → Share → Add to Home Screen.
- **Windows/Linux:** Chrome/Edge → install icon in the address bar.

The installed app opens in its own window and shows `/offline` when the network
drops.

## Step 7 — Owner console

Your console is at:

```text
https://your-url/ops/<ADMIN_URL_KEY>
```

Sign in with `ADMIN_PASSCODE`. From there you can:

- turn individual tabs (including Pro and AI Assistant) on or off,
- set Free/Pro automation limits,
- edit pricing, announcement, version, and release notes,
- read contact/report messages.

`/admin` always returns 404. The console is not linked anywhere in the app.

---

## If you prefer GitHub instead

Vercel can also import from GitHub. Create an empty **private** repository at
<https://github.com/new>, then:

```bash
git remote add origin https://github.com/YOUR-NAME/campusos.git
git push -u origin main
```

When Git asks for a password, use a **personal access token** (GitHub →
Settings → Developer settings → Tokens), not your account password. Then import
the repo at <https://vercel.com/new> and add the same variables in the Vercel
dashboard under **Settings → Environment Variables**.

The first commit was created with a placeholder author (`CampusOS
<dev@campusos.local>`) because this Mac has no Git name set. To use your own
name before pushing:

```bash
git config user.name "Your Name"
git config user.email "you@example.com"
git commit --amend --reset-author --no-edit
```

## After launch

- Test the install on each device.
- Run through the post-deploy checks in `docs/DEPLOYMENT.md` §7.
- Change the console passcode from inside the console.
- Keep `ADMIN_URL_KEY` private; changing it invalidates old bookmarks.
