# Implementation Plan: To-Do List Web App (ATF Team Warmup)

Read `prd.md` first. This file says **what to build, in what order, and how to know each step is done.**

**Deadline:** Tue 22 Dec 2026, 21:05 UTC (22:05 Lagos). **Today is Sat 19 Dec.** Internal target: submit by Tue 12:00 Lagos.

## How to use this file (instructions for the coding agent)

1. Work **phase by phase**. Do not start a phase until the previous phase's acceptance checks pass. Commit at the end of every phase with a clear message.
2. **Core first.** Phases 0 to 6 are the required app. Phases 7 and 8 are stretch work and may only start after the **Core freeze gate** at the end of phase 6.
3. **Deploy early and often.** A feature that does not work on the live URL counts as missing, so deploy after every phase and test there, not only locally.
4. Library APIs change. Before using Next.js, `@supabase/ssr` or any other package, **read the current official docs for the installed version** rather than relying on memory. Where this plan names a function or file, verify it still exists.
5. **Never commit secrets.** Only `.env.example` (with placeholder values) goes in git. Never put the service-role key in a `NEXT_PUBLIC_` variable.
6. Some steps need the human (accounts, dashboards, passwords). They are listed as **Human tasks**. Stop and ask for them instead of guessing.
7. Keep the code small and readable. AI will review the source for quality: strict TypeScript, no dead code, consistent patterns, short comments only where the reason is not obvious.
8. If a requirement and this plan disagree, the requirement in `prd.md` wins. Flag the conflict.

**Kickoff prompt for the human to paste:**

> Read `prd.md` and `implementation_plan.md`. Build the app phase by phase. Start with the Human tasks list and tell me exactly what you need from me. After each phase, run its acceptance checks, commit, and tell me what to verify on the live URL. Do not begin stretch phases until I confirm the core freeze gate.

## Human tasks

| # | Task | Needed by |
|---|---|---|
| H1 | Create a GitHub repository (public is simplest, or private and share with judges later) | Phase 0 |
| H2 | Create a Supabase project. Note the project URL and the anon/publishable key (public). Keep the service-role/secret key private | Phase 1 |
| H3 | In the Supabase dashboard, **turn off "Confirm email"** for sign-up (Authentication settings) and set the minimum password length to 8 | Phase 2 |
| H4 | Create a Vercel project from the GitHub repo. Add the environment variables from the table below. Confirm HTTPS works on the deployed URL | Phase 0 (skeleton), Phase 1 onward (variables) |
| H5 | After the app is live, sign up the **test account** through the real sign-up page, then create one list with a mix of done and open items. Share the credentials **privately with ATF** only (never in the repo or README) | Phase 9 |
| H6 | If doing reminders: create a Resend account and API key (or choose Gmail SMTP with an app password). Add `CRON_SECRET`, `APP_URL` and the email variables to Vercel and to GitHub Actions secrets | Phase 8 |
| H7 | Final submission on the ATF page: public URL, repository link, tick the test-account checkbox, submit | Phase 9 |

## Environment variables

| Name | Where | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Vercel, local | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Vercel, local | Public anon (called "publishable" in newer dashboards) key. Safe in the browser because Row Level Security protects the data |
| `SUPABASE_SERVICE_ROLE_KEY` | Vercel (server only), local | Secret key. **Only** used by the reminders job and the optional seed script. Never imported into client code |
| `CRON_SECRET` | Vercel, GitHub Actions | Protects the reminders endpoint (phase 8) |
| `APP_URL` | GitHub Actions | The live URL the scheduled job calls |
| `RESEND_API_KEY`, `EMAIL_FROM` | Vercel | Email provider (phase 8) |
| `REMINDER_LEAD_HOURS` | Vercel | Default `3` |

Provide `.env.example` with every name and an empty or placeholder value.

## Target structure

```
.
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx, page.tsx, not-found.tsx, globals.css
│  │  ├─ (auth)/login/page.tsx
│  │  ├─ (auth)/signup/page.tsx
│  │  ├─ (app)/layout.tsx              # checks the session, renders header + logout
│  │  ├─ (app)/lists/page.tsx
│  │  ├─ (app)/lists/[id]/page.tsx
│  │  └─ api/{health,cron/reminders}/route.ts
│  ├─ components/                      # ListCard, NewListForm, ItemRow, AddItemForm, ConfirmDialog, ...
│  ├─ lib/
│  │  ├─ supabase/{client,server,middleware,admin}.ts
│  │  ├─ actions/{auth,lists,items}.ts # server actions, each validates with zod
│  │  ├─ validation.ts
│  │  ├─ email.ts, reminders.ts        # phase 8
│  └─ middleware.ts                    # named `proxy.ts` in newer Next.js: check the docs
├─ supabase/migrations/0001_init.sql
├─ scripts/{seed.ts,test-rls.ts}
├─ tests/e2e/
├─ .github/workflows/{ci.yml,keepalive.yml,reminders.yml}
├─ .env.example, .gitignore, README.md, prd.md, implementation_plan.md
```

