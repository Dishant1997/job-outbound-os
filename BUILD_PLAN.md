# BUILD_PLAN.md

## 1. Purpose

This document defines the execution plan for building Job Outbound OS.

The goal is to translate the product vision, system architecture, and database design into a practical implementation roadmap that can be executed cleanly with Cursor.

This plan is written to support:

- a clean MVP build
- strong engineering discipline
- modular execution
- predictable milestone delivery
- future scalability without overengineering early

This plan assumes a web-first SaaS product with a future mobile app, and a codebase structured as a monorepo.

## 2. Build Strategy

The platform should be built in vertical slices, not by randomly generating isolated pages.

Each phase should:

- define a clear user outcome
- define the exact entities and flows needed
- define the UI scope
- define the backend scope
- define the background job scope if required
- define what is intentionally deferred

The product should be built in this order:

- foundation
- auth and account
- profile and settings
- resume management
- job ingestion and matching
- contact discovery and enrichment
- templates and message generation
- campaigns and sending
- analytics and reporting
- production hardening
- mobile readiness

## 3. Delivery Principles

The build must follow these principles:

- finish one phase cleanly before moving to the next
- keep shared logic out of page files
- validate all inputs
- use strongly typed service boundaries
- add loading, empty, and error states to every major screen
- store historical data instead of overwriting it
- make long-running work asynchronous
- keep provider integrations behind adapters
- prefer stable MVP behavior over flashy automation

## 4. Phase 0: Planning and Documentation

### Goal

Create the documents and structure required to guide clean implementation.

### Deliverables

- `PROJECT_SPEC.md`
- `SYSTEM_ARCHITECTURE.md`
- `DB_SCHEMA_SPEC.md`
- `BUILD_PLAN.md`
- later:
  - `API_CONTRACTS.md`
  - `UI_UX_SPEC.md`
  - `CURSOR_EXECUTION_PLAN.md`

### Outcome

Engineering work begins with clear constraints, definitions, and priorities.

### Notes

No product code beyond initial repo setup should be written before this phase is done.

## 5. Phase 1: Platform Foundation

### Goal

Create the monorepo, app shell, shared packages, database foundation, and design system baseline.

### User outcome

No user-facing workflow yet. This phase creates the technical base for all later work.

### Scope

#### Monorepo
- create `apps/web`
- create `apps/worker`
- prepare `apps/mobile` placeholder only
- create shared packages:
  - `ui`
  - `types`
  - `config`
  - `db`
  - `validation`
  - `core`
  - `integrations`
  - `prompts`

#### Web app shell
- create main app layout
- create sidebar shell
- create top navigation shell
- create placeholder routes:
  - dashboard
  - resumes
  - jobs
  - campaigns
  - applications
  - analytics
  - settings

#### Database foundation
- configure PostgreSQL
- configure Prisma
- create base schema from initial DB spec
- enable migrations
- create Prisma client singleton

#### Shared utilities
- className utility
- date formatting utility
- pagination utility structure
- result/error utility types

#### Design baseline
- Tailwind setup
- shadcn setup
- typography foundation
- spacing and card patterns
- empty state and skeleton patterns

#### Worker foundation
- create BullMQ worker app
- connect Redis
- define queue structure
- add sample worker processor

### Deferred
- auth
- real data fetching
- actual business features

### Exit criteria

- app runs locally
- DB connects successfully
- migrations work
- worker runs successfully
- common layout exists
- codebase structure is stable

## 6. Phase 2: Authentication and Account

### Goal

Build secure user authentication and account ownership boundaries.

### User outcome

A user can sign up, sign in, sign out, reset password, and access protected pages.

### Scope

#### Auth
- integrate auth provider
- sign up flow
- sign in flow
- forgot password flow
- email verification if supported
- logout flow
- session handling
- protected route enforcement

#### Account creation
- create user record
- assign default role
- assign onboarding status
- initialize profile placeholder

#### UI
- auth pages
- authenticated layout gating
- account dropdown
- session aware navigation

