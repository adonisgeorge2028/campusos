# Live Supabase setup and verification

CampusOS runs without Supabase in local demo mode. This guide connects a real
project and verifies the parts that only a live database can prove: auth,
workspace isolation, and report permissions.

You need a free Supabase account. Do not paste keys into chat; put them in
`.env.local`, which is ignored by git.

## 1. Create the project

1. Open <https://supabase.com/dashboard> and sign in.
2. Create a new project. Choose any region close to you and save the database
   password in your password manager.
3. Wait until the project finishes provisioning.

## 2. Apply the schema

1. Open **SQL Editor** in the Supabase dashboard.
2. Open `supabase/schema.sql` from this repository.
3. Paste the whole file into the editor and run it.
4. Confirm these tables exist under **Table Editor**:
   - `workspaces`
   - `app_config`
   - `reports`
   - `rate_limits`
   - the normalized reference tables (`tasks`, `subjects`, `projects`, etc.)

The schema enables Row Level Security. `workspaces` is self-owned;
`app_config`, `reports`, and `rate_limits` have no client policy and are
reachable only through the server-side service role. The file ends with explicit
`grant` statements because projects created after October 2025 do not always
inherit the old default table privileges.

If the SQL editor reports `permission denied for table ...` when you verify,
run `supabase/grants.sql` in a new query tab. It contains the same grants and is
safe to run more than once. RLS still controls which rows each role can see.

For a project that predates the shared rate limiter, run
`supabase/rate-limit.sql` once. It adds `rate_limits` and the
`consume_rate_limit` function that the report form and console login use.

## 3. Add the environment values

Open **Project Settings → API** and copy:

- Project URL
- `anon` public key
- `service_role` secret key

Append them to `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

Keep the existing `ADMIN_URL_KEY` line. Never prefix the service-role key with
`NEXT_PUBLIC_`, and never commit `.env.local`.

Restart the dev server after changing environment values.

## 4. Verify end to end

```bash
npm run verify:supabase
```

The script:

1. Checks that `workspaces`, `app_config`, and `reports` are reachable with the
   service role.
2. Creates two temporary users with confirmed email addresses.
3. Signs both in with the public anon key.
4. Inserts one workspace per user.
5. Proves user A sees only their own row.
6. Proves user A cannot read or update user B's row.
7. Proves an anonymous client cannot read workspaces or reports.
8. Calls the shared rate-limit function and confirms it blocks the next request.
9. Inserts and reads a report with the service role.
10. Deletes the temporary users, workspaces, report, and rate-limit row.

A passing run ends with:

```text
Live Supabase verification passed.
```

If it fails, the script prints the failing check and still attempts cleanup.

## 5. Try the app

1. Open `http://localhost:3000/login`.
2. Create an account with email and password.
3. Add a task, refresh, and confirm it restores from Supabase.
4. Sign out, sign in as a second account, and confirm the workspace is empty.
5. Submit a report from `/about` and confirm it appears in the owner console.

If Supabase has email confirmation enabled, the login page explains that the
address must be confirmed before sign-in succeeds. Disable confirmation for a
quick local test.

## Troubleshooting

| Symptom | Likely cause |
| --- | --- |
| `relation "workspaces" does not exist` | `supabase/schema.sql` was not run. |
| `new row violates row-level security policy` | The user id does not match `auth.uid()`, or the insert is using the wrong key. |
| `Invalid API key` | The anon or service-role key is wrong, or the dev server was not restarted. |
| Login succeeds but the workspace does not sync | Check the browser console and the Supabase logs; confirm RLS is enabled on `workspaces`. |
| Report insert fails | Run the schema again, or confirm the `reports` table exists. |
| `verify:supabase` says configuration is missing | Add all three values to `.env.local` and run the command from the project root. |