## Schedule (Lagos time)

| When | Goal |
|---|---|
| Sat 19 Dec (today) | Phases 0 to 3: scaffold, deploy skeleton, database, auth, lists |
| Sun 20 Dec | Phases 4 to 6: items, polish, tests, README. **Core freeze gate by Sunday night** |
| Mon 21 Dec | Phase 7 (filter, dark mode, due dates), then phase 8 (reminders) if time remains |
| Tue 22 Dec | Phase 9: final QA, test account, keep-alive check, **submit by 12:00**. Hard stop for changes 18:00 |

If Sunday night passes without the core freeze, **drop all stretch work** and spend Monday on the core.

---

## Phase 0: Scaffold and deploy a skeleton (about 45 min)

**Steps**

1. Create the app: `npx create-next-app@latest todo-app --typescript --tailwind --eslint --app --src-dir --use-npm` (check the current flags). Turn on TypeScript strict mode.
2. Add dependencies: `@supabase/supabase-js`, `@supabase/ssr`, `zod`. Dev: `vitest`, `@playwright/test`, `prettier`.
3. Add `.gitignore` entries for `.env*` (except `.env.example`), `.next`, `node_modules`, Playwright output.
4. Add `.env.example`. Push to the GitHub repo (H1).
5. Connect to Vercel (H4) and deploy the default page.
6. Add `GET /api/health` returning `{ ok: true }`.

**Acceptance checks**

- [ ] The live HTTPS URL loads
- [ ] `npm run lint`, `npx tsc --noEmit` and `npm run build` pass
- [ ] No secrets in git (`git log -p | grep -i key` finds nothing real)

## Phase 1: Database and security (about 45 min)

Needs H2. Save this as `supabase/migrations/0001_init.sql`. The human runs it in the Supabase SQL editor (or with the Supabase CLI). Review it before running.

```sql
-- Tables ---------------------------------------------------------------
create table public.lists (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (char_length(btrim(name)) between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.items (
  id               uuid primary key default gen_random_uuid(),
  list_id          uuid not null references public.lists (id) on delete cascade,
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  text             text not null check (char_length(btrim(text)) between 1 and 500),
  done             boolean not null default false,
  completed_at     timestamptz,
  due_at           timestamptz,
  reminder_sent_at timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index lists_user_id_idx on public.lists (user_id);
create index items_list_id_idx on public.items (list_id);
create index items_user_id_idx on public.items (user_id);
create index items_due_open_idx on public.items (due_at)
  where done = false and due_at is not null;

-- Triggers -------------------------------------------------------------
create function public.lists_before_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

create function public.items_before_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  if new.done and not old.done then
    new.completed_at = now();
  elsif not new.done and old.done then
    new.completed_at = null;
  end if;
  if new.due_at is distinct from old.due_at then
    new.reminder_sent_at = null;   -- a changed due date gets a fresh reminder
  end if;
  return new;
end $$;

create trigger lists_before_update before update on public.lists
  for each row execute function public.lists_before_update();
create trigger items_before_update before update on public.items
  for each row execute function public.items_before_update();

-- Row Level Security ---------------------------------------------------
alter table public.lists enable row level security;
alter table public.items enable row level security;

create policy lists_select_own on public.lists for select to authenticated
  using (user_id = (select auth.uid()));
create policy lists_insert_own on public.lists for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy lists_update_own on public.lists for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy lists_delete_own on public.lists for delete to authenticated
  using (user_id = (select auth.uid()));

create policy items_select_own on public.items for select to authenticated
  using (user_id = (select auth.uid()));
create policy items_insert_own on public.items for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.lists l
                where l.id = list_id and l.user_id = (select auth.uid()))
  );
create policy items_update_own on public.items for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.lists l
                where l.id = list_id and l.user_id = (select auth.uid()))
  );
create policy items_delete_own on public.items for delete to authenticated
  using (user_id = (select auth.uid()));

-- Open counts, evaluated with the caller's permissions -----------------
create view public.list_summaries with (security_invoker = true) as
select l.id, l.name, l.created_at, l.updated_at,
       count(i.id) filter (where not i.done) as open_count,
       count(i.id)                           as total_count
from public.lists l
left join public.items i on i.list_id = l.id
group by l.id;

-- Defence in depth: the anonymous role gets nothing -------------------
revoke all on public.lists, public.items, public.list_summaries from anon;
grant select, insert, update, delete on public.lists, public.items to authenticated;
grant select on public.list_summaries to authenticated;
```

