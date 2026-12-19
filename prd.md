# PRD: To-Do List Web App (ATF Team Warmup)

| | |
|---|---|
| Team | Phantom Builders |
| Source | ATF "Warm Up Exercise Brief: To-Do List Web App" (9 Dec 2026) |
| Hard deadline | 22 Dec 2026, 21:05 UTC (22:05 in Lagos) |
| Internal target | Submit by 22 Dec, 12:00 Lagos. Hard stop for any change: 18:00 Lagos |
| Status | v1, ready to build |

## 1. Goal

Ship a small, secure to-do app with user accounts, live on a public HTTPS URL that works for real users.

How ATF judges it (from the brief):

- The product is deliberately simple. Judges score **how well it is built, secured and shipped**, not how many features it has.
- A feature that exists in code but does not work on the live URL **counts as missing**.
- AI reviews the source code for quality and feedback. ATF verifies the live features and required deliverables before the exercise is marked passed.
- A submission **without a live URL is not judged**.

Success means:

1. Every P0 requirement in section 4 works on the live URL.
2. All four deliverables (live URL, repo, README, test account) are submitted before the deadline.
3. The code is clean, documented, tested where it matters, and contains no secrets.

## 2. Users

| User | Need |
|---|---|
| Everyday user | Keep simple personal lists and tick items off, from a phone or a laptop |
| Judge | Open the URL, sign in with the test account, then sign up fresh and use it with no instructions |
| The team itself | Track its own tasks with deadlines and get reminded before they are due (teammate suggestion, section 7.3) |

## 3. Scope

**P0 (required, must all work on the live URL):** sign up, log in and out, persistent session, route protection, lists (create, rename, delete with confirmation, list own only), items (add, edit, done/not done, delete, open count), server-side storage, strict per-user isolation, responsive layout, deployment, README, test account.

**Stretch, in this order, only after every P0 item is verified live:**

| Priority | Feature | Source |
|---|---|---|
| P1 | Filter a list by All / Open / Done, and a "Clear completed" button | Brief stretch goal |
| P1 | Dark mode | Brief stretch goal |
| P1 | Due dates on items, overdue items highlighted, "Due soon" panel | Brief stretch goal, and needed for reminders |
| P2 | Reminders a few hours before an item is due | Teammate suggestion |
| P3 | CI that runs on every push | Brief stretch goal |
| P4 | Accessibility polish: full keyboard use, screen-reader labels | Brief stretch goal |

**Deliberately not building:** drag-and-drop reordering, list sharing, Google or GitHub sign-in, password reset by email, teams, offline mode, native apps. Each risks the core app and none is needed to pass.

Basic accessibility (labelled inputs, visible focus, semantic HTML) is part of P0 quality, not a stretch item.

## 4. Functional requirements (P0)

IDs map to the numbered requirements in the brief. "Done" means the acceptance criterion passes **on the deployed URL**.

### Authentication

| ID | Requirement | Acceptance criteria |
|---|---|---|
| AUTH-1 | A new user can sign up with email and password | A valid email and a password of at least 8 characters creates the account, signs the user in and lands on the lists page |
| AUTH-2 | A registered user can log in and log out | Correct credentials sign in. A visible "Log out" ends the session and returns to the login page |
| AUTH-3 | The session persists across page refreshes | After refresh, or closing and reopening the tab, the user is still signed in. After logout, pressing Back shows no list data |
| AUTH-4 | Signed-out visitors cannot see or reach list data | Visiting `/lists` or `/lists/<id>` while signed out redirects to `/login`. Direct database or API requests without a session return no rows |
| AUTH-5 | Clear errors | See the error copy table below |

Error copy (exact wording can change, behaviour cannot):

| Situation | Message |
|---|---|
| Empty email or password | Field-level: "Enter your email" / "Enter your password" |
| Invalid email format | "Enter a valid email address" |
| Password too short on sign-up | "Use at least 8 characters" |
| Wrong credentials | "Incorrect email or password" (never say which one was wrong) |
| Duplicate account on sign-up | "An account with this email already exists. Log in instead." with a link to `/login` |
| Network or server failure | "Something went wrong. Please try again." |

