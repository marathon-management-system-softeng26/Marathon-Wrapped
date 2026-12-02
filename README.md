# Marathon Wrapped

| | |
|---|---|
| **Audience** | Course lecturer, teammates, event organizer, future maintainers |
| **Owner** | Bella (Project Manager) |
| **Version** | 1.0, 2 December 2026 |
| **Live app** | https://soekarnorun.bunsai.tech/ |
| **Status** | Course prototype. Report due 8 Dec 2026, live demo 10 Dec 2026 |

## About

Marathon Wrapped is a web app that gives each Soekarno Run 2027 runner a private, shareable "Wrapped" recap of their race, in the style of a year-in-review.

**The problem.** After a race, runners get a bare result row. They want something personal they can keep and share, and organizers want to give runners that without building it themselves.

**What the system does.** A runner signs up, confirms their email, and links their registration with their BIB number or a one-time claim code from the organizer. The app then shows their official result from ScoreNow, their personal photos (up to 3), and a 1080×1350 PNG card they can download. Event organizers manage results, BIBs and claim codes in an organizer dashboard.

**Who uses it.**

| Actor | What they do |
|---|---|
| Runner | Signs up, links a registration, views and downloads their Wrapped |
| Event Organizer | Manages event results, BIB assignments and claim codes |
| System Admin | Grants organizer access and operates the deployment |

**In scope:** official ScoreNow results as the data source, Google and email sign-in, BIB and claim-code linking, private photo upload, Wrapped card export, organizer dashboard.
**Out of scope:** Strava activity import. The 30 November 2026 decision removed Strava from the product; its code and tables remain in the repository only until they are cleaned up.

**Glossary.** *BIB*: the number a runner wears. *Claim code*: one-time code that links a runner to their registration. *ScoreNow*: the official timing provider. *Wrapped*: the personal race recap card.

## Requirements and testing

The system shall meet requirements FR-01 to FR-09 (functional), NFR-P01 to NFR-P08 (performance and privacy), NFR-O01/O02 (operations) and NFR-E01/E02 (ease of use). Each has a stable ID and is traced to a test case.

- [Product contract](PRODUCT.md) and [SRS](docs/SRS.md) hold the requirement text.
- [Acceptance matrix](docs/qa/acceptance-matrix.md) maps requirements to tests and results.
- [Documentation guidelines](docs/DOCUMENTATION_GUIDELINES.md) set the conventions used in these documents.

Known limitations are tracked in the defect log. Nothing in this repository should contain real runner details, passwords or keys.

## Change summary

- 1.0 (2 Dec 2026): rewrote the overview to match the current product. Removed Strava as the data source and added audience, owner, scope and glossary.

This is a Sampoerna University × University of Arizona Software Engineering course prototype.

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | Next.js + Tailwind CSS |
| Backend | Next.js API routes |
| Database | Supabase (Postgres) |
| Photo storage | Supabase Storage |
| Results source | ScoreNow (official results) |
| Hosting | Vercel|

## Structure

```
marathon-wrapped/
├── ROADMAP.md   → sprint plan and user roles
├── /app         → UI for Wrapped cards and gallery
├── /lib         → activity projection and application logic
├── /db          → database schema and seed scripts              
├── /public      → sample photos and public assets          
├── /docs        → SRS and documentation reports       
└── /tests       → test plan and QA notes               
```

## Getting started

```bash
npm install
npm run dev
```

Before starting, configure the ignored `.env.local` with `SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and the server-only `SUPABASE_SERVICE_ROLE_KEY`. Demo seeding also uses `SUPABASE_DEMO_PROJECT_REF`. Never commit environment files or share secret values.

The ignored `.env.demo.local` holds synthetic demo account credentials and live-test settings for scripts. Next.js does not load it automatically.

### Database and email setup

Apply migrations in filename order to a local or dedicated non-production Supabase database. The approved plan records that the dedicated project `anbnuegocddoowagqmxw` stops at `20261020020029_organizer_optional_aggregate`. Verify the target and its migration history before applying these six outstanding migrations.

1. `20261026175630_strava_integration.sql`
2. `20261028192351_strava_lifecycle.sql`
3. `20261101000100_strava_race_matching.sql`
4. `20261101000200_strava_worker_matching.sql`
5. `20261102074802_strava_atomic_confirmation.sql`
6. `20261102192931_strava_runner_scope_privacy.sql`

Then apply the plan's two new migrations in order, `strava_first_runner_claims` and `strava_runner_attachments_and_snapshots`. The Supabase CLI assigns their version prefixes when those migrations are created. Check for duplicate direct owners before adding the one-owner constraint, then verify migration history, functions, constraints, grants, RLS, and database advisors.

Enable email confirmation in Supabase Auth. Set the Site URL to the application URL, allowlist the intended confirmation redirect URLs for the environments in use, and configure SMTP for confirmation delivery. Verify that a new user can receive the email, confirm, and sign in.

### SMTP

One relay carries both kinds of mail: Supabase Auth sends confirmation mail with it, and `lib/mail` sends application mail with it. Brevo is the approved relay for the non-production project, and its free tier allows 300 messages a day — enough for confirmations and claim-code mail at demo scale. Nothing in `lib/mail` is provider-specific, so swapping relays means changing these values only.

Create a Brevo account, verify the sender address under **Senders, Domains & Dedicated IPs**, then read the credentials from **SMTP & API → SMTP**. The SMTP login is a generated `…@smtp-brevo.com` address, not the account email, and the key is the long `xsmtpsib-…` value. Set these server-only variables in the ignored `.env.local`.

| Variable | Value |
|---|---|
| `SMTP_HOST` | `smtp-relay.brevo.com` |
| `SMTP_PORT` | `587` for STARTTLS, or `465` for implicit TLS. Port `465` is the only port treated as implicitly secure; every other port requires STARTTLS and the send fails rather than falling back to plaintext. |
| `SMTP_USER` | Brevo SMTP login, `<id>@smtp-brevo.com` |
| `SMTP_PASSWORD` | Brevo SMTP key (`xsmtpsib-…`). Not the account password and not the API v3 key. |
| `MAIL_FROM_ADDRESS` | Verified sender address. One mailbox, no display name and no list. |
| `MAIL_FROM_NAME` | Optional display name, for example `Marathon Wrapped` |
| `MAIL_REPLY_TO` | Optional reply address for runner questions, for example the organizer inbox |
| `APP_URL` | Public application origin with no path, query, or fragment, for example `https://marathon-wrapped.vercel.app`. HTTPS is required outside development, where `http://localhost:3000` is allowed. Claim links are built from it. |

