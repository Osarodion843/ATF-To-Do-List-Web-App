# To-Do

[![CI](https://github.com/Osarodion843/ATF-To-Do-List-Web-App/actions/workflows/ci.yml/badge.svg)](https://github.com/Osarodion843/ATF-To-Do-List-Web-App/actions/workflows/ci.yml)

A small, secure to-do list app with user accounts. Built by **Phantom Builders** for the ATF team warm-up exercise.

**Live app:** https://atf-to-do-list-web-app.vercel.app

Sign up with any email and a password of at least 8 characters, create a list, add items and tick them off. Your lists are private to your account and saved on the server, so they appear on any device you log in from.

### Test account

For judging, as requested by ATF. You can also simply sign up with your own email.

| Email                             | Password   |
| --------------------------------- | ---------- |
| `info@africantechnologyforum.org` | `danmanji` |

This is a shared demo account: anyone with these details can see and change its lists.

## Features

Everything below works on the live URL.

- **Accounts:** sign up, log in and log out with email and password. The session survives refreshes and reopening the browser. Errors are specific ("Incorrect email or password", "An account with this email already exists") and never reveal which credential was wrong. A show/hide button on the password field lets you check a long password for typos before submitting; it hides the password again on submit.
- **Protected pages:** signed-out visitors are sent to the login page. After logging out, the Back button shows no list data.
- **Lists:** create, rename in place, and delete after a confirmation that names the list. You only ever see your own lists, newest first, each with its "N open" count.
- **Items:** add (Enter submits), edit in place, tick and untick, and delete. Done items are struck through, dimmed and grouped under their own "Done" heading, so the state is never shown by colour alone. Ticks appear instantly and roll back with a message if the server rejects them.
- **Filter and clear completed:** show All, Open or Done items, with counts. The choice is kept in the URL (`?filter=open`), so it survives a refresh. "Clear completed" deletes a list's done items after a confirmation and is disabled when there are none.
- **Due dates:** each item can have an optional due date and time, entered and shown in the user's own time zone and stored in UTC. Open items past their due time are marked with a red edge **and** the word "Overdue"; ticking one removes the warning. A **Due soon** panel at the top of the lists page shows open items due in the next 24 hours plus any that are overdue, each linking to its list.
- **Reminders:** a few hours before an open item is due, its owner gets one email listing what is due and, if they turned it on, a notification on each of their devices. See [Reminders](#reminders).
- **Dark mode:** follows the device's light or dark setting by default, including live changes. A toggle in the header switches theme and is remembered on that device. A small script in `<head>` applies the theme before the first paint, so there is no flash of the wrong colours. Both themes meet WCAG AA contrast (`npm run check:contrast`).
- **Designed states:** empty states that say what to do next, loading skeletons, a "Try again" error page, inline messages when the connection drops, and a not-found page for lists that do not exist or belong to someone else.
- **Responsive and accessible:** usable from 360 px wide with no sideways scrolling and touch targets of at least 44 px. Every input has a label, focus is always visible, the delete dialog keeps focus inside it and closes on Escape, and a "Skip to content" link leads past the header.

## Stack and hosting

| Area              | Choice                                                                                       |
| ----------------- | -------------------------------------------------------------------------------------------- |
| Framework         | [Next.js 16](https://nextjs.org) (App Router, Server Actions), React 19, TypeScript (strict) |
| Auth and database | [Supabase](https://supabase.com): Postgres, Supabase Auth, Row Level Security                |
| Styling           | Tailwind CSS 4                                                                               |
| Validation        | Zod, on the server for every input                                                           |
| Hosting           | Vercel (functions pinned to Frankfurt, `fra1`) and Supabase (Frankfurt, `eu-central-1`)      |
| Tests             | Vitest (unit), Playwright (end-to-end), a two-user isolation script against a real database  |

## How it works

- **Authentication.** Supabase Auth stores and hashes passwords; the app never sees or stores them. The session lives in HTTP cookies managed by `@supabase/ssr`. `src/proxy.ts` (Next.js 16's name for middleware) refreshes the session on every page request and redirects signed-out visitors away from `/lists`. The signed-in layout checks again with `getClaims()`, which verifies the token's signature, so the redirect is never the only protection.
- **Authorisation.** Row Level Security is enabled on both tables. Every policy compares `user_id` with `auth.uid()`, and an item can only be added to or moved into a list its owner owns. The open-count view runs with the caller's permissions (`security_invoker`). The anonymous role has no access to any table. The owner of a new row is filled in by the database from the session, never read from a form. See [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql).
- **Mutations.** All changes go through Server Actions in [`src/lib/actions`](src/lib/actions). Each one re-checks the session, validates its input with Zod, and returns `{ ok }` or `{ error }` instead of throwing for expected failures. The client wraps every call so a dropped connection becomes an inline message rather than a crash.
- **Rendering.** Every page is per-user and rendered at request time. Next.js's Cache Components feature is deliberately left off so that signed-in pages are never served from a cache after logout.

```
src/
  app/              routes: (auth)/login, (auth)/signup, (app)/lists, (app)/lists/[id],
                    api/health, api/cron/reminders
  components/       UI components (forms, list and item rows, dialog, theme toggle,
                    due dates, error and loading states)
  lib/
    actions/        Server Actions: auth, lists, items
    supabase/       browser, server, proxy and service-role clients
    auth.ts         current-user helper (per-request, verified)
    validation.ts   Zod schemas shared by actions and tests
    due-dates.ts    local-time display and UTC conversion for due dates
    reminders.ts    reminder job logic (pure, unit-tested)
    email.ts        Resend wrapper
    theme.ts        theme choice and the pre-paint theme script
  proxy.ts          session refresh and route protection
supabase/migrations/  0001_init.sql (schema, RLS, view, grants),
                      0002_reminder_job_grants.sql (least privilege for the job),
                      0003_push_subscriptions.sql (device notifications, with RLS)
scripts/            test-rls.mts (isolation test), check-contrast.mjs (WCAG check)
tests/e2e/          Playwright browser tests
.github/workflows/  ci.yml (checks on every push), reminders.yml (every 15 minutes)
```

## Run it locally

You need Node.js 22.18 or newer (developed on Node 24; the app itself runs on 20.9+, but `npm run test:rls` runs TypeScript directly), npm, and a free Supabase account.

1. **Clone and install**

   ```bash
   git clone https://github.com/Osarodion843/ATF-To-Do-List-Web-App.git
   cd ATF-To-Do-List-Web-App
   npm install
   ```

2. **Create a Supabase project** at [supabase.com](https://supabase.com). Then, in its dashboard:
   - **SQL Editor:** run the files in `supabase/migrations/` in order: `0001_init.sql`, `0002_reminder_job_grants.sql`, `0003_push_subscriptions.sql`.
   - **Authentication → Sign In / Providers:** turn **off** "Confirm email", and in the Email provider set the minimum password length to **8**.

3. **Add your keys.** Copy the example file and fill in the values from **Project Settings → API Keys**:

   ```bash
   cp .env.example .env.local
   ```

4. **Start the app** and open http://localhost:3000

   ```bash
   npm run dev
   ```

### Environment variables

| Name                                                | Required                                         | Purpose                                                                                          |
| --------------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| `NEXT_PUBLIC_SUPABASE_URL`                          | Yes                                              | Supabase project URL                                                                             |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`              | Yes                                              | Publishable (public) key. Safe in the browser because Row Level Security protects the data       |
| `SUPABASE_SERVICE_ROLE_KEY`                         | For reminders, `test:rls` and `test:e2e` cleanup | Secret key that bypasses RLS. Server-side only; never prefix it with `NEXT_PUBLIC_` or commit it |
| `CRON_SECRET`                                       | For reminders                                    | Shared secret the scheduled job sends to the reminders endpoint                                  |
| `GMAIL_USER`, `GMAIL_APP_PASSWORD`                  | For reminders (preferred)                        | Gmail address and Google app password used to send reminder emails over SMTP                     |
| `RESEND_API_KEY`                                    | Fallback for reminders                           | Used only when the Gmail variables are not set                                                   |
| `EMAIL_FROM`                                        | No                                               | Resend sender address; defaults to Resend's test sender `onboarding@resend.dev`                  |
| `REMINDER_LEAD_HOURS`                               | No                                               | Hours before the due time to remind, 1 to 48 (default 3)                                         |
| `REMINDER_TIME_ZONE`                                | No                                               | Time zone for due times in emails (default `Africa/Lagos`)                                       |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | For device notifications                         | Web push key pair (`npx web-push generate-vapid-keys`); the private key is server-only           |

## Scripts and tests

| Command                       | What it does                                                         |
| ----------------------------- | -------------------------------------------------------------------- |
| `npm run dev`                 | Start the development server                                         |
| `npm run build` / `npm start` | Production build and server                                          |
| `npm run lint`                | ESLint                                                               |
| `npm run typecheck`           | Generate route types and run `tsc --noEmit`                          |
| `npm test`                    | Unit tests (Vitest): validation, filter and reminder logic           |
| `npm run test:rls`            | Two-user isolation test against the Supabase project in `.env.local` |
| `npm run test:e2e`            | Browser tests (Playwright) at desktop and phone sizes                |
| `npm run check:contrast`      | WCAG AA contrast check of both colour themes                         |
| `npm run format`              | Prettier                                                             |

`npm run test:rls` creates two throwaway users, then checks that user B cannot read, rename, edit, tick, delete, add to, move items into, or take ownership of user A's data, and that signed-out requests get nothing. It deletes both users and their data when it finishes, even if a check fails, and exits with code 1 if any check fails. It needs `SUPABASE_SERVICE_ROLE_KEY` to create and delete the users.

`npm run test:e2e` builds the app, starts it on port 3100 and drives a real browser through:

- **The main flow:** a signed-out visitor is redirected to login; a new user signs up, creates a list, adds two items, ticks one, refreshes, checks the open count on both pages, logs out, presses Back without seeing list data, is redirected, and logs back in to find the data intact; a wrong password shows "Incorrect email or password".
- **Filter and clear completed:** the All / Open / Done filter, the URL, refresh, and clearing only done items.
- **Dark mode:** following the system setting, the toggle, and the choice surviving a reload.
- **Password field:** showing and hiding the password, by mouse and keyboard, and hiding it again on submit.
- **Notifications:** the "Notifications on this device" card in its allowed and blocked states, plus the installable app manifest and an uncached service worker. Real push delivery is checked by hand, since a headless test browser cannot receive pushes.
- **Due dates:** shown in local time (the browser runs in Tokyo time to prove it), overdue marking, the Due soon panel, and clearing a due date.

Each test runs at desktop and phone size, and the accounts it creates are deleted at the end. Install the browser once with `npx playwright install chromium`. To run the same tests against a deployed site, set `E2E_BASE_URL` (in PowerShell: `$env:E2E_BASE_URL="https://atf-to-do-list-web-app.vercel.app"; npm run test:e2e`).

**Continuous integration:** [`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs lint, formatting, type checking, unit tests, the contrast check and a production build on every push and pull request. The isolation and browser tests need a real Supabase project and its secret key, so they are run locally (both also pass against the live site).

## Reminders

A scheduled job reminds each user once, a few hours before their open items are due (teammate suggestion, PRD 7.3): by email, and by a notification on any device where they turned notifications on.

- [`.github/workflows/reminders.yml`](.github/workflows/reminders.yml) runs every 15 minutes and calls `POST /api/cron/reminders` with the `CRON_SECRET`.
- The endpoint finds open items with a due date between 24 hours ago and `REMINDER_LEAD_HOURS` from now that have not been reminded yet, groups them per user, and sends **one email per user** listing their items, lists and due times.
- Emails are sent through **Gmail** (SMTP with a Google app password), so any user can receive them. Resend is supported as a fallback, behind the same small `sendEmail()` wrapper in [`src/lib/email.ts`](src/lib/email.ts).
- After a successful send, `reminder_sent_at` is set on exactly those items, so they are never reminded twice, and the workflow never runs two jobs at once. If sending fails, the items stay unmarked and the next run retries them.
- Addresses on reserved test domains (`example.com`, `.test`, `.invalid` and similar), used by the automated tests, are never emailed.
- **Device notifications (web push):** the lists page has a "Notifications on this device" card. Turning it on registers a service worker ([`public/sw.js`](public/sw.js)) and stores the browser's push subscription in `push_subscriptions` (Row Level Security: each user only sees and manages their own). The job sends each device a short notification that opens the list when tapped. If either the email or any notification reaches the user, the items count as reminded. Devices whose browser has revoked the subscription are removed. Logging out unsubscribes the device, so a shared device stops showing that account's reminders.
- Done items never trigger a reminder. Changing or clearing a due date resets the item's reminder (database trigger).
- The logic in [`src/lib/reminders.ts`](src/lib/reminders.ts) is unit-tested with a fake clock and fake services.

**Honest limits**

- GitHub may start scheduled runs several minutes late, so reminders are approximate (minutes, not seconds).
- Reminders come from a personal Gmail address, and Gmail caps sending at a few hundred messages a day: fine for this exercise, not for a large user base (that would need a verified sending domain).
- On **iPhone and iPad**, Apple only allows notifications for web apps added to the Home Screen (iOS 16.4 or later): tap Share, then Add to Home Screen, then turn notifications on from the installed app. The card explains this. Android and desktop browsers work directly.
- The in-app **Due soon** panel shows the same information to every user, with or without email or notifications.
- Only items with a due date get reminders.

## Security notes

- Passwords are hashed by Supabase Auth and never touch the app's own code or tables.
- No secrets are committed: only `.env.example` with placeholders is in git. The only credentials in the repo are those of the shared [test account](#test-account), published on purpose for judging. The service-role key is only used server-side, by the reminders job and the test scripts, and is never imported into browser code (`src/lib/supabase/admin.ts` is marked `server-only`).
- The reminders endpoint only accepts `POST` with `Authorization: Bearer <CRON_SECRET>`, compared in constant time; anything else gets `401`. It returns counts only, never personal data. Item text in emails is HTML-escaped.
- Row Level Security enforces isolation in the database itself, so it holds even for requests that bypass the UI.
- Every Server Action re-verifies the session and validates input on the server.
- All traffic is HTTPS. Responses carry security headers: `frame-ancestors 'none'` and `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, a strict referrer policy, a permissions policy, and HSTS. There is no script-source Content Security Policy, because Next.js inline scripts would need per-request nonces. The app's own inline scripts are the fixed theme snippet (`src/lib/theme.ts`) and a date formatter (`src/components/LocalDateTime.tsx`) that rewrites a due date into local time before first paint; every value it embeds is JSON-encoded, and none is free text typed by a user.

## Known issues and limits

- The free Supabase plan can pause a project after a period of inactivity. The reminders job touches the database every 15 minutes, which keeps it active.
- There is no password reset by email.
- Email confirmation is off by design, so that a new user can start immediately, as the brief requires.

## Deliberately left out

Drag-and-drop reordering, list sharing, social sign-in, password reset, teams and offline mode. Each would add risk to the core app, and none is needed for a simple, secure personal to-do list.