**Steps**

1. Add the migration file and have the human apply it (H2).
2. Create `src/lib/supabase/client.ts` (browser), `server.ts` (cookie-based server client) and `middleware.ts` (session refresh helper) following the current `@supabase/ssr` docs. On the server, use `supabase.auth.getUser()` to check the session, not `getSession()`.
3. Create `src/lib/supabase/admin.ts` using the service-role key. Mark it server-only (for example with the `server-only` package) so it cannot be imported by client code.

**Acceptance checks**

- [ ] Tables, policies and the view exist in the dashboard, and RLS shows as enabled on both tables
- [ ] In the SQL editor, `select * from public.lists` as an anonymous or unauthenticated role returns nothing
- [ ] `SUPABASE_SERVICE_ROLE_KEY` is not referenced anywhere under `src/components` or any `"use client"` file

## Phase 2: Authentication (about 2 hours)

Needs H3 before testing.

Passwords are hashed by Supabase Auth. **Never** store, log or return a password anywhere in the app's own code or tables.

**Steps**

1. `src/lib/validation.ts`: zod schemas for sign-up and login (valid email, password of at least 8 characters, trimmed), plus list name (1 to 100) and item text (1 to 500). Export the inferred types.
2. `src/lib/actions/auth.ts`: server actions `signUp`, `logIn`, `logOut`. Each validates input, calls Supabase, and **returns** `{ ok: false, fieldErrors?, formError? }` instead of throwing for expected errors. On success, redirect to `/lists`.
   - Map errors to the copy in PRD section 4 (AUTH-5). Wrong credentials always show "Incorrect email or password".
   - **Verify the duplicate sign-up behaviour on the live app.** With email confirmation off, Supabase should return an "already registered" error. If it instead returns a fake success, handle it and still show the duplicate message.
3. Pages: `/login` and `/signup` with labelled inputs, per-field errors, a pending state on the button (`useFormStatus` or `useActionState`), links between them, and `autocomplete` attributes. Redirect signed-in users to `/lists`.
4. `src/middleware.ts`: refresh the session on every request and redirect signed-out visitors from `/lists` and `/lists/*` to `/login`. Also check the user inside `(app)/layout.tsx` and redirect if missing. This is defence in depth.
5. `(app)/layout.tsx`: header with the app name, the user's email and a Log out button.
6. `/` redirects to `/lists` or `/login`.

**Acceptance checks** (local, then on the live URL)

- [ ] Sign up works and lands on `/lists`
- [ ] Log out, then log in works
- [ ] Refreshing the page keeps the user signed in
- [ ] Signed out, `/lists` and `/lists/anything` redirect to `/login`
- [ ] After log out, the Back button shows no list data
- [ ] Empty fields, bad email, short password, wrong password and duplicate account all show the correct message

## Phase 3: Lists (about 1.5 hours)

**Steps**

1. `src/lib/actions/lists.ts`: `createList`, `renameList`, `deleteList`. Validate with zod. The user id comes from the session and RLS, **never from the form**. Call `revalidatePath` after changes.
2. `/lists` (server component): read from `list_summaries`, newest first. Render a `ListCard` per list with the name (linking to `/lists/[id]`), the "N open" count, a rename control and a delete control.
3. `NewListForm`: single input plus button, inline error, clears on success.
4. Rename: inline edit with Enter to save and Escape to cancel.
5. Delete: a `ConfirmDialog` (native `<dialog>` with `showModal()`) that names the list, has Cancel and Delete buttons, traps focus and closes on Escape.
6. Empty state: "Create your first list" with the form focused.

**Acceptance checks**

- [ ] Create, rename and delete (with confirmation) all work and persist after refresh
- [ ] Empty and whitespace-only names are rejected with a clear message
- [ ] A second account sees none of the first account's lists

## Phase 4: Items (about 2 hours)

**Steps**

1. `src/lib/actions/items.ts`: `addItem`, `editItem`, `setItemDone`, `deleteItem`. Validate with zod. On `addItem`, confirm the list exists for the user (RLS also enforces it).
2. `/lists/[id]`: load the list (call `notFound()` when it is missing or not owned) and its items. Sort open items first (oldest first), then done items. Show the list name, "N open" and an "Add item" form at the top.
3. `ItemRow`: a labelled checkbox, the text, an edit control (inline edit, Enter saves, Escape cancels) and a delete control. Done items are struck through, dimmed and in a separate section, with an extra visual cue such as the checked box and a "Done" section heading.
4. Use optimistic updates for the checkbox if it is simple (`useOptimistic`), and always roll back and show an error if the action fails.
5. Empty state: "No items yet. Add your first one above."