### Lists

| ID | Requirement | Acceptance criteria |
|---|---|---|
| LIST-1 | Create a list with a name | A non-empty name (max 100 characters) creates the list and it appears immediately. An empty or whitespace-only name shows an error |
| LIST-2 | Rename a list | The name can be edited inline. The same validation applies |
| LIST-3 | Delete a list with confirmation | Delete opens a confirmation dialog naming the list. Cancel changes nothing. Confirm deletes the list and all its items |
| LIST-4 | See all of your own lists, and only your own | The lists page shows only the signed-in user's lists, newest first |

### Items

| ID | Requirement | Acceptance criteria |
|---|---|---|
| ITEM-1 | Add an item to a list | A non-empty text (max 500 characters) is added to the list. Pressing Enter in the input submits it |
| ITEM-2 | Edit an item's text | Text can be edited inline and saved. Empty text is rejected |
| ITEM-3 | Mark done and not done | A checkbox toggles the state in both directions, and the state survives refresh |
| ITEM-4 | Done items look different | Done items are struck through, dimmed and sorted below open items. The difference is not conveyed by colour alone |
| ITEM-5 | Delete an item | A delete control removes the item. (A confirmation step is not required for items.) |
| ITEM-6 | Each list shows its open count | The lists page and the list header show "N open" and update after any change |

### Data

| ID | Requirement | Acceptance criteria |
|---|---|---|
| DATA-1 | Stored on the server | All lists and items live in the database. Clearing browser storage loses nothing |
| DATA-2 | Same data on any device | Logging in from another browser or device shows the same lists and items |
| DATA-3 | No cross-user access | With accounts A and B: B opening A's list URL gets a not-found page and no data. B's direct API requests for A's rows return nothing. B cannot insert an item into A's list or move an item into it. These are enforced by the database, not only by the UI |

## 5. Non-functional requirements

| ID | Requirement |
|---|---|
| NFR-1 Security | Passwords are never stored in plain text (the managed auth service hashes them). Secrets and API keys are never committed. All traffic is HTTPS. Server-only keys are never exposed to the browser. All input is validated on the server |
| NFR-2 Authorisation | Row Level Security is enabled on every table with policies tied to the signed-in user. Pages and actions also check the session. UI hiding is never the only protection |
| NFR-3 Responsive | Fully usable at 360 px width and on desktop. No horizontal scrolling. Touch targets of at least 44 px |
| NFR-4 Usability | A first-time user can sign up, create a list and tick off an item without instructions, in under a minute. Empty, loading and error states are designed, not blank |
| NFR-5 Reproducible | Another developer can run the app locally by following the README, using `.env.example` |
| NFR-6 Availability | The app stays up through judging. The free database tier must not pause (section 9) |
| NFR-7 Code quality | TypeScript, strict mode, ESLint clean, small focused components, no dead code, meaningful names, a consistent error-handling pattern |
| NFR-8 Basic accessibility | Every input has a label. Focus is visible. The delete dialog traps focus and closes on Escape. Colour contrast meets WCAG AA |

## 6. Screens and flows

| Route | Purpose |
|---|---|
| `/` | Redirects to `/lists` if signed in, otherwise `/login` |
| `/login` | Email and password form, link to sign-up. Signed-in users are redirected to `/lists` |
| `/signup` | Email and password form, link to log in |
| `/lists` | All of the user's lists with open counts, a "New list" form, rename and delete controls, a Log out button |
| `/lists/[id]` | One list: editable name, open count, add-item form, open items, then done items |

Required states for every screen: loading (skeleton or spinner), empty (with a clear next step, for example "Create your first list"), error (inline message and a retry), and a not-found page for list URLs the user does not own.

First-time flow to design for: sign up, see the empty state, create a list, open it, add an item, tick it. Nothing in that flow needs explaining.

Design direction: clean and calm, system font stack, generous spacing, one accent colour, large tap targets, no clutter.

## 7. Stretch specifications

