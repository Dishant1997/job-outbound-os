# Job Outbound OS

Monorepo foundation: **Next.js (App Router)**, **background worker (BullMQ + Redis)**, **PostgreSQL + Prisma**, and shared **TypeScript** packages.

## Prerequisites

- [Node.js](https://nodejs.org/) 20+
- [pnpm](https://pnpm.io/) 9+
- [Docker](https://www.docker.com/) (for local Postgres + Redis)

## Quick start

1. **Install dependencies** — from the **repository root** only, using **pnpm** (not `npm`). This monorepo links workspace packages like `@job-outbound/core`; `npm install` breaks that and causes “Module not found” errors.

   ```bash
   pnpm install
   ```

2. **Environment**

   - **Repo root** (worker, optional shared secrets):

     ```bash
     cp .env.example .env
     ```

   - **Web app** — Next.js only loads `apps/web/.env*` (not the repo root). If `DATABASE_URL` is missing here, Prisma throws when you hit `/dashboard`, `/settings`, or any route that runs `ensureAppUser`.

     ```bash
     cp apps/web/.env.example apps/web/.env.local
     ```

     Fill in `DATABASE_URL` and Clerk keys in `apps/web/.env.local`, or symlink: `ln -s ../../.env apps/web/.env.local`.

   Adjust `DATABASE_URL` and `REDIS_URL` if your ports differ.

3. **Start infrastructure**

   ```bash
   docker compose up -d
   ```

4. **Prisma** (generate client + apply schema — re-run after any `schema.prisma` change)

   These scripts load **`DATABASE_URL` from the repo root `.env`** (create it from `.env.example` in step 2). Raw `pnpm --filter … prisma` does not load that file, which causes **P1012** if `DATABASE_URL` is only in `apps/web/.env.local`.

   ```bash
   pnpm db:generate
   pnpm db:push
   ```

   For migrations in production, prefer `pnpm --filter @job-outbound/db run migrate` after defining migrations, or `pnpm db:migrate` locally with root `.env`.

5. **Run apps**

   - Web + worker together:

     ```bash
     pnpm dev
     ```

   - Web only:

     ```bash
     pnpm --filter web dev
     ```

   - Worker only:

     ```bash
     pnpm --filter worker dev
     ```

   Web: [http://localhost:3000](http://localhost:3000)

## Tests

Unit tests cover **Phases 2–16** (auth-related domain code, profile and resume **Zod** schemas, `@job-outbound/core` services with **mocked Prisma**, profile **industry preset** helpers, **job match scoring**, **contact** validation/heuristics, **LinkedIn draft** text helpers, **template** interpolation, **draft** and **campaign** / **message** / **application** / **analytics** request validation, **message lifecycle reconcile**, **retry** / **`ApiError`** / **rate-limit** helpers, and **Gmail stub** helpers). They do **not** require Postgres, Redis, or Clerk.

From the **repository root**, run everything in one shot:

```bash
pnpm test
```

Watch mode (re-runs on file changes):

```bash
pnpm test:watch
```

## Phases

Implementation order follows **`CURSOR_EXECUTION_PLAN.md`**.

- **Phase 1 (Foundation)** — complete.
- **Phase 2 (Auth)** — Clerk: sign-in/up routes, middleware protection, session via Clerk, `User` rows linked by `clerkId` (see `ensureAppUser` in `@job-outbound/core`).
- **Phase 3 (Profile)** — Full `Profile` model, `GET`/`PATCH /api/profile`, editable profile on **`/settings`** (`ProfileSettingsForm`).
- **Phase 4 (Resumes)** — `Resume` / `ResumeVersion`, `/api/resumes/**`, uploads under `apps/web/uploads/resumes`, **`/resumes`** UI, BullMQ **`resumeParse`** job in the worker (set `REDIS_URL`; optional `RESUME_UPLOAD_DIR`, see root `.env.example`).
- **Phase 5 (Jobs + matching)** — `Job` / `JobMatch`, **`/jobs`** and **`/jobs/[jobId]`**, `POST /api/jobs/refresh` (pick resume version), `POST /api/jobs/ingest-demo` for sample listings, save/archive actions on a match.
- **Phase 6 (Contacts)** — `Contact` / `ContactContext` / discovery sessions, **`/contacts`** and **`/contacts/[contactId]`**, **`POST /api/jobs/[jobId]/discover-contacts`**, **`POST /api/contacts/[contactId]/enrich`**, worker queues **`contactDiscovery`** and **`contactEnrich`** (with `REDIS_URL`; otherwise inline processing).
- **Phase 7 (Templates + drafts)** — `Template` / `GeneratedDraft`, **`/templates`** (list, create, detail, duplicate, archive), **`/drafts`** (list, generate from job/contact/resume/template, edit/delete), REST under **`/api/templates/**`** and **`/api/drafts/**`**. “AI” mode appends a stub paragraph until a real model is wired.
- **Phase 8 (Campaigns + sending)** — `Campaign` / `CampaignTarget` / `Message` / `MessageEvent`, **`/campaigns`** and **`/messages`**, **`POST /api/messages/send`** (draft or explicit body; stub transport `INTERNAL_STUB`). Real Gmail OAuth is a follow-up.
- **Phase 9 (Inbox + message lifecycle)** — filtered **`/inbox`** and **`/messages`** (job/contact/campaign columns), **`POST /api/messages/:id/events`**, **`POST /api/webhooks/email/events`** (optional `EMAIL_WEBHOOK_SECRET`), thread panel + timeline on message detail.
- **Phase 10 (Applications)** — **`Application`** / **`ApplicationEvent`**, **`/applications`** (list, new, detail), REST **`/api/applications`** and nested routes. One application per user per job (`@@unique([userId, jobId])`).
- **Phase 11 (Analytics)** — **`/api/analytics/*`** overview, campaigns, templates, resume/message performance; **`/analytics`** and **`/dashboard`** KPIs (optional `fromDate` / `toDate`).
- **Phase 12 (Hardening)** — **`ApiError`**, **`withRetry`**, **`createLog`**, **`toErrorResponse`** for consistent API errors and retries.
- **Phase 13 (Production readiness)** — **`GET /api/health`**, **`GET /api/ready`** (DB check); both are **public** in Clerk middleware.
- **Phase 14 (Scale readiness)** — **GitHub Actions CI** (`.github/workflows/ci.yml`), **`GET /api/ops/summary`** (queue names + Redis flag), **`/api/ready`** includes optional **Redis** ping.
- **Phase 15 (LinkedIn assist)** — **`LinkedInWorkflowStatus`** on contacts, **`PATCH /api/contacts/:id`**, **`POST .../linkedin/generate`**, **`LinkedInAssistSection`** on contact detail (drafts open in **Drafts**).
- **Phase 16 (Extended hardening)** — **Webhook rate limit**, **`next.config` security headers**, shared **`MAX_RESUME_UPLOAD_BYTES`**, **`/dashboard` loading** skeleton.
- **Later** — see **`BUILD_PLAN.md`** for deeper scale/ops (WAF, cohort analytics, etc.).

### Clerk (Phase 2)

1. Create an application in the [Clerk Dashboard](https://dashboard.clerk.com).
2. Add to `.env` (see `.env.example`):

   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
   - `CLERK_SECRET_KEY`
   - Optional: `NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up` (defaults match these paths).

3. After schema changes that add `clerkId` / `role`, apply the database:

   ```bash
   pnpm --filter @job-outbound/db exec prisma db push --schema=./schema.prisma
   ```

## Project layout

Use **`apps/web/src/app`** for the App Router. Do not add a top-level `apps/web/app` folder: if both exist, Next.js prefers `app/` and will ignore `src/app`, which breaks routing.

| Path | Role |
|------|------|
| `apps/web` | Next.js UI (Tailwind, shadcn-style components via `@job-outbound/ui`) |
| `apps/worker` | BullMQ worker (`testQueue` example) |
| `apps/mobile` | Placeholder only (future native client); see `README` inside |
| `packages/db` | Prisma schema + client export |
| `packages/config` | `APP_NAME`, `ROUTES`, `loadServerEnv` |
| `packages/types` | Shared types |
| `packages/validation` | Zod schemas (e.g. env) |
| `packages/ui` | Shared UI primitives (Button, Card, EmptyState, Skeleton, `cn`) |
| `packages/core` | `Result` / pagination types, date helper; domain services later |
| `packages/integrations` | Placeholder for external APIs |
| `packages/prompts` | Placeholder for LLM prompt templates |

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | `turbo run dev` — web + worker |
| `pnpm build` | Production builds |
| `pnpm typecheck` | TypeScript check across packages |
| `pnpm lint` | Lint (where configured) |
| `pnpm ci:full` | Prisma generate, typecheck, tests, web build (requires **`DATABASE_URL`**, e.g. from root `.env`) |

## Worker smoke test

With Redis running, enqueue a job from a Node REPL or a small script using `bullmq` pointing at the same `REDIS_URL` and queue name `testQueue`. The worker logs each job to stdout.