#### Backend
- auth helpers
- current user utility
- route guards
- ownership helper foundation

#### Audit
- log sign up
- log login events if needed
- log major auth state changes if supported

### Deferred
- profile completion
- provider integrations
- advanced security features like device management

### Exit criteria

- user can sign up and access protected app pages
- user records are created correctly
- unauthorized users cannot access internal routes
- account shell works cleanly

## 7. Phase 3: Profile and Settings

### Goal

Allow users to manage their job search identity and preferences.

### User outcome

A signed-in user can complete their profile and update settings that influence matching and outreach.

### Scope

#### Profile management
- create profile view and edit form
- target roles
- target locations
- years of experience
- skills text
- industries
- remote preference
- work authorization
- visa status
- salary range
- LinkedIn URL
- portfolio URL
- outreach tone preference

#### Settings foundation
- account settings page
- profile settings page
- future integrations section placeholder
- billing placeholder if needed
- security placeholder if needed

#### Validation
- Zod validation for all profile inputs
- clean error display
- optimistic or server-confirmed save flow

#### Backend
- profile read and update services
- ownership enforcement
- audit logging for profile updates

### Deferred
- credentials and integrations detail forms
- advanced onboarding wizard

### Exit criteria

- user can create and update profile
- profile is saved and reloaded correctly
- app uses profile data for later flows

## 8. Phase 4: Resume Management and Versioning

### Goal

Build resume upload, parsing, version history, and resume selection.

### User outcome

A user can upload one or more resumes, view parsed content, and maintain resume versions.

### Scope

#### Resume UI
- resumes list page
- resume detail page
- upload flow
- create new resume container
- upload new version
- mark primary resume
- archive resume

#### Resume version UI
- version history list
- version metadata
- parsing status display
- parsed fields display
- raw text preview if needed

#### File handling
- support PDF and DOCX
- validate file type and size
- upload to object storage
- create resume version record

#### Parsing workflow
- enqueue parsing job
- extract text
- parse structured content
- store parsed JSON
- update parsing status

#### Backend
- resume CRUD services
- resume version creation
- primary resume logic
- immutable version handling
- resume usage scaffolding

#### Worker
- parse resume processor
- file extraction
- AI parsing call
- error handling and retry logic

#### Audit
- log resume uploaded
- log resume version created
- log resume marked primary

### Deferred
- resume optimization suggestions
- diff view between resume versions
- resume benchmarking

### Exit criteria

- user can upload a resume successfully
- parsing completes asynchronously
- version history is visible
- primary resume can be set
- resume versions are never overwritten

## 9. Phase 5: Job Ingestion and Job Matching

### Goal

Fetch jobs, normalize them, match them to the user, and display job fit intelligence.

### User outcome

A user can see jobs relevant to their profile and resume with a clear fit score and explanation.

### Scope

#### Job ingestion
- define first job source integration
- fetch jobs from source
- normalize fields
- deduplicate jobs
- store jobs

#### Matching engine
- select resume version for matching
- compute semantic score
- compute rules score
- compute outreach opportunity score
- compute final score
- generate fit summary and gaps summary
- store job match record

#### UI
- jobs list page
- filters and sorting
- fit score badge
- job detail page
- fit explanation panel
- missing skills summary
- recommendation display

#### Backend
- job query services
- job detail service
- job match service
- match refresh trigger
- pagination and filters

#### Worker
- job ingestion queue
- job scoring queue
- recompute match jobs

#### Analytics foundation
- log job viewed
- log match generated
- log jobs saved or archived

### Deferred
- multiple job source providers
- advanced explainability charts
- resume version comparison per match

### Exit criteria

- jobs can be ingested
- user sees matched jobs
- job detail page explains fit
- job matches are tied to resume version
- filtering and sorting work

## 10. Phase 6: Contact Discovery and Enrichment

### Goal

Allow users to discover relevant people for a job and enrich contact context.

### User outcome