Paste the same host, port, login, and key into **Supabase → Authentication → Emails → SMTP Settings**, with the sender address and name matching `MAIL_FROM_ADDRESS` and `MAIL_FROM_NAME`. Supabase rate-limits its own built-in mail to a handful of messages per hour, so confirmation delivery is unreliable until custom SMTP is set.

`sendMail` rejects a message before opening a socket when the contract is incomplete, when the recipient is not a single mailbox, or when the recipient or subject carries CR/LF — the recipient comes from `runners.email`, so a crafted registration must not be able to add headers. SMTP failures are re-thrown as `MailError` with a stable code (`not_configured`, `not_authenticated`, `rate_limited`, `delivery_failed`, `connection_failed`) and never carry the relay's own reply text, which echoes the recipient and sometimes the credential.

Prefer a sender on the deployment's own domain. Brevo will verify a single consumer address, and it does send, but mail relayed through Brevo from a `gmail.com` sender does not align with that domain's DMARC record and is filtered more often. Verifying the deployment domain in Brevo and sending from an address on it avoids that.

Verify the relay before relying on it: confirm a new account's signup mail arrives and signs in, and check the Brevo transactional log for the accepted message.

### Claim code delivery

Creating a claim code mails it to the runner's `runners.email` and still returns it to the organizer, so a relay fault never costs them the code. The response carries `mailed`, and the organizer panel reports either `Sent to the registered address` or `Could not send it`. A failed send leaves the claim row intact — the organizer can pass the code on by hand or revoke and reissue. Registration addresses never appear in an organizer payload.

The mail carries a `?claim=<token>` link to the application root and the raw token beneath it. On arrival the token is moved out of the URL into session storage, so the address bar, the history entry, and any later referrer keep no copy; session storage also carries it across the sign-in redirect. The code lands in the claim field pre-filled, but **claiming stays an explicit press**: consuming a token binds the registration to whichever account is signed in, and nothing can undo that, so a mail scanner prefetching the link or a runner on a shared machine must not silently claim it.

### Organizer sign-in

1. Create an account in the app and confirm its email.
2. On a trusted machine, set `SUPABASE_DEMO_PROJECT_REF` in ignored `.env.local` to match the dedicated `SUPABASE_URL` (`https://<project-ref>.supabase.co`). Use that project's server-only `SUPABASE_SECRET_KEY` or `SUPABASE_SERVICE_ROLE_KEY`. Run the grant with the confirmed email and the numeric `events.id`.

   ```sh
   npm run --silent grant:organizer -- --email <email> --event-id <id>
   ```

   Keep `--silent` so npm doesn't echo the command arguments.

3. Sign in with the confirmed account. Check that `GET /api/session` includes the granted event in `events`, then open **Manage event results** on the home page. It opens `/organizer`, whose API checks the account's event access on the server before returning organizer data or accepting changes.

### Private runner photos

Each claimed registration has three private photo slots. The runner can include any ready photos in their Wrapped gallery. Selected personal photos appear before organizer photos. The downloadable card contains race statistics and no photographs.

#### Rollout