**Acceptance checks**

- [ ] Add, edit, tick, untick and delete all work and persist after refresh
- [ ] Done items are visibly different and below open items
- [ ] The open count on the list page and the list header is always correct
- [ ] Pressing Enter in the add form submits it
- [ ] Visiting another user's `/lists/<id>` shows the not-found page

## Phase 5: Polish, responsive and error handling (about 1.5 hours)

**Steps**

1. Test at 360 px, 768 px and desktop widths. No horizontal scrolling. Tap targets of at least 44 px.
2. Add `loading.tsx` skeletons, `error.tsx` boundaries and a friendly `not-found.tsx`.
3. Add a small toast or inline banner for failed actions. Never leave the UI silently out of sync.
4. Accessibility basics: every input has a label, visible focus rings, buttons use `<button>`, dialog traps focus, colour contrast is AA, page titles per route.
5. Security pass: confirm no secret in client bundles, no `dangerouslySetInnerHTML`, all server actions validate input, and set sensible response headers (for example through `next.config`).

**Acceptance checks**

- [ ] The whole flow works with only a keyboard on every P0 screen
- [ ] A phone-sized viewport is comfortable to use
- [ ] A forced failure (for example offline) shows an error instead of breaking

## Phase 6: Tests, README and the core freeze gate (about 2 hours)

**Steps**

1. **Unit tests (Vitest)** for the validation schemas: valid, empty, whitespace-only, too long, bad email, short password.
2. **`scripts/test-rls.ts`**: creates two users against a **development** Supabase project, then proves the isolation rules from DATA-3. The user B client must: read none of A's lists or items, fail to insert an item into A's list, fail to update an item to point at A's list, and fail to update or delete A's rows. Exit non-zero on any leak. Never run it against production with real data.
3. **E2E (Playwright)** for the happy path: sign up, create a list, add items, tick one, refresh, log out, and confirm redirect when signed out.
4. **README** following the outline in PRD section 10. Include a "Run locally" section that has been tested from a clean clone. Do **not** include the test-account password.
5. Add scripts to `package.json`: `lint`, `typecheck`, `test`, `test:rls`, `test:e2e`, `build`.

### Core freeze gate

Stop here. Deploy. Then verify **every P0 item on the live URL** using the checklist below, with two separate accounts.