A user can click a button on a job and see suggested recruiter or hiring contacts along with supporting context.

### Scope

#### Contact discovery
- trigger contact discovery from job detail page
- fetch likely recruiter
- fetch hiring manager
- fetch team member or useful alternate contact
- store contacts
- score contacts by relevance and confidence

#### Contact enrichment
- fetch public background
- fetch role context
- fetch company context
- optionally capture freshness metadata
- store context summary

#### UI
- contact cards on job detail page
- confidence score badge
- contact type badge
- context summary panel
- loading and retry states

#### Backend
- contact discovery service
- enrichment service
- contact query service
- dedupe and ranking logic

#### Worker
- contact discovery queue
- enrichment queue
- retry handling for partial failures

#### Audit
- log contacts discovered
- log enrichment completed

### Deferred
- deep relationship graphing
- advanced alumni matching
- direct warm intro logic

### Exit criteria

- user can trigger contact discovery from a job
- top contacts are stored and displayed
- contact context improves personalization
- failures are handled gracefully

## 11. Phase 7: Templates and AI Draft Generation

### Goal

Create reusable templates and allow users to generate job and contact specific outreach drafts.

### User outcome

A user can select a job and contact, choose a template or mode, and generate a polished email draft.

### Scope

#### Template system
- system templates
- user-created templates
- template categories
- template list page
- template detail/edit page
- create, duplicate, archive template

#### Draft generation
- generate draft from template variables
- generate AI-assisted email subject and body
- generate follow-up variants
- generate LinkedIn note
- save generated drafts

#### Prompt system
- prompt versioning
- structured output validation
- safe fallback behavior

#### UI
- template library page
- draft generation modal or panel
- message preview experience
- edit-before-send flow
- tone selection
- channel selection

#### Backend
- template CRUD service
- draft generation service
- variable interpolation
- generated draft persistence

#### Worker
- optional async generation for more expensive flows
- prompt logging if needed

### Deferred
- template collaboration
- A/B template experiments
- AI template optimization suggestions

### Exit criteria

- templates can be created and reused
- drafts can be generated for a contact and job
- draft generation captures template and prompt version context
- generated output can be edited before send

## 12. Phase 8: Campaigns and Email Sending

### Goal

Enable users to organize outreach into campaigns and send emails via connected accounts.

### User outcome

A user can connect Gmail, create an outreach campaign, review drafts, and send messages while preserving full tracking context.

### Scope

#### Gmail integration
- connect Gmail through OAuth
- store encrypted token metadata
- display integration status
- disconnect and reconnect flow

#### Campaigns
- create campaign
- select targets
- assign resume version
- assign template
- review queued targets
- schedule or manually send

#### Message sending
- send via Gmail
- capture provider message id
- capture thread id if available
- persist status transitions
- prevent duplicate sends

#### UI
- integration settings UI
- campaign builder page
- target selection workflow
- message review screen
- send confirmation flow
- sent status indicators

#### Backend
- integration account services
- campaign services
- send email service
- idempotency protection
- message persistence
- follow-up scheduling scaffolding

#### Worker
- send queue
- delayed send support
- retry on transient provider failure
- sync thread metadata if needed

#### Audit
- log integration connected
- log message sent
- log campaign started

### Deferred
- SMTP fallback
- Outlook integration
- aggressive automated sequences
- mass send optimization

### Exit criteria

- Gmail can be connected
- user can create and run a campaign
- messages are sent and stored correctly
- provider metadata is captured
- duplicate sends are prevented

## 13. Phase 9: Message Event Tracking and Inbox Views

### Goal

Track the lifecycle of sent messages and surface message history clearly to the user.

### User outcome

A user can see which messages were sent, opened, replied to, bounced, or need follow-up.

### Scope

#### Event tracking
- store message events
- sync provider events where supported
- reconcile message state from events
- update message statuses

#### Inbox and thread views
- messages list page
- thread view
- status filters
- date filters
- campaign filters
- job and contact linkage

