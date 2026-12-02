# Marathon Wrapped

| | |
|---|---|
| **Audience** | Client Representative, Course lecturer, teammates, event organizer, future maintainers |
| **Owner** | Marathon Wrapped Team |
| **Live app** | https://soekarnorun.bunsai.tech/ |
| **Status** | Course prototype. |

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

The system shall meet requirements FR-01 to FR-09 (functional), NFR-P01 to NFR-P09 (product: performance, reliability, data integrity, usability, compatibility, security and privacy), NFR-O01/O02 (organizational: code review and delivery) and NFR-E01/E02 (external: ScoreNow results source and photo permissions). Each has a stable ID and is traced to a test case.

- [Product contract](PRODUCT.md) and [SRS](docs/SRS.md) hold the requirement text.
- [Test documentation](docs/qa/test-documentation.md) summarises the test approach and results per requirement.
- [Defect log](docs/qa/defect-log.md) lists open and closed defects.
- [Acceptance matrix](docs/qa/acceptance-matrix.md) is a dated log of earlier verification runs.
- [Documentation guidelines](docs/DOCUMENTATION_GUIDELINES.md) set the conventions used in these documents.

Known limitations are tracked in the [defect log](docs/qa/defect-log.md). Nothing in this repository should contain real runner details, passwords or keys.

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

### Dependencies

- Node.js 22.18 or later and npm. The native tests and several maintenance scripts use Node's built-in TypeScript support.
- A local or dedicated non-production Supabase project with a Postgres database, Auth and Storage configured.
- An SMTP relay for confirmation emails and claim-code delivery. Google sign-in also requires a configured Google provider in Supabase Auth.

The application dependencies include Next.js, React, Supabase clients, Nodemailer and Sharp. Development dependencies include TypeScript, Tailwind CSS, ESLint and Vitest. See `package.json` for the complete list and versions.

Install the dependencies from the project root:

```bash
npm install
```

### Configuration

Create `.env.local` in the project root and set the following values for your Supabase project:

```dotenv
SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable-key>
SUPABASE_SERVICE_ROLE_KEY=<server-only-service-role-key>
APP_URL=http://localhost:3000
```

`SUPABASE_SECRET_KEY` can be used instead of `SUPABASE_SERVICE_ROLE_KEY`. `APP_URL` is used to build claim links. Configure the SMTP variables described below for email delivery, and `RUNNER_PHOTO_PROCESS_SECRET` for the photo cleanup worker. Organizer grants and demo seeding also require `SUPABASE_DEMO_PROJECT_REF` to match the project URL.

The ignored `.env.demo.local` holds synthetic demo account credentials and live-test settings for scripts. Next.js does not load it automatically.

### Sample data

- `db/seed.sql` loads eight synthetic BIB fixtures for the Soekarno Run 2027 demo: three hero runners (`HERO-5K-001`, `HERO-10K-001`, `HERO-10K-002`) and edge cases (`EDGE-DNF`, `EDGE-DNS`, `EDGE-NO-PHOTOS`, `EDGE-NO-RESULT`, `EDGE-NO-STRAVA`).
- `npm run seed:users` creates the demo runner and organizer accounts, and `npm run seed:photos` uploads the sample race photos. Both need the demo settings described in [`db/README.md`](db/README.md).
- Real published results come from ScoreNow: `npm run import:scorenow`, then `npm run publish:scorenow`. See [ScoreNow results import QA](docs/qa/scorenow-results-import.md).
- Give an organizer access with `npm run grant:organizer -- --email <email> --event-id <id>`.

### Run locally

After configuring the environment and database, start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). To run a production build locally:

```bash
npm run build
npm run start
```

### Checks

```bash
npm test
npm run test:native
npm run lint
npx tsc --noEmit
```

`npm run test:watch` runs Vitest in watch mode. `npm run test:db` loads both `.env.local` and `.env.demo.local`; database integration tests are opt-in and require a dedicated test project and additional settings. The native PGlite test is skipped unless `STRAVA_PGLITE_MODULE` is configured. See [database testing](db/README.md) and the [acceptance matrix](docs/qa/acceptance-matrix.md) for details.

### Database and email setup

Review `supabase/migrations/` and the target project's migration history before applying outstanding migrations in filename order. Reconcile the historical runner-profile migrations before a clean replay; see the [private photo rollout](docs/qa/private-runner-photos.md).

In Supabase Auth, enable email confirmation, set the Site URL and allowed redirect URLs, and configure SMTP. Configure the Google provider if using Google sign-in.

### SMTP

Supabase Auth sends confirmation emails, while the app sends claim codes. Configure a relay such as Brevo in Supabase and set these server-only variables in `.env.local`:

| Variable | Value |
|---|---|
| `SMTP_HOST` | SMTP relay host, e.g. `smtp-relay.brevo.com` |
| `SMTP_PORT` | `587` for STARTTLS or `465` for implicit TLS |
| `SMTP_USER`, `SMTP_PASSWORD` | SMTP relay credentials |
| `MAIL_FROM_ADDRESS` | Verified sender address |
| `MAIL_FROM_NAME`, `MAIL_REPLY_TO` | Optional sender name and reply address |
| `APP_URL` | Application origin used for claim links. Use HTTPS outside development. |

Test both signup confirmation and claim-code delivery before relying on email.

### Organizer sign-in

1. Create an account in the app and confirm its email.
2. On a trusted machine, set `SUPABASE_DEMO_PROJECT_REF` in ignored `.env.local` to match the dedicated `SUPABASE_URL` (`https://<project-ref>.supabase.co`). Use that project's server-only `SUPABASE_SECRET_KEY` or `SUPABASE_SERVICE_ROLE_KEY`. Run the grant with the confirmed email and the numeric `events.id`.

   ```sh
   npm run --silent grant:organizer -- --email <email> --event-id <id>
   ```

   Keep `--silent` so npm doesn't echo the command arguments.

3. Sign in and open **Manage event results** on the home page.

### Private runner photos

Each claimed registration has three private photo slots. Photo uploads require the private Storage bucket and a cleanup worker. Set a random server-only `RUNNER_PHOTO_PROCESS_SECRET` and schedule periodic POST requests to `/api/internal/runner-photos/process` with `Authorization: Bearer <RUNNER_PHOTO_PROCESS_SECRET>`.

See the [private photo setup and acceptance procedure](docs/qa/private-runner-photos.md) before enabling uploads. For rollback, stop new uploads but keep the private bucket, deletion endpoint and scheduled cleanup worker running until outstanding objects are removed.

## Team

| Member | Role |
|---|---|
| Marbella | Project Manager — requirements, scope, planning & demos |
| Rakha | Backend Developer — schema, seed, hero runners |
| Embun | Technical Lead — Wrapped computation and merging |
| Indra | UI/UX Developer — the Wrapped card experience |
| Harry | Documentation Specialist — sample data, reports |
| Shaun | QA — per-sprint testing and edge cases |

## Workflow

Work on feature branches, merge to `main` via pull request, one quick review before merging. Sprints and issues live on the org Project board — see `ROADMAP.md`.

## Timeline

3 sprints (4, 4 and 3 weeks). Full breakdown in `ROADMAP.md`.