### 7.1 Filter and clear completed (P1)

A segmented control on the list page with All, Open and Done. Default is All. The selection can live in the URL query (`?filter=open`). "Clear completed" deletes the list's done items after a confirmation and is disabled when there are none.

### 7.2 Dark mode and due dates (P1)

**Dark mode:** follows the system setting by default, with a manual toggle remembered in `localStorage`. Both themes meet contrast requirements, and there is no flash of the wrong theme on load.

**Due dates:**

- Each item has an optional due date and time, chosen with a `datetime-local` input, stored in UTC and shown in the browser's local time (Lagos is UTC+1).
- An item is **overdue** when it is open and its due time has passed. Overdue items are highlighted with a red accent and the label "Overdue" (not colour alone).
- The lists page shows a **Due soon** panel with the user's open items due within the next 24 hours, plus any overdue ones.
- Clearing or changing a due date resets that item's reminder (7.3).

### 7.3 Reminders (P2, teammate suggestion)

> "Aside from keeping track of what we need to do, it can send reminders a few hours to the deadline of what we have on the to-do list."

**Interpretation:** each to-do item can have a deadline (its due date). A few hours before an open item is due, the app emails the user. This is an assumption. If the teammate meant something different, confirm before building.

**Behaviour:**

- Lead time is 3 hours by default and is configurable with the environment variable `REMINDER_LEAD_HOURS`.
- A scheduled job runs every 15 minutes. It finds items where `done = false`, `due_at` is set, `reminder_sent_at` is null, and `due_at` is within the next lead time, or overdue by less than 24 hours.
- Items are grouped **per user**, and each user gets **one email** listing the items, their lists and their due times.
- After a successful send, `reminder_sent_at` is set so the same item is never reminded twice. If sending fails, it stays null and the next run retries.
- Done items never trigger reminders. Changing or clearing `due_at` resets `reminder_sent_at`.
- The job endpoint is protected by a secret and is not callable by the public.

**Acceptance criteria:**

- An open item due in 2 hours produces exactly one email to its owner within about 15 minutes.
- Marking the item done before the run produces no email.
- Re-running the job does not send a second email for the same item.
- Calling the job endpoint without the secret returns 401.

**Delivery risks and fallback:** email providers may restrict sending to unverified recipients (see section 9). The in-app **Due soon** panel from 7.2 is the guaranteed fallback, so build it first. Email is the bonus layer on top.

## 8. Data model and access rules

Authentication users are managed by the auth service. Two application tables:

**`lists`**

| Column | Type | Notes |
|---|---|---|
| id | uuid, primary key | generated |
| user_id | uuid, not null | owner, defaults to the signed-in user, deleted with the user |
| name | text, not null | 1 to 100 characters after trimming |
| created_at, updated_at | timestamptz | maintained automatically |

**`items`**

| Column | Type | Notes |
|---|---|---|
| id | uuid, primary key | generated |
| list_id | uuid, not null | references `lists`, deleted with the list |
| user_id | uuid, not null | owner, defaults to the signed-in user |
| text | text, not null | 1 to 500 characters after trimming |
| done | boolean, not null | default false |
| completed_at | timestamptz | set when marked done, cleared when reopened |
| due_at | timestamptz | optional (P1) |
| reminder_sent_at | timestamptz | optional (P2) |
| created_at, updated_at | timestamptz | maintained automatically |

**Access rules (enforced by Row Level Security):**

- A user can select, insert, update and delete only rows where `user_id` is their own id.
- An item can only be inserted or updated if its `list_id` points to a list the same user owns.
- The anonymous role has no access to either table.
- Open counts come from a view that runs with the caller's permissions, so it can never leak other users' counts.

The full SQL is in `implementation_plan.md`, phase 1.

## 9. Technical decisions