#### Follow-up intelligence
- mark reply received
- suppress unnecessary follow-up
- show pending follow-ups
- create reminder tasks or internal flags

#### Backend
- message event ingestion
- thread query service
- timeline assembly
- event dedupe logic

#### Worker
- sync inbox or thread metadata
- reconcile missing provider events
- event processing queue

### Deferred
- advanced click tracking
- native unified inbox experience beyond provider-linked history
- reply categorization AI

### Exit criteria

- sent messages have visible lifecycle states
- thread history is accessible
- replies are reflected correctly
- follow-up logic respects responses

## 14. Phase 10: Applications and CRM Workflow

### Goal

Track applications and connect them to resumes, jobs, and outreach history.

### User outcome

A user can manage job applications and see both direct applications and outbound activity in one workflow.

### Scope

#### Application tracking
- save job
- mark applied
- set stage
- update status
- attach notes
- store applied date
- store resume version used

#### UI
- applications list page
- stage filters
- status filters
- detail drawer or page
- timeline of application events
- linkage to outreach and job detail

#### Backend
- application CRUD service
- stage transition validation
- event logging
- status summary queries

#### Analytics
- applications by stage
- applications by resume version
- interviews scheduled
- offer and rejection visibility

### Deferred
- interview calendar sync
- external ATS import
- collaborative coaching workflows

### Exit criteria

- applications can be tracked cleanly
- application history is visible
- resume version used for application is preserved
- application and outreach workflows feel connected

## 15. Phase 11: Analytics and Reporting

### Goal

Give users meaningful visibility into what is working in their job search.

### User outcome

A user can see response rate, open rate, campaign outcomes, and resume effectiveness over time.

### Scope

#### Dashboard
- resumes uploaded
- matched jobs
- contacts discovered
- drafts generated
- messages sent
- reply rate
- open rate
- interviews booked

#### Analytics pages
- campaign performance
- template performance
- resume version performance
- contact type performance
- timeline metrics by day or week

#### Metrics computation
- derive metrics from event tables
- use daily summary tables if needed for performance
- allow date filtering

#### UI
- charts
- comparison cards
- trend lines
- conversion funnel blocks
- export placeholder if needed

#### Backend
- analytics query services
- summary builders
- date range filtering
- performance aggregation

#### Worker
- daily metric aggregation
- campaign metric rollups
- recomputation support

### Deferred
- advanced AI optimization recommendations
- cohort analysis
- benchmarking against aggregated anonymized users

### Exit criteria

- dashboard is meaningful
- analytics screens load reliably
- users can compare performance across templates, campaigns, and resume versions

## 16. Phase 12: LinkedIn Assist Experience

### Goal

Add a safe and useful LinkedIn workflow without building risky full automation.

### User outcome

A user can generate LinkedIn connection notes and follow-up messages and track the status manually.

### Scope

#### Features
- generate LinkedIn connection note
- generate LinkedIn follow-up message
- copy-to-clipboard flow
- mark invite sent
- mark accepted
- mark replied

#### UI
- LinkedIn action block on contact cards
- manual workflow status tracking
- message preview and copy controls

#### Backend
- store generated LinkedIn drafts
- store manual status updates
- track channel-specific performance later

### Deferred
- direct LinkedIn login automation
- browser bot behavior
- full invite automation

### Exit criteria

- user can generate and manage LinkedIn-ready text
- manual status tracking exists
- feature adds value without platform risk

## 17. Phase 13: Production Hardening

### Goal

Prepare the platform for beta and real user load.

### User outcome

The product becomes stable, secure, observable, and operationally safe for external users.

### Scope

#### Security
- rate limiting
- input hardening
- file validation hardening
- encryption review
- permission checks audit
- webhook verification
- secure token refresh handling

#### Reliability
- retry policies
- dead letter queue behavior
- idempotency checks
- stuck job visibility
- provider failure handling

#### Observability
- structured logs
- error monitoring
- job monitoring
- slow query visibility
- operational alerts