1. Verify the intended project's migration history and apply the outstanding prerequisites in order, then `20261124133324_private_runner_photo_uploads.sql`. This migration provisions the private bucket, metadata, lifecycle functions and cleanup queue. Reconcile the two historical runner-profile migrations with the project's actual history before a clean replay.
2. Inspect `runner-photos` in Storage. It must be private, have versioning exactly `DISABLED`, be limited to 5,242,880 bytes, and allow only JPEG, PNG and WebP. Confirm the restrictive `storage.objects` policy blocks ordinary anonymous/authenticated reads and writes even if another broad policy exists. Review database security and performance advisors before continuing.
3. Set the server-only `RUNNER_PHOTO_PROCESS_SECRET` in the deployment and the scheduler's secret store. Use a dedicated random bearer credential and keep it out of URLs, logs and client bundles.
4. Deploy the app to a restricted environment with the migrated database and Storage. Keep user access restricted during acceptance.
5. Configure the **mandatory periodic POST** to `/api/internal/runner-photos/process` on the same app host. Send `Authorization: Bearer <RUNNER_PHOTO_PROCESS_SECRET>`. Each call sweeps abandoned uploads and processes a bounded batch. Ready jobs retire after removal; capability-backed staging/provisional tombstones are retained and rechecked daily so an arbitrarily late writer is eventually removed without assuming an undocumented upload timeout.
6. Run the disposable HTTP/Storage journey against an isolated project and its matching app. Record mobile, privacy, worker and export evidence. Enable the release for users after acceptance passes. [Acceptance procedure](docs/qa/private-runner-photos.md)

#### Rollback

Disable the dashboard and Wrapped manager links and block new upload reservations first. Keep the private bucket, deletion endpoint, cleanup worker, secret and schedule available. Allow outstanding capabilities and leases to expire. For a full removal, retire photo metadata through the deletion lifecycle so each remaining object has a cleanup job. Continue worker runs through the final expiry and grace period and verify Storage contains no staging or ready objects. Capability-backed tombstones intentionally remain as recurring privacy guards; retire them only together with the permanently disabled upload capability and bucket. Keep the bucket private throughout rollback.

### Strava configuration

Set these server-only environment variables.

| Variable | Value |
|---|---|
| `STRAVA_CLIENT_ID`, `STRAVA_CLIENT_SECRET` | Strava application credentials |
| `STRAVA_CALLBACK_URL` | Exact public HTTPS URL ending in `/api/strava/callback` (HTTP localhost allowed in development) |
| `STRAVA_ENCRYPTION_KEY` | 32 random bytes encoded as 64 hexadecimal characters. Keep it stable and outside the database. Migrate existing encrypted tokens before rotating it. |
| `STRAVA_WEBHOOK_VERIFY_TOKEN` | Random secret used when registering the webhook |
| `STRAVA_SUBSCRIPTION_ID` | Subscription ID returned by Strava |
| `STRAVA_PROCESS_SECRET` | Random bearer secret for the job-processing endpoint |

Each athlete authorizes their own account through OAuth with `activity:read_all` so the runner can select an activity visible only to them. The server stores encrypted access and refresh tokens. The dashboard token `STRAVA_ACCESS_TOKEN` has no role in this flow.

- Register the public `/api/strava/webhook` endpoint with Strava, verify its subscription challenge, and store the returned subscription ID. Webhooks queue refreshes for attached registrations.
- Schedule periodic POST requests to `/api/internal/strava/process` with `Authorization: Bearer <STRAVA_PROCESS_SECRET>` on hosting that permits the 60-second handler. The worker handles bounded race imports, snapshot builds, and durable revocation retries. Jobs stop after eight failed attempts. Inspect failed jobs through trusted backend tooling.
- Configure each participating category's race window, allowed `Run` type, distance tolerance, and optional start-location constraint. A sole fully qualifying activity with a passing location check may auto-select. Otherwise the runner confirms a candidate or retries when an eligible activity becomes available.
- Begin real-provider acceptance with a private test athlete and activity on the dedicated project. Record the approved athlete capacity and API rate limits. Keep access private until acceptance passes and capacity covers the broader demo. Complete Strava app-access review before expanding beyond the approved athlete count.

The dashboard and showcase read stored state while the worker handles provider requests. **Use Strava for this race** attaches a claimed registration to the account's existing athlete connection. Detach removes only that registration's Strava data. Account disconnect removes all live snapshots and queues remote revocation if cleanup needs a retry.

Open [the local app](http://localhost:3000) after starting the development server. For verification, run `npm test`, `npm run test:native`, `npm run lint`, `npx tsc --noEmit`, and `npm run build`. Use the [acceptance matrix](docs/qa/acceptance-matrix.md) and the [November 11 plan](docs/superpowers/plans/2026-11-11-strava-first-runner-claims.md) for dedicated-database, browser, and real-provider checks.

## Team

| Member | Role |
|---|---|
| Bella | PM — requirements, scope, planning & demos |
| Rakha | Database — schema, seed, hero runners |
| Embun | Logic — Wrapped computation and merging |
| Indra | UI/UX — the Wrapped card experience |
| Harry | Content and docs — sample data, reports |
| Shaun | QA — per-sprint testing and edge cases |

## Workflow

Work on feature branches, merge to `main` via pull request, one quick review before merging. Sprints and issues live on the org Project board — see `ROADMAP.md`.

## Timeline

3 sprints (4, 4 and 3 weeks) plus Project Closing (Dec 5 – Dec 10), **Sep 22 – Dec 10, 2026**. Full breakdown in `ROADMAP.md`.
