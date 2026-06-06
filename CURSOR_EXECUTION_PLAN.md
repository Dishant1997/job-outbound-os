# CURSOR_EXECUTION_PLAN.md

## 1. Purpose

This document defines exactly how to use Cursor to build Job Outbound OS in a clean, scalable, production-grade way.

It ensures:
- no messy AI-generated code
- strict architecture discipline
- modular feature development
- predictable iteration
- clean separation of concerns

This is NOT just a plan.  
This is your **execution system**.

---

## 2. Core Philosophy

When using Cursor:

- never build everything at once
- always build one vertical slice end-to-end
- always specify boundaries clearly
- never let Cursor "decide architecture"
- always review after each step

Golden rule:

Build → Review → Fix → Then move forward

---

## 3. Exact Build Order

Follow this order strictly.

### Phase 1: Foundation
- monorepo setup
- web app shell
- shared packages
- database setup
- worker setup

**Status:** Done. The monorepo (`apps/web`, `apps/worker`, `packages/*`, optional `apps/mobile` placeholder), Prisma + PostgreSQL, BullMQ worker, and app shell routes are in place. See repo `README.md` for run instructions. Proceed to **Phase 2**.

### Phase 2: Auth
- signup
- login
- protected routes
- session handling

**Status:** Done. Clerk (`@clerk/nextjs`) with `/sign-in` and `/sign-up`, `middleware` route protection, `ClerkProvider`, app user sync via `ensureAppUser` in `(app)` layout, Prisma `User.clerkId` + `UserRole`. Set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` from [Clerk Dashboard](https://dashboard.clerk.com). Run `pnpm --filter @job-outbound/db exec prisma db push --schema=./schema.prisma` after pulling. Proceed to **Phase 3**.

### Phase 3: Profile
- profile schema
- profile API
- profile UI

**Status:** Done. Prisma `Profile` matches `DB_SCHEMA_SPEC` MVP fields (headline, arrays, remote preference enum, salary, URLs, etc.). `GET` / `PATCH /api/profile` with Zod (`profilePatchSchema`), services in `@job-outbound/core`, Settings UI at `/settings` with `ProfileSettingsForm`. Run `prisma db push` after pulling. Proceed to **Phase 4**.

### Phase 4: Resume System
- resume CRUD
- resume upload
- resume versioning
- parsing worker

**Status:** Done. Prisma `Resume` + `ResumeVersion` (with `ResumeStatus`, `ResumeParsingStatus`), services in `@job-outbound/core`, REST routes under `/api/resumes/**`, local multipart upload to `uploads/resumes` with `GET /api/resume-files/:id`, BullMQ queue `resumeParse` (see `RESUME_PARSE_QUEUE_NAME` in `@job-outbound/config`) processed by `apps/worker` (PDF + plain text extraction; Word stored only). UI: `/resumes` and `/resumes/[resumeId]`. Run `pnpm db:push` and ensure `REDIS_URL` (and optionally `RESUME_UPLOAD_DIR`) for full parse flow. Proceed to **Phase 5**.

### Phase 5: Jobs + Matching
- job ingestion
- job listing UI
- job match scoring
- job detail view

**Status:** Done. Prisma `Job` + `JobMatch` (scores, recommendation, status), heuristic matching in `@job-outbound/core` (`match-scoring`, `job-service`), REST under `/api/jobs` (list, refresh, ingest-demo, detail, save, archive). UI: **`/jobs`** (filters, resume version + refresh, demo seed) and **`/jobs/[jobId]`**. Run `pnpm db:push` after pulling. Proceed to **Phase 6**.

### Phase 6: Contacts
- contact discovery
- enrichment
- UI integration with jobs

**Status:** Done. Prisma `Contact`, `ContactContext`, `ContactDiscoverySession` (per **`DB_SCHEMA_SPEC`** enums). Heuristic discovery + enrichment in `@job-outbound/core` (`heuristic-contacts`, `contact-service`), BullMQ queues **`contactDiscovery`** / **`contactEnrich`** (`CONTACT_DISCOVERY_QUEUE_NAME`, `CONTACT_ENRICH_QUEUE_NAME` in `@job-outbound/config`) handled by **`apps/worker`**. REST: `GET /api/contacts`, `GET /api/contacts/:contactId`, `POST /api/jobs/:jobId/discover-contacts`, `POST /api/contacts/:contactId/enrich`. UI: **`/contacts`**, **`/contacts/[contactId]`**, job detail **Contacts** section with **Find contacts**. Without `REDIS_URL`, discovery/enrichment run inline on the web server (same pattern as resume parse). Run `pnpm db:push` after pulling. Proceed to **Phase 7**.

### Phase 7: Templates + Drafts
- template CRUD
- draft generation (AI)
- draft UI

**Status:** Done. Prisma `Template` + `GeneratedDraft` (`TemplateCategory`, `MessageChannel`, `DraftGenerationMode`, `GeneratedDraftStatus`). System templates seeded via `ensureSystemTemplates`; user templates CRUD in `@job-outbound/core` (`template-service`, `template-render` interpolation). Drafts: `generateDraftForUser` (template fill + optional stub “AI” paragraph, `promptVersion` `heuristic_v1`—swap for real LLM later). REST matches **`API_CONTRACTS`**: `/api/templates`, `/api/templates/:id`, duplicate, archive; `/api/drafts`, `/api/drafts/generate`, `/api/drafts/:id`. UI: **`/templates`**, **`/templates/new`**, **`/templates/[templateId]`**, **`/drafts`**, **`/drafts/new`**, **`/drafts/[draftId]`** (nav includes Drafts). Run `pnpm db:push` after pulling. Proceed to **Phase 8**.

### Phase 8: Campaigns + Sending
- Gmail integration
- campaign builder
- send emails

**Status:** Done. Prisma `Campaign`, `CampaignTarget`, `Message`, `MessageEvent` (enums per **`DB_SCHEMA_SPEC`**). Outbound email uses **`INTERNAL_STUB`** via `sendOutboundEmailStub` (`packages/core/src/messaging/gmail-stub.ts`) until real Gmail OAuth + tokens exist. `@job-outbound/core`: `campaign-service`, `message-service` (idempotent draft sends via `idempotencyKey`, optional ACTIVE campaign linkage + target `SENT`). REST: **`API_CONTRACTS`** §9.9–9.10 — `/api/campaigns`, `/api/campaigns/:id`, targets, start/pause/complete; `/api/messages`, `/api/messages/send`, `/api/messages/:id`, cancel, events. UI: **`/campaigns`** (list, new, detail with targets + lifecycle), **`/messages`** (list, detail), draft detail **Send** section. Run `pnpm db:push` after pulling. Proceed to **Phase 9**.

### Phase 9: Messages
- message tracking
- events
- inbox UI

**Status:** Done. **`GET /api/messages`** supports **`API_CONTRACTS`** filters: `campaignId`, `jobId`, `contactId`, `channel`, `status`, `direction`, `fromDate`, `toDate`, `needsFollowUp`, pagination. **`listMessagesWithContextForUser`** joins light **contact / job / campaign** rows for tables. **`getMessageWithEventsForUser`** adds **`threadMessages`** (same `providerThreadId`). **`appendMessageEventForUser`** dedupes **`providerEventId`**, **`reconcileStatusFromEventType`** updates **`Message.status`** for `opened` / `reply_received` / `bounced` / `failed`. **`POST /api/messages/:id/events`** (authenticated). **`POST /api/webhooks/email/events`** maps **`providerMessageId`** → message (optional **`EMAIL_WEBHOOK_SECRET`**). UI: **`/inbox`** (primary) and **`/messages`** share **`MessagesDirectory`** + filters; message detail shows **context links**, **thread**, **simulated lifecycle** buttons, **event timeline**. Tests: **`message-service.test.ts`** (reconcile), validation. Proceed to **Phase 10**.

### Phase 10: Applications
- application tracking
- stage updates
- linkage with jobs

### Phase 11: Analytics
- metrics
- dashboard
- charts

**Status:** Done. **`@job-outbound/core` `analytics-service`**: overview counts/rates (messages, applications, interview events), campaign/template/resume/message breakdowns with optional **ISO date range**. REST **`API_CONTRACTS`** §9.12 — **`GET /api/analytics/overview`**, **`/campaigns`**, **`/templates`**, **`/resume-performance`**, **`/message-performance`**. UI: **`/analytics`** (filters, KPI cards, bar comparisons), **`/dashboard`** KPI snapshot + link to analytics. Validation: **`analyticsDateRangeQuerySchema`**, **`analyticsCampaignQuerySchema`**. Tests: **`analytics-service.test.ts`**, **`analytics.test.ts`**. Proceed to **Phase 12**.

### Phase 12: Hardening
- error handling
- retries
- logging
- performance

**Status:** Done. **`ApiError`** (`packages/core/src/http/api-error.ts`), **`withRetry`** exponential backoff (`packages/core/src/util/retry.ts`), **`createLog`** JSON lines (`packages/core/src/logging/structured-log.ts`), **`toErrorResponse`** for route handlers (`apps/web/src/lib/api-error-response.ts`). Tests: **`api-error.test.ts`**, **`retry.test.ts`**. Proceed to **Phase 13**.

### Phase 13: Production readiness
- health and readiness endpoints
- public routes for probes
- observability hooks

**Status:** Done. **`GET /api/health`** (liveness, no DB), **`GET /api/ready`** (DB `SELECT 1`, 503 on failure). **Clerk middleware** allows **`/api/health`** and **`/api/ready`** without session. Proceed to later scale/ops work or product features.

### Phase 14: Scale readiness
- CI pipeline
- ops visibility
- readiness signals

**Status:** Done. **`.github/workflows/ci.yml`**: install, Prisma `generate`, `typecheck`, `pnpm test`, **`turbo` web build**. Root **`pnpm ci:full`** mirrors the same steps locally (requires **`DATABASE_URL`**). **`GET /api/ops/summary`** (auth): BullMQ queue names from **`@job-outbound/config`**, Redis configured flag, optional git SHA. **`GET /api/ready`** extended with **Redis `PING`** when **`REDIS_URL`** is set (`up` / `down` / `skipped`). Proceed to **Phase 15**.

### Phase 15: LinkedIn assist
- manual LinkedIn workflow
- drafts + status

**Status:** Done. Prisma **`LinkedInWorkflowStatus`** + **`linkedinWorkflowStatus`**, **`linkedinLastNoteAt`**. **`createLinkedInDraftForContact`**, **`buildLinkedInDraftText`**, **`patchContactForUser`**. **`PATCH /api/contacts/:id`**, **`POST /api/contacts/:id/linkedin/generate`** (`connection` | `followup`). UI: **`LinkedInAssistSection`** on contact detail. Drafts use **`GeneratedDraft`** channel **`LINKEDIN`**, mode **`TEMPLATE_ONLY`**. Tests: **`linkedin-draft-service.test.ts`**, validation. Proceed to **Phase 16**.

### Phase 16: Extended hardening
- abuse resistance
- security headers
- shared upload limits

**Status:** Done. **`checkRateLimit`** + **`getClientIp`** on **`POST /api/webhooks/email/events`** (429 + **`Retry-After`**). **`MAX_RESUME_UPLOAD_BYTES`** in **`resume-file-limits.ts`** (used by resume version POST). **`next.config.ts`** **`headers`**: **`X-Content-Type-Options`**, **`Referrer-Policy`**, **`Permissions-Policy`**. **`dashboard/loading.tsx`** skeleton. Tests: **`rate-limit.test.ts`**.

### Phase 17: Core Intelligence — Resume Intelligence (§17.1)
- structured candidate fields from resume text (heuristic parse)
- PDF, plain text, and DOCX text extraction in the worker
- Zod schema for `parsedJson` shape

**Status:** Done. **`parseResumeTextToStructured`** in **`@job-outbound/core`** (`packages/core/src/resume/resume-intelligence.ts`) produces **`resume_intelligence_v1`** JSON (headline, contacts, skills, experience, education, meta). **`resumeIntelligenceV1Schema`** in **`@job-outbound/validation`**. **`apps/worker`** uses **`mammoth`** for **`.docx`** extraction and stores structured output in **`ResumeVersion.parsedJson`**. Tests: **`resume-intelligence.test.ts`** (core + validation). Proceed to **§17.2 Job Ingestion Engine** when ready.

### Phase 18: Core Intelligence — Job Ingestion (§17.2)
- one bundled “provider” (static feed) + worker queue + deduplication

**Status:** Done. **`JOB_INGEST_QUEUE_NAME`** (`jobIngest`) in **`@job-outbound/config`**. **`runIngestStaticFeedJobs`** / **`processJobIngestionJob`** in **`packages/core/src/jobs/job-ingestion.ts`** (SHA-256 **`normalizedHash`**, upsert). **`POST /api/jobs/ingest-feed`** queues when **`REDIS_URL`** is set, else runs inline. **`apps/worker`** subscribes to **`jobIngest`**. Jobs UI: **Ingest static feed**. **`GET /api/ops/summary`** includes **`jobIngest`**. Tests: **`job-ingestion.test.ts`**. Proceed to **Phase 19**.

### Phase 19: Core Intelligence — Job Matching + Scoring (§17.3)
- structured resume signals in match scoring

**Status:** Done. **`computeMatchScores`** blends keyword overlap with **`skillListVsJobOverlap`** when **`resume_intelligence_v1`** is present; **`structuredResumeCorpusFromIntel`** adds headline/skills/experience/education into the profile corpus. Tests: **`match-scoring.test.ts`**. Proceed to **Phase 20**.

### Phase 20: Core Intelligence — Contact Discovery (§17.4)
- ranked heuristic contacts (recruiter / HM / peer)

**Status:** Done. **`rankHeuristicContactSeeds`** applies role + title-keyword bonuses and monotonic **`confidenceScore`** for list ordering; used by **`buildHeuristicContactSeeds`**. Tests: **`heuristic-contacts.test.ts`**. Proceed to **§17.5** or product priorities.

---

## 4. Cursor Prompt Pattern (VERY IMPORTANT)

Always use this structure when prompting Cursor:

### Template

OBJECTIVE:
Explain clearly what to build.

CONTEXT:
Explain where this fits in the system.

FILES TO CREATE:
List exact files.

FILES TO UPDATE:
List exact files.

REQUIREMENTS:
Detailed constraints.

DO NOT:
Explicit anti-patterns.

OUTPUT:
What Cursor should return.

---

## 5. Example Cursor Prompt

Use this exact style.

OBJECTIVE:
Create Resume CRUD APIs and services.

CONTEXT:
This is part of the resume management system. Users can create and manage resumes.

FILES TO CREATE:
- packages/db/prisma/schema.prisma (update)
- apps/web/app/api/resumes/route.ts
- packages/core/resume/resume.service.ts

FILES TO UPDATE:
- Prisma schema (add Resume model)

REQUIREMENTS:
- Use Prisma
- Validate input with Zod
- Ensure user ownership
- Add createdAt and updatedAt
- Use proper typing

DO NOT:
- Do not add UI
- Do not create unrelated abstractions
- Do not skip validation

OUTPUT:
- updated schema
- API route
- service file

---

## 6. File Creation Rules

Cursor MUST follow strict boundaries.

### Allowed
- create only requested files
- update only specified files

### Not allowed
- creating random helper files
- adding unused abstractions
- modifying unrelated modules

---

## 7. Folder Structure Rules

Cursor must respect this structure:

apps/web
apps/worker

packages/ui
packages/db
packages/core
packages/types
packages/validation
packages/integrations

Never allow:
- logic inside UI components
- DB calls inside components
- mixing service and route logic

---

## 8. Code Responsibility Rules

### UI Layer
- display only
- no business logic

### API Layer
- validation
- auth
- calls service layer

### Service Layer
- business logic
- DB operations
- orchestration

### Worker Layer
- async processing only

---

## 9. Prompt Patterns to Avoid Bad Code

Always include these in prompts.

### Add this section:

DO NOT:
- Do not use any "any" types
- Do not skip validation
- Do not mix concerns
- Do not write everything in one file
- Do not create unused abstractions
- Do not assume global state
- Do not skip error handling

---

## 10. Prompt Enhancers (Use Frequently)

Add these when needed:

- "Use strict TypeScript"
- "Use Zod for validation"
- "Follow existing folder structure"
- "Keep functions small and modular"
- "Use async/await properly"
- "Handle errors explicitly"

---

## 11. Phase-by-Phase Cursor Prompts

Below are simplified prompts for each phase.

---

### Phase 1 Prompt

OBJECTIVE:
Set up monorepo with Next.js app, shared packages, Prisma, and worker.

REQUIREMENTS:
- Next.js app router
- Tailwind setup
- Prisma + PostgreSQL
- BullMQ worker
- Shared packages structure

---

### Phase 2 Prompt

OBJECTIVE:
Implement authentication and protected routes.

REQUIREMENTS:
- login
- signup
- session handling
- middleware protection

---

### Phase 3 Prompt

OBJECTIVE:
Create profile management system.

REQUIREMENTS:
- profile schema
- GET and PATCH APIs
- UI form
- validation

---

### Phase 4 Prompt

OBJECTIVE:
Build resume system with versioning.

REQUIREMENTS:
- resume model
- resume version model
- upload handling
- parsing job

---

### Phase 5 Prompt

OBJECTIVE:
Build job ingestion and matching system.

REQUIREMENTS:
- job model
- match scoring
- job list UI
- job detail UI

---

### Phase 6 Prompt

OBJECTIVE:
Implement contact discovery and enrichment.

REQUIREMENTS:
- contact model
- enrichment service
- async processing

---

### Phase 7 Prompt

OBJECTIVE:
Build template system and draft generation.

REQUIREMENTS:
- template CRUD
- AI draft generation
- draft storage

---

### Phase 8 Prompt

OBJECTIVE:
Build campaign system and email sending.

REQUIREMENTS:
- Gmail integration
- campaign model
- send emails

---

### Phase 9 Prompt

OBJECTIVE:
Build message tracking and inbox.

REQUIREMENTS:
- message model
- message events
- inbox UI

**Done checklist:** list filters + date range + needs-follow-up; context joins; thread view by `providerThreadId`; append events + status reconcile; webhook stub; inbox + message detail UX.

---

### Phase 10 Prompt

OBJECTIVE:
Build application tracking system.

REQUIREMENTS:
- application model
- status updates
- timeline

**Done checklist:** Prisma models + unique user/job; REST §9.11; list/detail UI; timeline events; tests.

---

### Phase 11 Prompt

OBJECTIVE:
Build analytics dashboard.

REQUIREMENTS:
- metrics aggregation
- charts
- dashboard UI

**Done checklist:** Prisma aggregates + §9.12 routes; dashboard + analytics pages; date range; tests.

---

### Phase 12 Prompt

OBJECTIVE:
Operational hardening for APIs and workers.

REQUIREMENTS:
- structured logging
- retry helper
- consistent API errors

**Done checklist:** `ApiError`, `withRetry`, `createLog`, web `toErrorResponse`, tests.

---

### Phase 13 Prompt

OBJECTIVE:
Production health and readiness probes.

REQUIREMENTS:
- `/api/health` and `/api/ready`
- middleware exceptions for unauthenticated probes

**Done checklist:** routes + middleware; ready checks database.

---

### Phase 14 Prompt

OBJECTIVE:
Scale and ops foundations (CI, probes, queue visibility).

REQUIREMENTS:
- GitHub Actions CI
- authenticated ops summary
- Redis in readiness when configured

**Done checklist:** workflow file; `/api/ops/summary`; ready + redis.

---

### Phase 15 Prompt

OBJECTIVE:
LinkedIn assist — drafts and manual workflow status.

REQUIREMENTS:
- contact fields + PATCH
- generate LinkedIn drafts
- contact UI block

**Done checklist:** schema; generate + patch routes; `LinkedInAssistSection`.

---

### Phase 16 Prompt

OBJECTIVE:
Extended hardening — rate limits, headers, shared limits.

REQUIREMENTS:
- webhook rate limit
- security headers
- resume size constant + loading UI

**Done checklist:** rate-limit helper + webhook; `next.config` headers; dashboard loading.

---

## 12. Review Checklist (AFTER EVERY STEP)

After Cursor generates code, check:

### Architecture
- Is logic in correct layer?
- Any mixing of concerns?

### Code Quality
- Strong typing?
- Proper naming?
- Clean structure?

### Validation
- Inputs validated?
- Edge cases handled?

### Security
- Ownership enforced?
- No exposed secrets?

### Scalability
- Async where needed?
- No blocking operations?

### Simplicity
- Over-engineered?
- Unnecessary abstractions?

---

## 13. Red Flags (Fix Immediately)

If you see:

- huge files (>300 lines)
- business logic in UI
- direct DB calls in routes without service layer
- missing validation
- too many responsibilities in one function
- duplicated logic

STOP and refactor before moving forward.

---

## 14. Iteration Rule

Never stack bad code.

If something feels off:
- fix it immediately
- refactor early
- do not postpone cleanup

---

## 15. Development Workflow

Repeat this loop:

1. Write precise Cursor prompt
2. Generate code
3. Review carefully
4. Fix issues
5. Test locally
6. Commit
7. Move to next slice

---

## 16. MVP Completion Criteria

You are ready for MVP when:

- user can upload resume
- jobs are matched
- contacts are found
- drafts can be generated
- emails can be sent
- responses are tracked
- basic analytics works

## 17. Core Intelligence Build Plan (Post-MVP)

Now that the MVP shell is generated, the next phase is to build the real product engines.

These are NOT UI features.  
These are backend intelligence systems.

Build these strictly in order.

---

### 17.1 Resume Intelligence Engine

OBJECTIVE:
Transform uploaded resumes into structured candidate data.

WHAT TO BUILD:
- resume text extraction (PDF, DOCX)
- structured parsing
- parsed JSON storage
- parsing status tracking
- async worker processing

OUTPUT:
- structured candidate profile
- normalized skills, roles, experience

DEPENDENCY:
None

**Implementation status (MVP slice):** Text extraction runs in **`apps/worker`** (PDF via **`pdf-parse`**, plain text, **`.docx`** via **`mammoth`**; legacy **`.doc`** stored but not extracted). Structured output is **`kind: "resume_intelligence_v1"`** in **`ResumeVersion.parsedJson`**, built by **`parseResumeTextToStructured`** (heuristic sections + contact regexes). Parsing status lifecycle unchanged (**`PROCESSING` → `COMPLETED` / `FAILED`**).

---

### 17.2 Job Ingestion Engine

OBJECTIVE:
Fetch and normalize jobs from external sources.

WHAT TO BUILD:
- integrate one job provider only (initially)
- ingestion queue (worker)
- normalization layer
- deduplication logic
- job storage

OUTPUT:
- clean job records in database

DEPENDENCY:
Resume system optional but recommended

**Implementation status (MVP slice):** Bundled static feed (**`static_feed_v1`**) in **`getStaticFeedJobs`**, idempotent **`normalizedHash`**, **`runIngestStaticFeedJobs`**, BullMQ **`jobIngest`** worker + **`POST /api/jobs/ingest-feed`**.

---

### 17.3 Job Matching + Scoring Engine

OBJECTIVE:
Score jobs against resumes.

WHAT TO BUILD:
- semantic similarity scoring (LLM or embeddings)
- rule-based scoring (experience, skills match)
- outreach potential scoring
- final combined score

OUTPUT:
- ranked job matches

DEPENDENCY:
Resume intelligence + job ingestion

**Implementation status (MVP slice):** **`computeMatchScores`** uses **`resume_intelligence_v1`** structured fields + **`skillListVsJobOverlap`** (no embeddings yet).

---

### 17.4 Contact Discovery Engine

OBJECTIVE:
Find relevant contacts for each job.

WHAT TO BUILD:
- recruiter identification
- hiring manager detection
- fallback contact identification
- confidence scoring
- ranking

OUTPUT:
- list of contacts per job

DEPENDENCY:
Jobs must exist

**Implementation status (MVP slice):** Heuristic seeds are **ranked** via **`rankHeuristicContactSeeds`** (role + title-keyword bonuses, confidence ordering)—still no external people search APIs.

---

### 17.5 Contact Enrichment Engine

OBJECTIVE:
Enhance contacts with useful personalization data.

WHAT TO BUILD:
- role summary extraction
- public profile insights
- shared context signals
- company-level context

OUTPUT:
- enriched contact profiles

DEPENDENCY:
Contacts must exist

---

### 17.6 LLM Outreach Generation Engine

OBJECTIVE:
Generate high-quality outreach messages.

WHAT TO BUILD:
- cold email drafts
- LinkedIn connection messages
- follow-up messages
- recruiter vs hiring manager tone

INPUT:
- resume
- job
- contact
- enrichment context

OUTPUT:
- personalized drafts

DEPENDENCY:
All previous systems

---

## 18. Cursor Execution Strategy for Intelligence Systems

Each engine must be built as an isolated vertical slice.

For EACH engine:

1. define DB schema changes
2. define validation schema
3. implement core service layer
4. implement worker queue (if async)
5. implement API trigger
6. minimally connect UI

Never skip steps.

---

## 19. Cursor Prompt Template for Engines

Use this template for every engine:

OBJECTIVE:
Clear description of engine.

CONTEXT:
Where it fits in system.

SCOPE:
What to build.

FILES TO CREATE:
Explicit list.

FILES TO UPDATE:
Explicit list.

REQUIREMENTS:
Detailed logic rules.

DO NOT:
Strict constraints.

OUTPUT:
Expected deliverables.

---

## 20. Resume Engine Cursor Prompt

OBJECTIVE:
Build resume parsing and structured extraction pipeline.

CONTEXT:
First intelligence system required for matching and outreach.

SCOPE:
- text extraction
- parsing
- async processing
- structured storage

FILES TO CREATE:
- resume service
- parsing module
- worker processor
- validation schemas

FILES TO UPDATE:
- prisma schema
- resume API routes

REQUIREMENTS:
- support PDF and DOCX
- store raw text
- generate structured JSON
- track parsing status
- strict typing

DO NOT:
- do not implement matching
- do not implement jobs
- do not use UI for logic

OUTPUT:
- working parsing pipeline

---

## 21. Job Ingestion Cursor Prompt

OBJECTIVE:
Build job ingestion pipeline.

CONTEXT:
Provides job data for matching.

SCOPE:
- fetch jobs from one provider
- normalize jobs
- store jobs
- deduplicate

FILES TO CREATE:
- job service
- ingestion worker
- normalization module

FILES TO UPDATE:
- prisma schema
- job API routes

REQUIREMENTS:
- async ingestion
- clean schema
- handle duplicates
- logging

DO NOT:
- do not integrate multiple providers
- do not build matching yet

OUTPUT:
- job ingestion working

---

## 22. Job Matching Cursor Prompt

OBJECTIVE:
Build job scoring system.

CONTEXT:
Ranks jobs for user.

SCOPE:
- semantic scoring
- rules scoring
- final score calculation

FILES TO CREATE:
- matching service
- scoring module

FILES TO UPDATE:
- job match table
- API routes

REQUIREMENTS:
- modular scoring
- extensible
- deterministic fallback

DO NOT:
- do not mix scoring logic into routes
- do not use UI logic

OUTPUT:
- ranked job matches

---

## 23. Contact Discovery Cursor Prompt

OBJECTIVE:
Find contacts for each job.

CONTEXT:
Used for outreach.

SCOPE:
- recruiter detection
- hiring manager detection
- ranking logic

FILES TO CREATE:
- contact service
- discovery module

FILES TO UPDATE:
- contact schema
- job routes

REQUIREMENTS:
- confidence scoring
- async processing

DO NOT:
- do not enrich yet
- do not generate messages

OUTPUT:
- contacts per job

---

## 24. Contact Enrichment Cursor Prompt

OBJECTIVE:
Enrich contacts with context.

CONTEXT:
Improves outreach quality.

SCOPE:
- role insights
- background extraction
- company context

FILES TO CREATE:
- enrichment service

FILES TO UPDATE:
- contact model

REQUIREMENTS:
- async enrichment
- structured output

DO NOT:
- do not generate messages

OUTPUT:
- enriched contacts

---

## 25. LLM Outreach Cursor Prompt

OBJECTIVE:
Generate outreach drafts.

CONTEXT:
Final step in pipeline.

SCOPE:
- email drafts
- LinkedIn messages
- follow-ups

FILES TO CREATE:
- generation service
- prompt templates

FILES TO UPDATE:
- drafts table
- draft API routes

REQUIREMENTS:
- use structured inputs
- support multiple tones
- reusable prompts

DO NOT:
- do not hardcode prompts inside UI
- do not skip validation

OUTPUT:
- draft generation working

---

## 26. Review Checklist for Each Engine

After each engine:

### Architecture
- clean separation of layers

### Data
- correct schema
- normalized data

### Async
- no blocking operations

### Code
- typed
- modular
- readable

### Logic
- testable
- not duplicated

---

## 27. Final System Flow

Final system should flow as:

Resume → Parsed Profile  
Jobs → Normalized Jobs  
Parsed Profile + Jobs → Match Scores  
Jobs → Contacts  
Contacts → Enrichment  
All Data → LLM Drafts  
Drafts → Campaigns → Messages → Analytics

---

## 28. Critical Rule

Do not jump ahead.

If resume parsing is weak:
everything else becomes weak.

If job data is messy:
matching fails.

If contacts are low quality:
emails fail.

Each layer compounds quality.

---

## 29. Execution Loop

Repeat for each engine:

1. write precise Cursor prompt
2. generate code
3. review deeply
4. fix issues
5. test locally
6. commit
7. move forward

---

## 30. End Goal

You are not building a CRUD app.

You are building a:

**Job Search Automation Operating System**

Focus on:
- intelligence
- automation
- leverage
- outcomes

That is your competitive advantage.