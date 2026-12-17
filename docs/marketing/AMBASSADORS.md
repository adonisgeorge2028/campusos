# CampusOS campus ambassador pilot

A small, low-pressure pilot for students who want to help their campus run a
calmer semester. The public page lives at `/ambassadors`.

## Goal

Win **one campus / one major first** — not "everyone". Success is not raw
reach; it is:

- 5–10 students per ambassador who try the demo,
- 2–3 real signups per ambassador in the first two weeks,
- 1 useful piece of feedback per ambassador per week.

## Offer

- **Free Pro during the pilot** (demo entitlement — no payment is processed).
- **Personal referral link:** `https://campusos2028.vercel.app/?ref=<code>`.
- **Direct line to the builder** for feedback, bugs, and feature requests.
- **Early access** to new features and the launch kit (short-video scripts and
  post templates).
- A short written reference or thanks for the strongest ambassadors.

No follower minimum. Campus relevance and honesty matter more than reach.

## Expectations

1. **Share honestly, not spam.** Post in 1–2 places a week where you already
   hang out. Always disclose that you are an ambassador.
2. **Get 5 real students trying it.** Help classmates install it and watch where
   they get stuck.
3. **Send a five-minute weekly note.** What worked, what confused people, and
   one thing you would change.
4. **Never promise unshipped features.** Widgets in particular are still under
   development and should not be marketed as finished.

## Four-week plan

| Week | Ambassador action | Builder support |
| --- | --- | --- |
| 1 | Pick a code, try the demo, add your own semester | Reply with code + personalized pitch |
| 2 | Share once in a class or club chat; help two friends install | Fix any install blockers within 24h |
| 3 | Post one short video/story showing your setup | Provide script + reply to comments |
| 4 | Send a feedback note; recommend one more ambassador | Thank-you note + next steps |

## Referral tracking

- The landing page captures `?ref=<code>` (or `?utm_source=<code>`) on first
  visit and stores it in `localStorage` (`campusos:referral`).
- Signup sends it to Supabase as `referred_by` in `raw_user_meta_data`, and the
  analytics event records `ref_code`.
- View counts by code in the funnel report:

```bash
npm run analytics -- 30
```

The link contains no personal information. Ask ambassadors to use a simple,
non-sensitive code (for example `maya-ucla`).

## Application

Candidates apply by email (the address comes from `NEXT_PUBLIC_CONTACT_EMAIL`
on `/ambassadors`) or through the contact form on `/about#contact`. Ask for:

- Name, school, year, major
- Where they would share CampusOS (group chats, clubs, socials)
- Preferred referral code
- Why they want to help

Reply within a few days with a yes/no and the next step. Keep the first cohort
to **5–8 ambassadors** so feedback stays manageable.

## Outreach messages

**DM to a classmate**

> Hey — I'm helping test CampusOS, a free planner built for semesters (tasks,
> calendar, classes, notes in one tab). Could you try the 2-minute demo and tell
> me what confuses you? No signup needed: https://campusos2028.vercel.app/?ref=<code>

**Club / group chat post**

> If anyone is tired of chasing deadlines across five apps: I've been using
> CampusOS for my classes and it's genuinely calmer. It's free, installs from
> the browser, and you can try the demo without an account:
> https://campusos2028.vercel.app/?ref=<code>
>
> (I'm a campus ambassador for it — happy to hear what you'd change.)

**Short-video script (20–30 seconds)**

1. Hook: "POV: your entire semester lives in one tab."
2. Screen record the Today view and one quick task add.
3. Show the install step on your laptop or phone.
4. Close: "Free to try, link in bio — tell me what to fix."

## Weekly check-in template

Copy this into an email or DM every week:

```text
School:
Link shares this week:
Students who tried it:
Students who signed up with my code:
What confused people:
One thing I'd change:
```

## Ground rules

- No spam, no fake accounts, no incentivized reviews, and no paid ads unless
  explicitly agreed.
- Always disclose the ambassador relationship.
- Do not advertise features that are still under development.
- Protect privacy: never share another student's data or screenshots of their
  workspace.
