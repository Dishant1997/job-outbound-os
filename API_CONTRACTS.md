# API_CONTRACTS.md

## 1. Purpose

This document defines the API contracts for Job Outbound OS.

The goal is to create a clean, typed, secure, and scalable application API surface that supports:

- authenticated SaaS workflows
- modular feature development
- strong request and response consistency
- future mobile compatibility
- safe integration with external providers
- predictable behavior for Cursor-generated code

This document is the source of truth for:

- route groups
- request and response formats
- auth requirements
- pagination and filtering rules
- server action boundaries
- integration endpoints
- webhook conventions
- error shape standards

## 2. API Design Principles

The API must follow these principles:

- all inputs are validated
- all responses are typed
- all authenticated routes require ownership checks
- APIs must be easy to consume from web and future mobile clients
- list endpoints must support pagination
- filterable endpoints must use structured query parameters
- heavy or asynchronous operations should return job or status information instead of blocking
- external integrations must be isolated behind internal application routes
- error responses must be consistent across the platform

## 3. API Surface Overview

The product API should be organized into these route groups:

- auth and session
- account and profile
- resumes
- jobs
- job matches
- contacts
- templates
- drafts
- campaigns
- messages
- applications
- analytics
- integrations
- webhooks
- internal operational endpoints if needed later

Recommended route prefix:

`/api`

Examples:

- `/api/profile`
- `/api/resumes`
- `/api/jobs`
- `/api/campaigns`
- `/api/integrations/gmail/connect`

## 4. API Styles by Use Case

The system should use a mix of server actions and route handlers.

### Server Actions

Use server actions for:

- authenticated UI mutations
- simple forms
- profile updates
- template create or update
- campaign draft save
- manual status changes
- local dashboard actions

Good candidates:
- update profile
- create template
- archive resume
- set primary resume
- mark application stage

### Route Handlers

Use route handlers for:

- list and detail fetching when API semantics are useful
- mobile-ready endpoints
- external callbacks
- webhook ingestion
- integration connect and sync flows
- background-job-triggered endpoints
- file upload initiation if needed

Good candidates:
- get jobs
- get job detail
- get contacts for job
- get analytics summary
- Gmail callback
- provider webhooks

### Rule

If the operation must be shared across multiple clients or integrations, prefer a route handler.
If the operation is tightly coupled to one authenticated web form and simple to execute, a server action is acceptable.

## 5. Authentication Requirements

## 5.1 Auth Model

All non-public routes require an authenticated user session unless explicitly documented otherwise.

Authentication is required for:

- profile access
- resumes
- jobs and matches
- contacts
- templates
- drafts
- campaigns
- messages
- applications
- analytics
- integrations

Public endpoints are limited to:

- auth provider redirects
- selected webhook callbacks
- future marketing site endpoints if any

## 5.2 Ownership Requirements

Authenticated endpoints must enforce ownership.

Examples:

- user may only access their own profile
- user may only read or mutate their own resumes
- user may only access their own campaigns
- user may only access their own messages
- user may only access their own applications
- user may only access their own integration accounts

Shared or global entities such as `Job` may be visible to many users, but user-specific relationships such as `JobMatch` must still be filtered by user ownership.

## 5.3 Authorization Roles

Initial roles:

- USER
- ADMIN

Most endpoints are USER-scoped.
Admin-only endpoints should not be included in MVP unless operationally necessary.

## 6. Standard Request and Response Conventions

## 6.1 Content Type

Default request and response content type:

`application/json`

Exceptions:
- file upload endpoints
- webhook payloads
- provider callback query params

## 6.2 Success Response Format

Recommended success response shape:

```json
{
  "success": true,
  "data": {},
  "meta": {}
}

## 6.3 Error Response Format

All API errors should follow a consistent structure.

Example:

{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "One or more fields are invalid.",
    "details": {
      "fieldErrors": {
        "email": ["Email is required"]
      }
    }
  }
}

Required error fields:
- code
- message

Optional error fields:
- details
- requestId
- retryable

## 6.4 Common Error Codes

Recommended error codes:
- UNAUTHORIZED
- FORBIDDEN
- NOT_FOUND
- VALIDATION_ERROR
- CONFLICT
- RATE_LIMITED
- PROVIDER_ERROR
- INTEGRATION_REQUIRED
- ASYNC_PROCESSING
- INTERNAL_ERROR

## 7. Pagination Rules

All list endpoints that can grow meaningfully must support pagination.

### 7.1 Pagination Format

Recommended query params:
- page
- pageSize

Example:
`/api/jobs?page=1&pageSize=20`

Default behavior:
- page = 1
- pageSize = 20

Maximum page size:
- 100

### 7.2 Paginated Response Shape

Example:

{
  "success": true,
  "data": [],
  "meta": {
    "page": 1,
    "pageSize": 20,
    "totalItems": 248,
    "totalPages": 13
  }
}

### 7.3 Cursor-Based Pagination

Cursor pagination may be added later for very large event tables or inbox views.

For MVP, page-based pagination is acceptable for most resources.

## 8. Filtering and Sorting Rules

Filterable endpoints should use structured query params.

### 8.1 Common Query Params

Examples:
- search
- status
- stage
- channel
- source
- sortBy
- sortOrder
- fromDate
- toDate

Example:
`/api/jobs?status=ACTIVE&sortBy=finalScore&sortOrder=desc&page=1&pageSize=20`

### 8.2 Array Filters

Use comma-separated values consistently.

Example:
`/api/jobs?status=NEW,SAVED&remoteType=REMOTE,HYBRID`

The backend should normalize and validate these values.

### 8.3 Sort Rules

Allowed params:
- sortBy
- sortOrder

Allowed sortOrder values:
- asc
- desc

Each endpoint should define allowed sort fields explicitly.

## 9. Route Groups

## 9.1 Auth and Session

These are mostly handled by the auth provider, but the application may expose supporting endpoints.

### GET /api/auth/me

Purpose:
Returns the authenticated user summary and app-level user info.

Response data:
- user id
- email
- name
- role
- onboarding status

### POST /api/auth/logout

Purpose:
Optional if handled by provider SDK, otherwise logs the user out.

Notes:
Actual signup and signin pages may be handled by Clerk or another auth provider.

## 9.2 Profile

### GET /api/profile

Purpose:
Returns the current user's profile.

Response data:
- user
- profile

### PATCH /api/profile

Purpose:
Updates the current user's profile.

Example request body:

{
  "headline": "Senior Backend Engineer",
  "targetRoles": ["Backend Engineer", "Platform Engineer"],
  "targetLocations": ["Toronto", "Remote"],
  "yearsExperience": 6,
  "skillsText": "Java, Spring Boot, Kafka, PostgreSQL",
  "remotePreference": "HYBRID",
  "linkedinUrl": "https://linkedin.com/in/example"
}

Response:
- updated profile

Auth:
- required

Server action suitability:
- yes

## 9.3 Resumes

### GET /api/resumes

Purpose:
Returns the current user's resumes.

Supported query params:
- status
- page
- pageSize

### POST /api/resumes

Purpose:
Creates a new logical resume container.

Example request body:

{
  "title": "Backend Engineering Resume",
  "description": "Resume tailored for backend and platform roles"
}

### GET /api/resumes/:resumeId

Purpose:
Returns one resume and its metadata.

### PATCH /api/resumes/:resumeId

Purpose:
Updates mutable resume-level fields.

Allowed updates:
- title
- description
- isPrimary
- status

### POST /api/resumes/:resumeId/versions

Purpose:
Creates a new resume version after upload metadata has been prepared.

Example request body:

{
  "fileName": "backend_resume_v3.pdf",
  "fileUrl": "https://storage.example.com/...",
  "fileType": "application/pdf",
  "fileSize": 248120
}

Response:
- new resume version
- parsing status

### GET /api/resumes/:resumeId/versions

Purpose:
Returns all versions for a resume.

### GET /api/resumes/versions/:resumeVersionId

Purpose:
Returns one resume version with parsed output and status.

### POST /api/resumes/:resumeId/set-primary

Purpose:
Sets the resume as the primary resume for the user.

### POST /api/resumes/versions/:resumeVersionId/reparse

Purpose:
Triggers re-parse for a version if allowed.

Auth:
- required for all resume endpoints

Notes:
File upload transport may be handled through a separate pre-signed upload flow.

## 9.4 Jobs

### GET /api/jobs

Purpose:
Returns jobs visible to the current user through matching or saved context.

Supported query params:
- search
- status
- recommendation
- remoteType
- sortBy
- sortOrder
- page
- pageSize

### GET /api/jobs/:jobId

Purpose:
Returns job detail plus selected user-specific match context if available.

Response data:
- job
- current user's latest match info
- related application status if any

### POST /api/jobs/refresh

Purpose:
Triggers job ingestion or match refresh for the current user.

Example request body:

{
  "resumeVersionId": "rv_123"
}

Response:
- accepted status
- queued job info

### POST /api/jobs/:jobId/save

Purpose:
Marks a job as saved in the user's workflow.

### POST /api/jobs/:jobId/archive

Purpose:
Archives a job from the user's view.

Auth:
- required

## 9.5 Job Matches

### GET /api/job-matches

Purpose:
Returns the current user's job match records.

Supported query params:
- status
- recommendation
- minScore
- resumeVersionId
- sortBy
- sortOrder
- page
- pageSize

### GET /api/job-matches/:matchId

Purpose:
Returns a specific match record.

### POST /api/job-matches/:matchId/refresh

Purpose:
Recomputes a match or queues recomputation.

Auth:
- required

## 9.6 Contacts

### GET /api/contacts

Purpose:
Returns contacts associated with the current user's accessible workflow context.

Supported query params:
- jobId
- contactType
- confidenceMin
- search
- page
- pageSize

### GET /api/contacts/:contactId

Purpose:
Returns one contact with context enrichment.

### POST /api/jobs/:jobId/discover-contacts

Purpose:
Triggers contact discovery for a job.

Example response:

{
  "success": true,
  "data": {
    "jobId": "job_123",
    "status": "PROCESSING"
  }
}

### POST /api/contacts/:contactId/enrich

Purpose:
Triggers enrichment for a specific contact.

Auth:
- required

Notes:
These operations are asynchronous and should return processing state rather than block for full results.

## 9.7 Templates

### GET /api/templates

Purpose:
Returns system and user templates visible to the current user.

Supported query params:
- category
- channel
- page
- pageSize

### POST /api/templates

Purpose:
Creates a new user template.

Example request body:

{
  "name": "Recruiter Intro",
  "category": "COLD_EMAIL",
  "channel": "EMAIL",
  "subjectTemplate": "Quick introduction regarding {{jobTitle}}",
  "bodyTemplate": "Hi {{firstName}}, I came across the {{jobTitle}} role..."
}

### GET /api/templates/:templateId

Purpose:
Returns one template.

### PATCH /api/templates/:templateId

Purpose:
Updates a template.

### POST /api/templates/:templateId/duplicate

Purpose:
Creates a duplicate of a template.

### POST /api/templates/:templateId/archive

Purpose:
Archives a template.

Auth:
- required for user templates

Server action suitability:
- strong candidate

## 9.8 Drafts

### GET /api/drafts

Purpose:
Returns generated drafts for the current user.

Supported query params:
- channel
- status
- jobId
- contactId
- page
- pageSize

### POST /api/drafts/generate

Purpose:
Generates a draft from job, contact, template, and resume context.

Example request body:

{
  "jobId": "job_123",
  "contactId": "contact_456",
  "templateId": "tpl_789",
  "resumeVersionId": "rv_123",
  "channel": "EMAIL",
  "generationMode": "CONFIDENT"
}

Response:
- generated draft
- prompt version
- metadata

### GET /api/drafts/:draftId

Purpose:
Returns one draft.

### PATCH /api/drafts/:draftId

Purpose:
Updates a generated draft before send.

### DELETE /api/drafts/:draftId

Purpose:
Deletes or discards a draft if allowed.

Auth:
- required

Notes:
Draft generation may be sync or async. If async, return PROCESSING state consistently.

## 9.9 Campaigns

### GET /api/campaigns

Purpose:
Returns the user's campaigns.

Supported query params:
- status
- channel
- page
- pageSize

### POST /api/campaigns

Purpose:
Creates a campaign.

Example request body:

{
  "name": "Backend Roles April",
  "description": "Initial outreach for backend roles",
  "channel": "EMAIL",
  "sendMode": "MANUAL",
  "dailyLimit": 20
}

### GET /api/campaigns/:campaignId

Purpose:
Returns campaign detail, target summary, and stats.

### PATCH /api/campaigns/:campaignId

Purpose:
Updates campaign fields.

Allowed updates:
- name
- description
- status
- dailyLimit

### POST /api/campaigns/:campaignId/targets

Purpose:
Adds targets to the campaign.

Example request body:

{
  "targets": [
    {
      "jobId": "job_123",
      "contactId": "contact_456",
      "resumeVersionId": "rv_123",
      "templateId": "tpl_789"
    }
  ]
}

### GET /api/campaigns/:campaignId/targets

Purpose:
Returns campaign targets.

### PATCH /api/campaigns/:campaignId/targets/:targetId

Purpose:
Updates a campaign target.

### POST /api/campaigns/:campaignId/start

Purpose:
Starts the campaign.

### POST /api/campaigns/:campaignId/pause

Purpose:
Pauses the campaign.

### POST /api/campaigns/:campaignId/complete

Purpose:
Marks the campaign completed if appropriate.

Auth:
- required

## 9.10 Messages

### GET /api/messages

Purpose:
Returns the user's messages.

Supported query params:
- campaignId
- jobId
- contactId
- channel
- status
- fromDate
- toDate
- page
- pageSize

### GET /api/messages/:messageId

Purpose:
Returns one message and message timeline.

### POST /api/messages/send

Purpose:
Sends a message or sends from a draft.

Example request body using a draft:

{
  "draftId": "draft_123",
  "campaignId": "camp_123"
}

Alternative explicit payload:

{
  "contactId": "contact_456",
  "jobId": "job_123",
  "resumeVersionId": "rv_123",
  "channel": "EMAIL",
  "subject": "Quick note regarding Backend Engineer role",
  "body": "Hi Sarah, ..."
}

### POST /api/messages/:messageId/cancel

Purpose:
Cancels a scheduled message if not already sent.

### GET /api/messages/:messageId/events

Purpose:
Returns message events.

Auth:
- required

Notes:
Send operations must be idempotent.

## 9.11 Applications

### GET /api/applications

Purpose:
Returns the current user's applications.

Supported query params:
- status
- stage
- jobId
- fromDate
- toDate
- page
- pageSize

### POST /api/applications

Purpose:
Creates an application record.

Example request body:

{
  "jobId": "job_123",
  "resumeVersionId": "rv_123",
  "source": "LINKEDIN",
  "status": "APPLIED",
  "stage": "SCREENING",
  "appliedAt": "2026-04-17T15:30:00Z"
}

### GET /api/applications/:applicationId

Purpose:
Returns one application and event timeline.

### PATCH /api/applications/:applicationId

Purpose:
Updates mutable fields.

Allowed updates:
- status
- stage
- notes
- appliedAt

### POST /api/applications/:applicationId/events

Purpose:
Adds an application event.

Auth:
- required

Server action suitability:
- strong candidate

## 9.12 Analytics

### GET /api/analytics/overview

Purpose:
Returns dashboard summary metrics for the current user.

Response data may include:
- total resumes
- total matched jobs
- contacts discovered
- drafts generated
- messages sent
- open rate
- reply rate
- interviews booked

### GET /api/analytics/campaigns

Purpose:
Returns campaign analytics.

Supported query params:
- fromDate
- toDate
- campaignId

### GET /api/analytics/templates

Purpose:
Returns template performance analytics.

### GET /api/analytics/resume-performance

Purpose:
Returns resume and resume version performance.

### GET /api/analytics/message-performance

Purpose:
Returns message performance metrics.

Auth:
- required

## 9.13 Integrations

### GET /api/integrations

Purpose:
Returns the user's integration accounts and statuses.

### GET /api/integrations/gmail/connect

Purpose:
Returns or initiates Gmail OAuth connect flow.

### GET /api/integrations/gmail/callback

Purpose:
OAuth callback route for Gmail integration.

### POST /api/integrations/:integrationId/disconnect

Purpose:
Disconnects an integration.

### POST /api/integrations/:integrationId/refresh

Purpose:
Refreshes integration tokens or sync state if applicable.

### POST /api/integrations/smtp

Purpose:
Optional future route to configure SMTP or app-password-based sending.

Example request body:

{
  "host": "smtp.gmail.com",
  "port": 587,
  "username": "user@example.com",
  "password": "app-password"
}

Auth:
- required except for provider callback route, which must validate callback context securely

## 10. Integration Endpoint Rules

Integration endpoints must:
- never return raw secrets
- never expose provider refresh tokens to the client
- store sensitive data encrypted at rest
- return integration status in a safe form
- validate reconnect and disconnect ownership
- support provider-specific callback verification

Recommended returned fields for integration status:
- id
- provider
- accountLabel
- externalEmail
- status
- expiresAt
- lastSyncedAt

## 11. Webhook Conventions

Webhook routes are public in transport but authenticated by signature or provider verification.

Recommended prefix:
`/api/webhooks`

### POST /api/webhooks/email/events

Purpose:
Processes message delivery, open, bounce, or reply events.

Requirements:
- verify signature or provider authenticity
- deduplicate events using provider event IDs where possible
- log raw metadata carefully
- map provider event to internal MessageEvent
- return 200 quickly after minimal validation and enqueue heavy work

### General Webhook Rules

All webhook handlers must:
- validate signature if provider supports it
- reject malformed payloads
- be idempotent
- acknowledge quickly
- offload heavy processing to worker queues
- log provider event IDs
- handle duplicate deliveries safely

## 12. Async Operation Conventions

Some operations are asynchronous and should not keep the request open.

Examples:
- resume parsing
- job ingestion
- contact discovery
- enrichment
- bulk draft generation
- scheduled sends
- analytics recomputation

Recommended accepted response:

{
  "success": true,
  "data": {
    "status": "PROCESSING",
    "jobId": "queue_job_123"
  }
}

Notes:
If there is no public queue job entity yet, returning status plus relevant entity ID is acceptable.

## 13. Server Action Boundaries

Good candidates for server actions:
- update profile
- create template
- update template
- archive template
- create application
- update application stage
- create campaign
- pause campaign
- set primary resume
- archive resume
- save draft edits

These should stay as route handlers:
- list endpoints
- integration callback endpoints
- webhook endpoints
- async trigger endpoints
- message send endpoints reused by multiple clients
- analytics endpoints
- file upload initiation flows

## 14. Validation Rules

Every endpoint must validate:
- body
- params
- query values

Validation should use shared schemas from `packages/validation`.

Examples:
- enum validation for status filters
- numeric parsing for page and pageSize
- UUID or CUID format checks where appropriate
- date parsing for analytics and application filters
- file metadata validation for resume version creation

Invalid inputs should return:
- 400 for malformed requests
- 422 for semantic validation failure if used consistently
- VALIDATION_ERROR code in the error payload

## 15. HTTP Status Code Conventions

Recommended status codes:
- 200 success for reads and standard mutations
- 201 created
- 202 accepted for async processing
- 400 bad request
- 401 unauthorized
- 403 forbidden
- 404 not found
- 409 conflict
- 422 validation error if used
- 429 rate limited
- 500 internal error
- 502 provider error when upstream dependency fails

## 16. Route Summary by Feature

### Auth and Session
- GET /api/auth/me
- POST /api/auth/logout

### Profile
- GET /api/profile
- PATCH /api/profile

### Resumes
- GET /api/resumes
- POST /api/resumes
- GET /api/resumes/:resumeId
- PATCH /api/resumes/:resumeId
- POST /api/resumes/:resumeId/versions
- GET /api/resumes/:resumeId/versions
- GET /api/resumes/versions/:resumeVersionId
- POST /api/resumes/:resumeId/set-primary
- POST /api/resumes/versions/:resumeVersionId/reparse

### Jobs and Matches
- GET /api/jobs
- GET /api/jobs/:jobId
- POST /api/jobs/refresh
- POST /api/jobs/:jobId/save
- POST /api/jobs/:jobId/archive
- GET /api/job-matches
- GET /api/job-matches/:matchId
- POST /api/job-matches/:matchId/refresh

### Contacts
- GET /api/contacts
- GET /api/contacts/:contactId
- POST /api/jobs/:jobId/discover-contacts
- POST /api/contacts/:contactId/enrich

### Templates and Drafts
- GET /api/templates
- POST /api/templates
- GET /api/templates/:templateId
- PATCH /api/templates/:templateId
- POST /api/templates/:templateId/duplicate
- POST /api/templates/:templateId/archive
- GET /api/drafts
- POST /api/drafts/generate
- GET /api/drafts/:draftId
- PATCH /api/drafts/:draftId
- DELETE /api/drafts/:draftId

### Campaigns
- GET /api/campaigns
- POST /api/campaigns
- GET /api/campaigns/:campaignId
- PATCH /api/campaigns/:campaignId
- POST /api/campaigns/:campaignId/targets
- GET /api/campaigns/:campaignId/targets
- PATCH /api/campaigns/:campaignId/targets/:targetId
- POST /api/campaigns/:campaignId/start
- POST /api/campaigns/:campaignId/pause
- POST /api/campaigns/:campaignId/complete

### Messages
- GET /api/messages
- GET /api/messages/:messageId
- POST /api/messages/send
- POST /api/messages/:messageId/cancel
- GET /api/messages/:messageId/events

### Applications
- GET /api/applications
- POST /api/applications
- GET /api/applications/:applicationId
- PATCH /api/applications/:applicationId
- POST /api/applications/:applicationId/events

### Analytics
- GET /api/analytics/overview
- GET /api/analytics/campaigns
- GET /api/analytics/templates
- GET /api/analytics/resume-performance
- GET /api/analytics/message-performance

### Integrations
- GET /api/integrations
- GET /api/integrations/gmail/connect
- GET /api/integrations/gmail/callback
- POST /api/integrations/:integrationId/disconnect
- POST /api/integrations/:integrationId/refresh
- POST /api/integrations/smtp

### Webhooks
- POST /api/webhooks/email/events

## 17. Example Shared Response Shapes

### Single Resource Response

{
  "success": true,
  "data": {
    "id": "res_123",
    "title": "Backend Resume",
    "isPrimary": true
  }
}

### List Response

{
  "success": true,
  "data": [
    {
      "id": "job_123",
      "title": "Backend Engineer",
      "companyName": "Example Corp"
    }
  ],
  "meta": {
    "page": 1,
    "pageSize": 20,
    "totalItems": 1,
    "totalPages": 1
  }
}

### Async Accepted Response

{
  "success": true,
  "data": {
    "status": "PROCESSING",
    "jobId": "queue_123"
  }
}

### Error Response

{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "You do not have access to this resource."
  }
}

## 18. Notes for Future Mobile Support

All route handlers defined here should remain mobile-safe unless explicitly web-only.

That means:
- do not rely on UI-only assumptions in API contracts
- keep request and response shapes explicit
- keep auth session handling compatible with future mobile auth strategy
- centralize schemas in shared validation package
- do not bury critical business logic only inside server actions

## 19. Summary

The API for Job Outbound OS should be:
- typed
- predictable
- ownership-safe
- integration-ready
- async-aware
- consistent in pagination and error behavior
- suitable for both web and future mobile clients

The most important API rule is this:

Every endpoint should make it obvious what it expects, what it returns, who can call it, and how failures are represented.