#### Performance
- query optimization
- DB indexes review
- pagination enforcement
- cache where appropriate
- lazy loading for heavy screens

#### UX polish
- skeleton states
- empty states
- error banners
- toasts
- smoother transitions
- responsive layout improvements

#### QA and testing
- smoke tests
- integration tests for critical flows
- auth coverage
- send flow testing
- migration safety checks

### Exit criteria

- product is beta-ready
- core flows are stable
- error visibility exists
- security basics are in place
- performance is acceptable

## 18. Phase 14: Scale Readiness

### Goal

Prepare the architecture and operations for growth toward large active usage.

### User outcome

Not directly user-visible, but the platform can handle growth without major rewrites.

### Scope

#### Infrastructure
- separate web and worker scaling
- managed DB and Redis
- backup policies
- environment promotion discipline
- secret management hardening

#### Data
- query analysis
- read-heavy optimization
- summary table strategy
- archival strategy for old events if needed

#### Queues
- separate worker pools by workload type
- queue priority tuning
- high-cost job controls
- concurrency limits

#### Monitoring
- queue depth dashboards
- provider failure rate dashboards
- auth funnel monitoring
- onboarding funnel monitoring
- campaign send failure dashboards

#### Engineering workflow
- CI checks
- migration review process
- release tagging
- rollback playbooks
- incident response basics

### Exit criteria

- core services can scale independently
- bottlenecks are visible
- operational maturity improves
- codebase remains maintainable

## 19. Suggested Build Order for Cursor

Cursor should not be asked to build the entire app in one request.

Use a document-driven execution style.

Recommended order:

1. repo and foundation setup
2. auth pages and protected layout
3. profile forms and settings
4. resume list, upload UI, version detail
5. resume parsing worker and persistence
6. jobs list and match service
7. job detail and fit explanation panel
8. contact discovery flow
9. template library and draft generation
10. Gmail integration and send flow
11. messages list and event timeline
12. applications CRM
13. analytics dashboard
14. hardening and polish

## 20. Cursor Execution Pattern

For every build slice, prompt Cursor with:

- exact objective
- exact files to create or update
- required types and services
- validation requirements
- UI expectations
- explicit non-goals
- output summary requirement

Example structure:

- build one feature end to end
- include schema updates if needed
- include service layer
- include UI
- include loading and error states
- include typed inputs and outputs
- do not add unrelated abstractions

## 21. Phase-by-Phase Milestone Summary

### Milestone 1
Foundation complete

### Milestone 2
Auth and profile complete

### Milestone 3
Resume workflows complete

### Milestone 4
Jobs and matching complete

### Milestone 5
Contacts and enrichment complete

### Milestone 6
Templates and drafts complete

### Milestone 7
Campaign sending complete

### Milestone 8
Message tracking and applications complete

### Milestone 9
Analytics complete

### Milestone 10
Production hardening complete

## 22. Suggested MVP Cut Line

If scope must be reduced, the MVP should stop at:

- auth
- profile
- resume upload and parsing
- job matching
- basic contact discovery
- templates
- AI draft generation
- Gmail integration
- manual send
- message tracking
- basic analytics

This is enough to test real product demand.

## 23. Post-MVP Expansion

After MVP validation, prioritize:

- stronger contact enrichment
- multi-provider job ingestion
- smarter follow-up logic
- better analytics
- LinkedIn assist improvements
- resume optimization suggestions
- mobile app
- team and coach workflows

## 24. Build Success Criteria

The build is successful when:

- the codebase remains clean and modular
- the app feels premium and cohesive
- resume history is preserved correctly
- job matching and contact discovery are useful
- sending is safe and traceable
- analytics help users improve outcomes
- the product can grow without requiring a rewrite

## 25. Summary

This build plan is designed to turn Job Outbound OS into a polished, scalable SaaS by building in deliberate stages.

The most important implementation rule is this:

Do not let speed from AI coding tools create architectural mess.

Every phase should end in a stable, understandable, shippable state before moving to the next.