| Area | Decision | Why |
|---|---|---|
| Framework | Next.js (App Router) with TypeScript | One codebase for UI and server logic, first-class Vercel deploys, easy for an AI agent to build and for AI review to read |
| Auth and database | Supabase (Postgres plus Auth) | The brief allows managed auth. Passwords are hashed by a mature service, sessions work with cookies, and Row Level Security makes DATA-3 a database guarantee rather than app code |
| Styling | Tailwind CSS | Fast, consistent and responsive by default |
| Validation | Zod on the server | One schema per input, shared with the form |
| Hosting | Vercel for the app, Supabase for the database | Free tiers, automatic HTTPS, simple environment variables |
| Email (P2) | Resend, behind a small `sendEmail()` wrapper | Easy API. The wrapper lets the provider be swapped (for example Gmail SMTP) if Resend restricts recipients |
| Scheduler (P2) | GitHub Actions cron calling the protected endpoint | Free, lives in the repo, and also works as a database keep-alive |
| Tests | Vitest for unit tests, Playwright for end-to-end | Covers validation and the main flows |

Alternatives considered: Next.js with Auth.js and Prisma on Neon (more setup, and isolation must be hand-written in every query), and Firebase (the document model suits this less well). The chosen stack is the shortest path to a secure result.

**Known platform risks to handle:**

- **Free Supabase projects can pause after a period of inactivity.** The app must stay up through judging, so add a keep-alive (section 10) and check the current pause policy.
- **Email confirmation on sign-up** slows first-time users and can fail on the default email limits, and the brief requires a user to sign up and start immediately. Turn it **off** for this exercise.
- **Duplicate sign-ups:** with email confirmation off, the auth service returns a "user already registered" error. Verify this on the live app, because AUTH-5 depends on it.
- **Resend** may only deliver to the account owner's address until a domain is verified.

## 10. Deliverables

All four must be submitted before the deadline:

- [ ] **Live URL** of the deployed app (public, HTTPS)
- [ ] **Repository link** (GitHub), shared with the judges if private
- [ ] **README** covering what was built, the stack and hosting, how to run locally, and known issues
- [ ] **Test account** (email and password) with at least one list and a mix of done and open items. The submission form asks for it to be **shared privately with ATF**, so the password does **not** go in the repo or the README
- [ ] Optional: demo video of at most 3 minutes

**README outline:** overview and live URL, features (P0 and any stretch actually working), stack and hosting, architecture in a few lines (auth, RLS, server actions), run locally step by step (clone, install, create a Supabase project, run the migration, copy `.env.example`, start), environment variables table, running tests, security notes, known issues, and what was left out and why.

## 11. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Stretch work breaks the core | Fails the exercise | Core freeze gate: no stretch work until the live P0 checklist passes, and tag the last known-good commit |
| Cross-user data leak | Fails DATA-3 | RLS from day one, a two-user test script, and a manual check on the live URL |
| Secrets committed | Fails the security requirement | `.gitignore` for `.env*`, `.env.example` only, a scan before the first public push |
| Database pauses during judging | App appears down | Keep-alive job and a check before submitting |
| Works locally, fails in production | Counts as missing | Deploy a skeleton in the first hours, then deploy after every phase |
| Email reminders cannot reach other users | Reminder looks broken | Due soon panel as the guaranteed layer. Say plainly in the README what email can and cannot do |
| Deadline pressure | Late or incomplete | Schedule in `implementation_plan.md`, target submission at noon on deadline day. An extension can be requested for an active stage during its final 48 hours, but treat it as a last resort |

## 12. Definition of done

- [ ] Every P0 requirement passes on the live URL, checked by hand with two separate accounts, on a phone-sized screen and on desktop
- [ ] The two-user isolation test passes against the live database
- [ ] No secrets in the repository or its git history
- [ ] README complete and tested by following it from a clean clone
- [ ] Test account exists on the live app with open and done items, and has been shared privately
- [ ] Lint, type check, unit tests and build all pass
- [ ] Deliverables submitted and the submission page shows them saved
- [ ] Stretch features are listed in the README only if they work on the live URL

## 13. Assumptions to confirm

1. Reminders mean emails before an item's due date (section 7.3).
2. Email and password sign-in is enough. No username option and no social sign-in.
3. Email confirmation stays off for this exercise.
4. The reminder lead time of 3 hours is acceptable.
