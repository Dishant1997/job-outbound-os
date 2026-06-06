# SYSTEM_ARCHITECTURE.md

## 1. Purpose

This document defines the technical architecture for Job Outbound OS.

The goal is to build a clean, scalable, secure SaaS platform that starts as a web application and is structured to support a future mobile app without requiring major rewrites.

The system must support:

- modern SaaS authentication and user management
- resume upload, parsing, and versioning
- job ingestion and scoring
- contact discovery and enrichment
- template generation and outreach workflows
- email integration and sending
- reporting and analytics
- future mobile support
- safe scaling to large concurrent usage

This architecture is designed for a product that can eventually support more than 100,000 users and high background job volume while remaining maintainable for a small engineering team.

## 2. Architecture Goals

The system should be designed around the following goals:

- clean separation of concerns
- fast product iteration
- modular code organization
- strong domain boundaries
- async processing for heavy work
- security first handling of credentials and tokens
- web first but mobile ready
- observability and operational clarity
- horizontal scalability

## 3. High Level Architecture

The platform will be built as a modular monorepo with distinct application and package boundaries.

Primary layers:

- presentation layer
- application layer
- domain layer
- infrastructure layer
- background processing layer

At a system level, the platform consists of:

- web app
- backend API layer
- worker service
- relational database
- cache and queue store
- object storage
- external integrations
- analytics and observability services

## 4. Monorepo Structure

The recommended monorepo structure is:

```txt
job-outbound-os/
  apps/
    web/
    worker/
    mobile/                  # future
  packages/
    ui/
    types/
    config/
    db/
    auth/
    core/
    integrations/
    prompts/
    validation/
  docs/
  prisma/
  scripts/

---------------------------------------------------

apps/web

Contains the Next.js web application.

Responsibilities:
	•	routing
	•	layouts
	•	pages
	•	server actions
	•	feature UIs
	•	authenticated user experience

apps/worker

Contains background job processors.

Responsibilities:
	•	resume parsing jobs
	•	job ingestion jobs
	•	job scoring jobs
	•	contact discovery jobs
	•	enrichment jobs
	•	email sync jobs
	•	analytics recomputation

apps/mobile

Future Expo React Native app.

Responsibilities:
	•	mobile UX
	•	use shared API contracts and shared types
	•	reuse domain logic where appropriate

packages/ui

Shared UI primitives and reusable components.

packages/types

Shared TypeScript types and DTOs.

packages/config

Shared constants, route maps, config utilities.

packages/db

Prisma schema, DB client, migrations.

packages/auth

Auth utilities, session helpers, guards, permission helpers.

packages/core

Business logic and domain services.

packages/integrations

Third party provider clients and adapters.

packages/prompts

AI prompt definitions and prompt versioning.

packages/validation

Zod schemas, shared request and response validation.

5. Application Architecture

The product should follow a layered application design.

Presentation Layer

Implemented in the web app.

Responsibilities:
	•	page rendering
	•	layout composition
	•	component composition
	•	form state
	•	user interaction handling
	•	display of API responses and loading states

Examples:
	•	dashboard page
	•	resume upload screen
	•	jobs list view
	•	job detail screen
	•	campaign builder
	•	analytics dashboard

Application Layer

Implements use cases and orchestration.

Responsibilities:
	•	coordinate domain services
	•	enforce workflow rules
	•	handle app specific actions
	•	manage transactions where needed

Examples:
	•	create user profile
	•	upload resume
	•	mark resume as primary
	•	generate job matches
	•	discover contacts for job
	•	generate email draft
	•	schedule send
	•	sync message thread

Domain Layer

Encapsulates core entities and business rules.

Responsibilities:
	•	define core models
	•	define status transitions
	•	define scoring rules
	•	define campaign rules
	•	define resume version selection logic
	•	define reporting metrics logic

Core domains:
	•	user and profile
	•	resume and resume versions
	•	jobs and job matches
	•	contacts and enrichment
	•	templates and messaging
	•	campaigns and sending
	•	applications and tracking

Infrastructure Layer

Handles persistence and external dependencies.

Responsibilities:
	•	database access
	•	object storage
	•	cache
	•	queue connection
	•	API clients
	•	email provider integration
	•	scraping provider integration
	•	analytics provider integration

6. Frontend Architecture

The web app should be built with Next.js App Router and TypeScript.

Recommended structure inside apps/web/src:

src/
  app/
  components/
  features/
  lib/
  hooks/
  styles/

app

Contains routes, layouts, and page-level server components.

components

Contains shared app-level UI components.

Examples:
	•	sidebar
	•	topbar
	•	cards
	•	tables
	•	modals
	•	drawers
	•	badges
	•	form wrappers

features

Contains feature-specific UI and logic.

Examples:
	•	features/auth
	•	features/profile
	•	features/resumes
	•	features/jobs
	•	features/contacts
	•	features/templates
	•	features/campaigns
	•	features/inbox
	•	features/analytics
	•	features/settings

lib

Contains web-specific utility functions and thin service clients.

hooks

Contains reusable React hooks.

styles

Contains styling utilities and global CSS.

7. Backend Architecture

The product should begin with a Next.js full stack approach and a dedicated worker service.

This gives speed for MVP and room to scale later.

API Strategy

The web app will expose API routes and server actions for application workflows.

Recommended patterns:
	•	server components for read-heavy pages
	•	server actions for simple authenticated actions
	•	route handlers for external callbacks, webhooks, and integration APIs

Why This Approach

Benefits:
	•	fewer moving parts early
	•	fast iteration
	•	good developer velocity
	•	smooth integration with auth and UI
	•	easy migration later to more explicit service boundaries if needed

8. Background Worker Architecture

Heavy or long-running work must never block web requests.

A dedicated worker service will process asynchronous jobs.

Recommended stack:
	•	BullMQ
	•	Redis

Job categories

Resume jobs
	•	extract text from uploaded files
	•	parse resume with AI
	•	store structured representation
	•	generate embeddings

Job ingestion jobs
	•	fetch jobs from sources
	•	normalize jobs
	•	deduplicate jobs
	•	store jobs

Job scoring jobs
	•	compute semantic match
	•	compute rules-based score
	•	compute outreach opportunity score
	•	write job matches

Contact discovery jobs
	•	identify likely recruiter
	•	identify hiring manager
	•	identify other relevant contacts
	•	score contacts

Enrichment jobs
	•	fetch contact context
	•	fetch company context
	•	fetch recent company news or metadata
	•	update enrichment cache

Messaging jobs
	•	generate draft content
	•	send email
	•	schedule follow-up
	•	sync provider thread state

Reporting jobs
	•	recompute campaign metrics
	•	recompute dashboard summaries
	•	aggregate response and open rate data

Worker design principles
	•	each job must be idempotent
	•	every retry must be safe
	•	failures must be logged with enough metadata
	•	expensive jobs should be broken into smaller stages where possible

9. Database Architecture

Primary database:
	•	PostgreSQL

ORM:
	•	Prisma

The database is the source of truth for all platform state.

Core data areas
	•	users and auth metadata
	•	profiles and preferences
	•	resumes and resume versions
	•	jobs and job matches
	•	contacts and enrichment
	•	templates and messages
	•	campaigns and events
	•	applications and statuses
	•	integrations and encrypted tokens
	•	audit logs

Database principles
	•	use relational modeling for consistency
	•	prefer normalized data with selective denormalization where needed
	•	add indexes for high-frequency reads
	•	separate append-only event data from current state tables where useful
	•	support auditability for critical actions

Read and write patterns

Expected reads:
	•	dashboard summaries
	•	paginated jobs
	•	resume history
	•	campaign views
	•	message threads
	•	analytics filters

Expected writes:
	•	user profile updates
	•	resume uploads
	•	job imports
	•	contact discovery results
	•	message sends
	•	webhook event writes
	•	application status changes

10. Caching and Queue Store

Redis is used for:
	•	background job queues
	•	lightweight caching
	•	rate limiting
	•	dedupe locks
	•	distributed coordination where required

Cache use cases
	•	recent dashboard summaries
	•	provider rate limit state
	•	expensive enrichment responses
	•	temporary progress states
	•	job deduplication keys

Queue use cases
	•	async orchestration
	•	retry handling
	•	delayed jobs
	•	scheduled sending
	•	webhook follow-up processing

11. File and Object Storage

Object storage will be used for uploaded assets.

Recommended options:
	•	S3 compatible storage
	•	Supabase Storage as early option
	•	cloud bucket depending on deployment provider

Stored objects include:
	•	resume files
	•	generated exports
	•	optional user assets later

Storage principles
	•	never trust client file metadata
	•	scan file type and size
	•	store immutable file references
	•	keep metadata in PostgreSQL
	•	avoid storing large binary data directly in DB

12. Authentication and Authorization

Recommended initial auth approach:
	•	Clerk or Supabase Auth

The auth provider should handle:
	•	sign up
	•	sign in
	•	email verification
	•	password reset
	•	session management

Application side still needs:
	•	user profile management
	•	integration permissions
	•	role checks
	•	ownership checks

Roles

Initial roles:
	•	user
	•	admin

Authorization rules

Users can only access:
	•	their own profile
	•	their own resumes
	•	their own campaigns
	•	their own messages
	•	their own integrations
	•	their own application records

Admins can access:
	•	internal dashboards
	•	support tooling later
	•	system health views later

13. Domain Modules

The platform should be split into domain modules.

User Module

Responsibilities:
	•	account metadata
	•	onboarding status
	•	user preferences
	•	role and feature eligibility

Profile Module

Responsibilities:
	•	target role preferences
	•	target locations
	•	salary range
	•	work authorization
	•	tone preferences
	•	public links

Resume Module

Responsibilities:
	•	file upload metadata
	•	parsed structure
	•	versioning
	•	primary resume logic
	•	resume usage tracking

Job Module

Responsibilities:
	•	imported job records
	•	normalization
	•	deduplication
	•	job source metadata
	•	job detail storage

Job Match Module

Responsibilities:
	•	fit scoring
	•	explanations
	•	gaps analysis
	•	ranking by score
	•	resume-to-job relationship

Contact Module

Responsibilities:
	•	company contacts
	•	source tracking
	•	confidence scoring
	•	contact role classification
	•	public profile metadata

Enrichment Module

Responsibilities:
	•	company context
	•	contact context
	•	public signals
	•	freshness tracking
	•	enrichment confidence

Template Module

Responsibilities:
	•	prebuilt templates
	•	custom templates
	•	variables
	•	prompt-linked generation modes
	•	saved drafts

Messaging Module

Responsibilities:
	•	message drafts
	•	provider send records
	•	thread identifiers
	•	status tracking
	•	follow-up state

Campaign Module

Responsibilities:
	•	grouping sends
	•	scheduling
	•	target selection
	•	campaign metrics
	•	pause and resume rules

Application Module

Responsibilities:
	•	applied state tracking
	•	outreach linked to application
	•	stage transitions
	•	interview tracking
	•	offer and rejection state

Integration Module

Responsibilities:
	•	Gmail connection
	•	provider token state
	•	provider configuration
	•	disconnect and reconnect flows
	•	token refresh

Analytics Module

Responsibilities:
	•	dashboard metrics
	•	campaign performance
	•	resume performance
	•	template performance
	•	contact response metrics

14. External Integration Architecture

All external services must be isolated behind adapter interfaces.

The platform should never couple business logic directly to a provider SDK.

Integration categories

Email Providers
Examples:
	•	Gmail API
	•	SMTP provider fallback

Job Sources
Examples:
	•	APIs
	•	scraping providers
	•	curated ingest pipelines

Contact Discovery and Enrichment
Examples:
	•	scraping provider
	•	email finder
	•	contact enrichment service
	•	public profile processing

AI Providers
Examples:
	•	OpenAI
	•	Anthropic

Analytics and Monitoring
Examples:
	•	PostHog
	•	Sentry
	•	structured log sinks

Adapter design principle

Each provider should implement interfaces such as:
interface EmailProvider
interface JobSourceProvider
interface ContactProvider
interface AIProvider
interface AnalyticsProvider

  This allows:
	•	provider swapping
	•	testing
	•	failure isolation
	•	easier future scaling

15. AI Architecture

AI usage should be modular and versioned.

The system should not scatter prompt strings throughout the codebase.

Prompt definitions should live in packages/prompts.

Main AI workflows

Resume parsing
Extract:
	•	roles
	•	skills
	•	industries
	•	seniority
	•	achievements
	•	structured experience

Job summarization
Extract:
	•	must-have skills
	•	responsibilities
	•	seniority
	•	hidden expectations
	•	opportunity summary

Match explanation
Generate:
	•	why job fits
	•	where gaps exist
	•	whether outreach is recommended
	•	which resume version is strongest

Outreach generation
Generate:
	•	subject line
	•	initial cold email
	•	follow-up variants
	•	LinkedIn connection note
	•	LinkedIn follow-up note

Analytics insight generation
Generate:
	•	suggestions for improving response rate
	•	winning tone patterns
	•	best resume version patterns

AI design principles
	•	prompts versioned
	•	outputs validated
	•	fallback behavior defined
	•	unsafe or empty outputs handled gracefully
	•	expensive generation done asynchronously where appropriate

16. API Design Principles

The application should expose a clean internal API surface.

Recommended styles:
	•	server actions for simple authenticated mutations
	•	route handlers for external callbacks and integration endpoints
	•	typed request and response validation using Zod

API design principles
	•	every input validated
	•	every response typed
	•	no direct DB access from arbitrary UI code
	•	separate read models and write actions where useful
	•	use pagination for list endpoints
	•	use filters and search in a structured way

Core API areas
	•	auth and onboarding
	•	profile
	•	resumes
	•	jobs
	•	contacts
	•	templates
	•	campaigns
	•	messages
	•	applications
	•	analytics
	•	integrations

17. Messaging and Email Flow

Messaging should follow a staged architecture.

Draft creation

A draft is created from:
	•	selected resume version
	•	selected job
	•	selected contact
	•	selected template or AI generation mode

Review phase

The user reviews and edits the draft before sending.

Send phase

The system sends via connected provider and stores:
	•	provider message id
	•	thread id if available
	•	send timestamp
	•	channel
	•	template version
	•	prompt version
	•	resume version used

Event sync phase

Provider events update:
	•	sent
	•	opened
	•	replied
	•	bounced
	•	follow-up complete

Key rules
	•	no duplicate send for same intended operation
	•	sending must be idempotent
	•	a reply must automatically prevent unnecessary follow-ups
	•	audit trail must exist for all sends

18. LinkedIn Strategy

For MVP, LinkedIn support should remain semi-manual.

Supported initially:
	•	generate connection request note
	•	generate DM follow-up text
	•	copy-to-clipboard workflow
	•	manual tracking of status

Avoid in MVP:
	•	direct raw password storage
	•	aggressive automation
	•	fragile scraping dependencies tied to the user experience

This protects product quality and reduces platform risk.

19. Resume Version Tracking Architecture

Resume versioning is a critical product feature and must be built into the architecture from the start.

Every send or application should be linked to:
	•	resume id
	•	resume version id
	•	timestamp of version use

This enables:
	•	performance comparison by resume version
	•	job-specific resume optimization
	•	auditability of what was sent for each target

The system should never overwrite historical resume data in a way that loses prior context.

20. Reporting and Analytics Architecture

Analytics should combine current-state summaries and event-level history.

Current-state reporting

Examples:
	•	current response rate
	•	open rate by campaign
	•	jobs in each pipeline stage
	•	active follow-ups due

Event-level reporting

Examples:
	•	message opened
	•	message replied
	•	application advanced
	•	resume version selected
	•	template used
	•	campaign launched

Recommended design

Use:
	•	operational tables for live app state
	•	event log tables for analytics reconstruction
	•	optional analytics provider for product behavior tracking

21. Observability and Monitoring

The platform must be observable from early stages.

Logging

Use structured logs with:
	•	request context
	•	job id
	•	user id where appropriate
	•	provider name
	•	error code
	•	retry count

Error Monitoring

Capture:
	•	uncaught exceptions
	•	route failures
	•	worker failures
	•	provider integration failures

Job Monitoring

Track:
	•	queue latency
	•	failed jobs
	•	retry counts
	•	stuck jobs
	•	provider timeout rates

Product Analytics

Track:
	•	signups
	•	onboarding completion
	•	first resume upload
	•	first job match viewed
	•	first outreach generated
	•	first message sent

22. Scalability Strategy

The system must scale in stages.

Stage 1

Single web deployment
Single worker deployment
Single PostgreSQL instance
Single Redis instance

Good for:
	•	MVP
	•	early beta
	•	small to moderate load

Stage 2

Separate autoscaled web and worker services
Managed PostgreSQL
Managed Redis
CDN for static assets
Read optimization and indexing improvements

Good for:
	•	growth phase
	•	heavier async load
	•	larger job import and messaging volumes

Stage 3

Multiple worker pools by workload type
Dedicated queue partitions
Read replicas
More explicit service boundaries if justified
Improved analytics and reporting pipelines

Good for:
	•	large user base
	•	heavy integration traffic
	•	high messaging and enrichment load

Scalability principles
	•	keep web requests short
	•	move heavy work to queues
	•	partition workloads by type when needed
	•	optimize DB indexes based on actual read patterns
	•	use pagination and incremental loading everywhere

23. Security Architecture

Security is critical because the product handles:
	•	user credentials
	•	email integrations
	•	personal resumes
	•	job search strategy data
	•	message history

Security requirements
	•	encrypted secrets at rest
	•	HTTPS everywhere
	•	secure cookie or token handling
	•	CSRF safe flows where relevant
	•	validated file uploads
	•	provider webhook verification
	•	rate limiting on auth and send actions
	•	audit trail for credential and integration changes

Sensitive data handling

Must protect:
	•	OAuth tokens
	•	SMTP credentials
	•	app passwords
	•	resume files
	•	contact enrichment results where sensitive
	•	personal outreach history

Secret storage

Prefer:
	•	encrypted secrets in DB using strong application-level encryption for stored integration tokens
	•	environment variable based server secrets
	•	rotation support

24. Reliability and Failure Handling

The system must assume external providers fail sometimes.

Failure scenarios
	•	email provider timeout
	•	scraping provider returns incomplete data
	•	enrichment provider rate limits
	•	AI provider returns malformed output
	•	file parsing fails
	•	webhook delivery is duplicated
	•	worker restarts mid-job

Reliability strategies
	•	retries with backoff
	•	dead letter handling for repeated failures
	•	idempotency keys for sends
	•	partial state recovery
	•	explicit status states on long-running processes
	•	fallback messaging to the user when enrichment is incomplete

25. Deployment Architecture

Recommended early deployment model:

Web App
	•	Vercel or equivalent platform for Next.js

Worker
	•	Railway, Render, Fly.io, or container platform

Database
	•	managed PostgreSQL

Redis
	•	managed Redis

Object Storage
	•	S3 or equivalent

Monitoring
	•	Sentry
	•	PostHog
	•	provider-specific infrastructure monitoring

Deployment principles
	•	separate environments for local, staging, production
	•	database migrations managed through CI or controlled deploy workflow
	•	secrets managed through provider secret manager
	•	rollback aware release process

26. Future Mobile Readiness

The system must be ready for a future mobile app.

Mobile readiness principles
	•	business logic must not live only in web pages
	•	shared types live in packages
	•	validation logic reusable
	•	auth model compatible with mobile
	•	API contracts reusable across clients
	•	workflows modeled independent of web-only UI assumptions

This allows the future mobile app to consume the same domain and API layer cleanly.

27. Recommended Initial Tech Stack

Frontend
	•	Next.js
	•	TypeScript
	•	Tailwind
	•	shadcn/ui

Backend
	•	Next.js route handlers and server actions
	•	Prisma
	•	PostgreSQL

Worker and Queue
	•	BullMQ
	•	Redis

Storage
	•	S3 compatible object storage or Supabase Storage

Auth
	•	Clerk or Supabase Auth

AI
	•	OpenAI or Anthropic

Observability
	•	Sentry
	•	PostHog

This stack is practical, widely supported, and strong for AI-assisted development using Cursor.

28. Architectural Principles

The system should always follow these principles:
	•	keep UI concerns separate from business logic
	•	isolate provider integrations behind adapters
	•	version prompts and templates
	•	model long-running work as jobs
	•	make sending and webhook processing idempotent
	•	never lose resume version history
	•	treat analytics as a first-class capability
	•	prefer safe semi-automation over risky full automation
	•	optimize for maintainability and product quality over premature complexity

29. Summary

Job Outbound OS should be built as a modular SaaS platform with:
	•	Next.js web application
	•	dedicated worker service
	•	PostgreSQL as system of record
	•	Redis for queues and caching
	•	adapter-based integrations
	•	AI as a versioned service layer
	•	resume-aware and outreach-aware domain modeling
	•	secure credential handling
	•	mobile-ready shared architecture

This architecture gives a strong path from MVP to scale without forcing early overengineering.