| Check | Live result |
|---|---|
| AUTH-1 to AUTH-5 | |
| LIST-1 to LIST-4 | |
| ITEM-1 to ITEM-6 | |
| DATA-1 (clear browser storage, data remains) | |
| DATA-2 (log in from another browser or phone) | |
| DATA-3 (second account cannot see or change the first's data, including by URL) | |
| Responsive at 360 px | |
| HTTPS only, no secrets in repo or history | |
| README steps work from a clean clone | |

When every row passes, tag the commit: `git tag core-freeze && git push --tags`. If a stretch feature later breaks the app, **return to this tag**.

## Phase 7: Stretch quick wins (about 3 hours, Mon)

Do these in order. Commit and deploy after each one. Skip any that is not done by Monday evening.

**7a. Filter and clear completed**
- Add the All / Open / Done control using the `?filter=` query. Add "Clear completed" with a confirmation, disabled when there are no done items.

**7b. Dark mode**
- Use Tailwind's dark variant. Default to the system setting, add a toggle remembered in `localStorage`, and set the theme before first paint to avoid a flash. Check contrast in both themes.

**7c. Due dates**
- Add a `datetime-local` input to the add and edit item forms. Convert from local time to UTC before saving and back for display.
- Show the due time on each item. Mark overdue items (open and past due) with a red accent **and** the text "Overdue".
- Add a **Due soon** panel at the top of `/lists` showing open items due in the next 24 hours, plus overdue ones, each linking to its list.

**Acceptance checks**

- [ ] Filtering and clearing completed behave correctly, and the counts still match
- [ ] Both themes are readable and the choice persists
- [ ] An item due in the past shows as overdue, and marking it done removes the highlight
- [ ] Core freeze checklist still passes on the live URL

## Phase 8: Reminders (about 3 hours, Mon, only if 7c is done)

Teammate suggestion: remind users a few hours before an item is due. Needs H6.

**Steps**

1. `src/lib/email.ts`: a `sendEmail({ to, subject, html, text })` wrapper around the chosen provider, so it can be swapped. Throw on failure.
2. `src/lib/reminders.ts`: a function `findDueReminders(now)` using the **admin client** to select items where `done = false`, `due_at is not null`, `reminder_sent_at is null`, and `due_at` is between `now - 24h` and `now + REMINDER_LEAD_HOURS`. Join the list name. Group by `user_id`. Look up each user's email with the admin API.
3. `src/app/api/cron/reminders/route.ts`: accepts `POST` (or `GET`) only with `Authorization: Bearer <CRON_SECRET>`, compared in constant time. Otherwise return 401. For each user, send **one** email listing their items (item text, list name, due time in Africa/Lagos time), then set `reminder_sent_at = now()` for exactly those item ids. If a send fails, leave them null and continue with the next user. Return a JSON summary (counts only, no personal data).
4. `.github/workflows/reminders.yml`: a `schedule` of every 15 minutes (`*/15 * * * *`) plus `workflow_dispatch`, running a `curl` with the secret and `APP_URL` from GitHub Actions secrets. Fail the job on a non-2xx response.
5. Unit-test the selection and grouping logic with a fake clock.
6. README: document the feature, the schedule, the lead time variable, and honest limits (see below).

**Honest limits to write in the README**

- Scheduled GitHub Actions runs can start late, so reminders are approximate (minutes, not seconds).
- Some email providers only deliver to the account owner until a sending domain is verified. State which provider is used and who can receive reminders.
- Reminders cover items with a due date only.

**Acceptance checks**

- [ ] Calling the endpoint without the secret returns 401
- [ ] Create an item due in about 2 hours. After a run, its owner receives exactly one email
- [ ] A second run sends nothing for the same item
- [ ] A done item gets no reminder
- [ ] Changing the due date allows a new reminder
- [ ] If the provider cannot deliver to other users, the Due soon panel still works and the README says so
- [ ] The core freeze checklist still passes on the live URL

## Phase 9: CI, keep-alive, final QA and submission (Tue morning)

**Steps**

1. `.github/workflows/ci.yml`: on every push and pull request, run install, lint, typecheck, unit tests and build. (E2E and the RLS script need a database, so leave them as local scripts and say so in the README.)
2. `.github/workflows/keepalive.yml`: a daily scheduled `curl` to `/api/health`, with the health route doing a trivial database query. This keeps the free database from pausing during judging. Skip this workflow if the reminders job already runs every 15 minutes, because that already touches the database. Check the current pause policy in the Supabase docs.
3. Final QA from a **different device and network**: run the full core freeze checklist again on the live URL with a brand-new account.
4. Secret scan: search the repository and git history for keys, tokens and passwords.
5. Confirm the README steps work from a clean clone and list only features that work on the live URL.
6. Test account (H5): sign up through the real page, create a list with at least 3 open and 2 done items, log in once from another browser to confirm it works.
7. Optional demo video of at most 3 minutes: sign up, create a list, add items, tick one, log out, log in again.
8. Submission (H7): paste the live URL and the repository link, tick the test-account checkbox, submit, and confirm the page shows the submission as received.

**Final acceptance checks**

- [ ] Live URL opens over HTTPS for someone who is not signed in anywhere
- [ ] Repository link opens for the judges (public, or shared)
- [ ] README complete, with no password in it
- [ ] Test account works and has a mix of done and open items, and was shared privately
- [ ] CI is green
- [ ] Submitted before 12:00 Lagos on 22 Dec (hard limit 22:05 Lagos)

## Troubleshooting notes for the agent

| Symptom | Likely cause |
|---|---|
| Users see each other's data | A table without RLS, a policy using the wrong column, or the view missing `security_invoker`. Run `test-rls.ts` |
| Signed in locally but signed out in production | Wrong `NEXT_PUBLIC_SUPABASE_*` values on Vercel, or middleware not refreshing cookies. Check the current `@supabase/ssr` docs |
| Sign-up works but no session | Email confirmation is still on (H3) |
| Duplicate sign-up shows success | Confirmation is on, or the error is being swallowed. Verify the response shape |
| Insert fails with a null `user_id` | The insert is running without a session, so `auth.uid()` is null. Check that the server client carries the user's cookies |
| Item cannot be added to an existing list | The `items_insert_own` policy cannot see the list, so check the list id and owner |
| Reminder times look wrong by an hour | Mixing UTC and local time. Store UTC and format with `Africa/Lagos` |
| Scheduled workflow never runs | GitHub only runs schedules from the default branch, and may disable them after long repository inactivity |
