# DB_SCHEMA_SPEC.md

## 1. Purpose

This document defines the database schema specification for Job Outbound OS.

The goal of this schema is to support:

- user authentication and profile management
- resume upload, parsing, and versioning
- job ingestion and job matching
- contact discovery and enrichment
- template creation and message generation
- campaigns, sending, and event tracking
- application tracking and analytics
- secure external integrations
- future scalability and maintainability

This document is the source of truth for designing the Prisma schema and the relational model in PostgreSQL.

## 2. Database Principles

The schema should follow these principles:

- PostgreSQL is the primary system of record
- Prisma is the ORM layer
- all core business entities must have stable primary keys
- timestamps must exist on all important records
- high-value actions must be auditable
- status-driven workflows should use enums
- append-only event tables should be used where historical tracking matters
- resume version history must never be lost
- external provider identifiers must be stored where relevant
- indexes should support common read patterns
- soft delete should be used selectively, not everywhere by default

## 3. ID Strategy

All major entities should use string IDs generated using `cuid()` or `uuid()`.

Recommended default:
- `String @id @default(cuid())`

Reason:
- safe for distributed systems
- good developer ergonomics
- avoids predictable integer sequences

## 4. Timestamp Strategy

Important tables should include:

- `createdAt`
- `updatedAt`

Event tables should include:
- `eventTime`

For immutable historical records, `updatedAt` may be optional if updates are rare or disallowed.

## 5. Multi-Tenancy Strategy

This is a single-tenant-per-user model at the application level.

Every user-owned record must be linked to `userId`, either directly or through ownership chain.

Examples:
- resumes belong to a user
- profiles belong to a user
- campaigns belong to a user
- messages belong to a user
- integrations belong to a user
- applications belong to a user

This supports:
- row-level ownership
- easy authorization checks
- future team support through workspace abstraction if needed

## 6. Core Entity Groups

The schema is divided into these groups:

- identity and account
- profile and preferences
- resume and resume versioning
- jobs and job matching
- contacts and enrichment
- templates and generated content
- campaigns and messaging
- application CRM
- integrations and secrets metadata
- analytics and events
- audit and operational tracking

## 7. Identity and Account Tables

### User

Represents the application user.

Fields:
- id
- email
- name
- imageUrl optional
- role
- onboardingStatus
- isActive
- createdAt
- updatedAt

Relationships:
- one user has one profile
- one user has many resumes
- one user has many campaigns
- one user has many messages
- one user has many applications
- one user has many templates
- one user has many integrations
- one user has many audit logs

Indexes:
- unique on email
- index on role
- index on createdAt

### Profile

Stores user-specific job search preferences and structured metadata.

Fields:
- id
- userId unique
- headline optional
- targetRoles as string array or normalized later
- targetLocations as string array or normalized later
- yearsExperience optional
- skillsText optional
- industries optional
- remotePreference
- workAuthorization optional
- visaStatus optional
- salaryMin optional
- salaryMax optional
- linkedinUrl optional
- portfolioUrl optional
- outreachTonePreference optional
- createdAt
- updatedAt

Relationships:
- belongs to one user

Indexes:
- unique on userId

Notes:
For MVP, arrays and text fields are acceptable. Later normalization is possible if search requirements increase.

## 8. Resume and Resume Versioning Tables

### Resume

Represents a logical resume container owned by the user.

A user may have multiple resumes for different job categories or career tracks.

Fields:
- id
- userId
- title
- description optional
- isPrimary
- status
- createdAt
- updatedAt

Relationships:
- belongs to one user
- has many resumeVersions
- used by jobMatches
- used by campaigns optionally
- used by applications
- used by messages

Indexes:
- index on userId
- index on userId, isPrimary

### ResumeVersion

Represents a specific immutable version of a resume.

Every upload or meaningful edit should create a new version instead of overwriting prior state.

Fields:
- id
- resumeId
- userId
- versionNumber
- fileName
- fileUrl
- fileType
- fileSize optional
- rawText optional
- parsedJson optional
- summary optional
- embeddingRef optional
- parsingStatus
- isActive
- createdAt

Relationships:
- belongs to one resume
- belongs to one user
- referenced by jobMatches
- referenced by applications
- referenced by messages
- referenced by campaignTargets optionally

Indexes:
- unique on resumeId, versionNumber
- index on userId
- index on resumeId
- index on parsingStatus
- index on createdAt

Important rule:
ResumeVersion should be immutable after creation except for safe enrichment fields such as parsing output status if async processing completes later.

### ResumeUsageLog

Optional but recommended for analytics and traceability.

Tracks where a resume version was used.

Fields:
- id
- userId
- resumeId
- resumeVersionId
- usageType
- relatedEntityType
- relatedEntityId
- createdAt

Usage examples:
- application
- message
- campaign
- jobMatch

Indexes:
- index on userId
- index on resumeVersionId
- index on relatedEntityType, relatedEntityId

## 9. Job Data Tables

### Job

Represents a normalized job record from a source.

Fields:
- id
- source
- sourceJobId optional
- sourceUrl
- normalizedHash
- companyName
- companyDomain optional
- title
- location optional
- remoteType
- employmentType optional
- salaryMin optional
- salaryMax optional
- salaryCurrency optional
- descriptionRaw
- descriptionClean optional
- jobSummaryJson optional
- postedAt optional
- discoveredAt
- expiresAt optional
- status
- createdAt
- updatedAt

Relationships:
- has many jobMatches
- has many contacts
- has many applications
- has many campaignTargets
- has many messages

Indexes:
- unique on source, sourceJobId where possible
- unique on normalizedHash where appropriate
- index on companyName
- index on title
- index on postedAt
- index on status
- index on discoveredAt

Notes:
Normalization and deduplication logic should populate `normalizedHash`.

### JobMatch

Represents a job matched against a user and a specific resume version.

Fields:
- id
- userId
- jobId
- resumeId
- resumeVersionId
- semanticScore
- rulesScore
- outreachOpportunityScore
- finalScore
- fitSummary optional
- gapsSummary optional
- recommendation
- status
- matchedAt
- createdAt
- updatedAt

Relationships:
- belongs to one user
- belongs to one job
- belongs to one resume
- belongs to one resumeVersion

Indexes:
- unique on userId, jobId, resumeVersionId
- index on userId, finalScore
- index on userId, status
- index on jobId
- index on matchedAt

Important rule:
A match is tied to a specific resume version so historical fit scoring remains reproducible.

## 10. Contact Discovery Tables

### Contact

Represents a discovered person associated with a company or job.

Fields:
- id
- jobId optional
- companyName
- companyDomain optional
- fullName
- firstName optional
- lastName optional
- title optional
- email optional
- emailVerificationStatus
- linkedinUrl optional
- profileUrl optional
- source
- sourceRef optional
- contactType
- seniorityLevel optional
- relevanceScore optional
- reachabilityScore optional
- confidenceScore
- enrichmentStatus
- createdAt
- updatedAt

Relationships:
- optionally belongs to one job
- has one or many contactContext records
- referenced by messages
- referenced by campaignTargets
- referenced by applications optionally

Indexes:
- index on jobId
- index on companyName
- index on fullName
- index on contactType
- index on confidenceScore
- index on enrichmentStatus

Notes:
A contact may be discovered directly from a job or from a broader company-level search.

### ContactContext

Represents enriched context or supporting metadata about a contact.

Fields:
- id
- contactId
- summary optional
- currentRole optional
- professionalBackground optional
- publicSignalsJson optional
- sharedContextJson optional
- companyContextJson optional
- freshnessScore optional
- source
- fetchedAt
- createdAt

Relationships:
- belongs to one contact

Indexes:
- index on contactId
- index on fetchedAt

Notes:
This can store context snapshots over time if desired. For MVP, latest-only is acceptable. For richer history, multiple rows per contact may be useful.

## 11. Template and Content Tables

### Template

Represents reusable message templates owned by the user or provided by the platform.

Fields:
- id
- userId optional
- name
- category
- channel
- subjectTemplate optional
- bodyTemplate
- variablesJson optional
- isSystemTemplate
- isArchived
- createdAt
- updatedAt

Relationships:
- optionally belongs to one user
- referenced by generated drafts and messages

Indexes:
- index on userId
- index on category
- index on channel
- index on isSystemTemplate

Notes:
System templates have `userId = null` and `isSystemTemplate = true`.

### GeneratedDraft

Optional but recommended table for draft persistence before sending.

Fields:
- id
- userId
- jobId optional
- contactId optional
- templateId optional
- resumeId optional
- resumeVersionId optional
- channel
- subject optional
- body
- generationMode
- promptVersion optional
- status
- createdAt
- updatedAt

Relationships:
- belongs to one user
- optionally belongs to one job
- optionally belongs to one contact
- optionally belongs to one template
- optionally belongs to one resume
- optionally belongs to one resumeVersion

Indexes:
- index on userId
- index on contactId
- index on jobId
- index on status
- index on createdAt

Notes:
This is useful when users generate many drafts before deciding what to send.

## 12. Campaign and Messaging Tables

### Campaign

Represents a user-defined outreach campaign.

Fields:
- id
- userId
- name
- description optional
- channel
- status
- sendMode
- dailyLimit optional
- timezone optional
- startedAt optional
- pausedAt optional
- completedAt optional
- createdAt
- updatedAt

Relationships:
- belongs to one user
- has many campaignTargets
- has many messages

Indexes:
- index on userId
- index on status
- index on channel
- index on createdAt

### CampaignTarget

Represents a selected target within a campaign.

This is the bridge between campaign, job, and contact.

Fields:
- id
- campaignId
- userId
- jobId
- contactId
- resumeId optional
- resumeVersionId optional
- templateId optional
- priority optional
- status
- scheduledAt optional
- lastActionAt optional
- createdAt
- updatedAt

Relationships:
- belongs to one campaign
- belongs to one user
- belongs to one job
- belongs to one contact
- optionally belongs to one resume
- optionally belongs to one resumeVersion
- optionally belongs to one template
- has many messages

Indexes:
- unique on campaignId, jobId, contactId
- index on userId
- index on status
- index on scheduledAt
- index on resumeVersionId

Important rule:
CampaignTarget should carry the selected resume version so each outreach can be traced to a specific resume state.

### Message

Represents a sent or draft outreach message.

Fields:
- id
- userId
- campaignId optional
- campaignTargetId optional
- jobId optional
- contactId optional
- templateId optional
- generatedDraftId optional
- resumeId optional
- resumeVersionId optional
- channel
- direction
- subject optional
- body
- provider
- providerAccountId optional
- providerMessageId optional
- providerThreadId optional
- messageVariant optional
- promptVersion optional
- status
- scheduledAt optional
- sentAt optional
- openedAt optional
- repliedAt optional
- bouncedAt optional
- createdAt
- updatedAt

Relationships:
- belongs to one user
- optionally belongs to one campaign
- optionally belongs to one campaignTarget
- optionally belongs to one job
- optionally belongs to one contact
- optionally belongs to one template
- optionally belongs to one generatedDraft
- optionally belongs to one resume
- optionally belongs to one resumeVersion
- has many messageEvents

Indexes:
- index on userId
- index on campaignId
- index on contactId
- index on jobId
- index on status
- index on sentAt
- index on providerMessageId
- index on providerThreadId
- index on resumeVersionId

Important rule:
If a message is sent, the resume version used at send time must be preserved and never inferred later.

### MessageEvent

Represents provider and system events related to a message.

Fields:
- id
- messageId
- eventType
- eventTime
- metadataJson optional
- providerEventId optional
- createdAt

Relationships:
- belongs to one message

Indexes:
- index on messageId
- index on eventType
- index on eventTime
- unique on providerEventId when provider supports it

Event examples:
- drafted
- scheduled
- sent
- delivered
- opened
- clicked
- replied
- bounced
- failed
- follow_up_created
- follow_up_skipped

Important rule:
This table should be append-only.

## 13. Application CRM Tables

### Application

Represents a tracked job application by the user.

Fields:
- id
- userId
- jobId
- resumeId optional
- resumeVersionId optional
- source
- status
- stage
- appliedAt optional
- lastUpdatedAt optional
- notes optional
- createdAt
- updatedAt

Relationships:
- belongs to one user
- belongs to one job
- optionally belongs to one resume
- optionally belongs to one resumeVersion
- has many applicationEvents

Indexes:
- unique on userId, jobId
- index on userId, status
- index on userId, stage
- index on appliedAt
- index on resumeVersionId

Important rule:
Applications must also store the resume version used, independently from messages.

### ApplicationEvent

Represents stage changes or important application actions.

Fields:
- id
- applicationId
- eventType
- fromStatus optional
- toStatus optional
- notes optional
- eventTime
- createdAt

Relationships:
- belongs to one application

Indexes:
- index on applicationId
- index on eventType
- index on eventTime

Event examples:
- saved
- applied
- recruiter_replied
- interview_scheduled
- rejected
- offer_received
- withdrawn

This table should be append-only.

## 14. Integration and Credential Metadata Tables

### IntegrationAccount

Represents an external provider connection owned by the user.

Fields:
- id
- userId
- provider
- accountLabel optional
- externalAccountId optional
- externalEmail optional
- status
- tokenRef optional
- refreshTokenRef optional
- secretMetadataJson optional
- scopesJson optional
- expiresAt optional
- lastSyncedAt optional
- createdAt
- updatedAt

Relationships:
- belongs to one user
- referenced by messages optionally

Indexes:
- index on userId
- index on provider
- index on status
- index on externalEmail

Important note:
Store encrypted token material securely. The DB table should hold only encrypted content or secure references, never raw secrets in plaintext.

### IntegrationEvent

Tracks major integration lifecycle changes.

Fields:
- id
- integrationAccountId
- eventType
- metadataJson optional
- eventTime
- createdAt

Relationships:
- belongs to one integrationAccount

Indexes:
- index on integrationAccountId
- index on eventType
- index on eventTime

Examples:
- connected
- disconnected
- refreshed
- expired
- reauthorized
- sync_failed

## 15. Analytics and Summary Tables

### UserMetricDaily

Optional derived table for dashboard speed and historical reporting.

Fields:
- id
- userId
- metricDate
- resumesUploaded
- jobsMatched
- contactsDiscovered
- draftsGenerated
- messagesSent
- messagesOpened
- messagesReplied
- applicationsSubmitted
- interviewsScheduled
- createdAt
- updatedAt

Relationships:
- belongs to one user

Indexes:
- unique on userId, metricDate
- index on metricDate

This table is derived and can be recomputed.

### CampaignMetricDaily

Optional derived table for campaign reporting.

Fields:
- id
- campaignId
- metricDate
- messagesSent
- messagesOpened
- messagesReplied
- openRate optional
- replyRate optional
- createdAt
- updatedAt

Relationships:
- belongs to one campaign

Indexes:
- unique on campaignId, metricDate
- index on metricDate

## 16. Audit and Operational Tables

### AuditLog

Tracks important user and system actions.

Fields:
- id
- userId optional
- entityType
- entityId
- action
- metadataJson optional
- createdAt

Relationships:
- optionally belongs to one user

Indexes:
- index on userId
- index on entityType, entityId
- index on action
- index on createdAt

Examples:
- profile_updated
- resume_uploaded
- resume_version_created
- integration_connected
- campaign_created
- message_sent
- application_status_changed

### JobRunLog

Tracks background job execution at an operational level.

Fields:
- id
- jobType
- queueName
- status
- relatedEntityType optional
- relatedEntityId optional
- attemptCount
- startedAt optional
- completedAt optional
- errorMessage optional
- metadataJson optional
- createdAt
- updatedAt

Indexes:
- index on jobType
- index on queueName
- index on status
- index on relatedEntityType, relatedEntityId
- index on createdAt

This is useful for debugging operational issues.

## 17. Enums

The following enums are recommended.

### UserRole
- USER
- ADMIN

### OnboardingStatus
- NOT_STARTED
- IN_PROGRESS
- COMPLETED

### RemotePreference
- REMOTE
- HYBRID
- ONSITE
- FLEXIBLE

### ResumeStatus
- ACTIVE
- ARCHIVED

### ResumeParsingStatus
- PENDING
- PROCESSING
- COMPLETED
- FAILED

### JobStatus
- ACTIVE
- EXPIRED
- ARCHIVED

### JobRemoteType
- REMOTE
- HYBRID
- ONSITE
- UNKNOWN

### JobMatchRecommendation
- APPLY
- OUTREACH
- APPLY_AND_OUTREACH
- SKIP

### JobMatchStatus
- NEW
- VIEWED
- SAVED
- ARCHIVED

### ContactType
- RECRUITER
- HIRING_MANAGER
- TEAM_MEMBER
- FOUNDER
- ALUMNI
- OTHER

### ContactEnrichmentStatus
- NOT_STARTED
- PROCESSING
- COMPLETED
- FAILED

### EmailVerificationStatus
- UNKNOWN
- UNVERIFIED
- VERIFIED
- INVALID

### TemplateCategory
- COLD_EMAIL
- FOLLOW_UP
- REFERRAL
- NETWORKING
- APPLICATION_FOLLOWUP
- LINKEDIN_CONNECT
- LINKEDIN_FOLLOWUP

### MessageChannel
- EMAIL
- LINKEDIN
- MANUAL

### MessageDirection
- OUTBOUND
- INBOUND

### MessageStatus
- DRAFT
- SCHEDULED
- SENT
- OPENED
- REPLIED
- BOUNCED
- FAILED
- CANCELLED

### CampaignStatus
- DRAFT
- ACTIVE
- PAUSED
- COMPLETED
- ARCHIVED

### CampaignSendMode
- MANUAL
- SCHEDULED

### CampaignTargetStatus
- PENDING
- READY
- SENT
- REPLIED
- SKIPPED
- FAILED
- COMPLETED

### ApplicationStatus
- SAVED
- APPLIED
- IN_PROGRESS
- REJECTED
- OFFER
- WITHDRAWN
- ARCHIVED

### ApplicationStage
- NONE
- SCREENING
- RECRUITER_CALL
- HIRING_MANAGER
- TECHNICAL
- PANEL
- FINAL
- OFFER
- CLOSED

### IntegrationProvider
- GMAIL
- SMTP
- APIFY
- OPENAI
- ANTHROPIC
- OTHER

### IntegrationStatus
- ACTIVE
- EXPIRED
- DISCONNECTED
- ERROR

### ResumeUsageType
- JOB_MATCH
- APPLICATION
- CAMPAIGN
- MESSAGE

## 18. Ownership and Relationship Rules

The following ownership rules are critical:

- User owns Profile
- User owns Resume
- Resume owns ResumeVersion
- User owns Campaign
- Campaign owns CampaignTarget
- User owns Message
- Job is global or shared at system level, but JobMatch is user-specific
- Contact may be system-level or job-level, but usage is tied back to user-facing entities
- Application is always user-specific
- IntegrationAccount is always user-specific

## 19. Deletion and Retention Rules

Recommended behavior:

### Hard delete
Use sparingly for:
- temporary operational records if safe
- test data
- failed imports not referenced anywhere

### Soft archive
Preferred for:
- resumes
- campaigns
- templates
- job matches
- applications

### Never delete without strong reason
- message history
- message events
- application events
- audit logs
- resume versions used in historical sends or applications

Important rule:
If a resume version has been used in any message or application, it must remain retained for historical integrity.

## 20. Indexing Strategy

Initial indexes should optimize these common reads:

- user dashboard summaries
- user resume lists
- job matches ordered by score
- campaign target lists by status
- message lists by sent date
- application lists by status and stage
- analytics grouped by date

Recommended high-value indexes:

- `User.email`
- `Profile.userId`
- `Resume.userId`
- `ResumeVersion.resumeId, versionNumber`
- `Job.normalizedHash`
- `JobMatch.userId, finalScore`
- `JobMatch.userId, status`
- `Contact.jobId`
- `Campaign.userId, status`
- `CampaignTarget.campaignId, status`
- `Message.userId, sentAt`
- `Message.providerThreadId`
- `MessageEvent.messageId, eventTime`
- `Application.userId, status`
- `IntegrationAccount.userId, provider`
- `AuditLog.entityType, entityId`

## 21. Data Integrity Rules

The system should enforce the following:

- only one profile per user
- a resume version number must be unique within a resume
- only one active primary resume per user at a time
- a user should not have duplicate application records for the same job
- campaign target should be unique for a given campaign, job, and contact
- messages should not be sent twice for the same intended scheduled operation
- provider event IDs should be unique when available
- foreign keys should use cascade delete carefully and intentionally

Recommended cascade behavior:
- deleting a user can cascade to user-owned draft-like data in dev or admin flows
- deleting a resume should not be allowed if historical records depend on it
- deleting a job should be rare and carefully handled because matches, applications, and messages may depend on it

## 22. Suggested Prisma Modeling Notes

Recommended modeling patterns:

- use Prisma enums for workflow statuses
- use `Json` for parsed resume output, enrichment snapshots, and flexible metadata
- use explicit relation names where multiple relations may exist between the same tables
- prefer append-only event tables for history
- use derived metrics tables only for performance, never as sole source of truth

## 23. MVP Table Set

For MVP, the minimum recommended tables are:

- User
- Profile
- Resume
- ResumeVersion
- Job
- JobMatch
- Contact
- Template
- Campaign
- CampaignTarget
- Message
- MessageEvent
- Application
- IntegrationAccount
- AuditLog

Good optional MVP additions:
- ContactContext
- GeneratedDraft
- ApplicationEvent
- ResumeUsageLog

## 24. Post-MVP Extensions

Likely future additions:

- Workspace and team collaboration tables
- Shared team templates
- Interview scheduling entities
- Browser extension activity logs
- Company entity normalization
- Warm intro graph entities
- Deliverability health tables
- Provider-level quota tables
- Notification preferences tables
- Mobile device/session tables

## 25. Summary

This schema is designed to support a modern outbound job search SaaS with:

- user-specific workflows
- immutable resume history
- job and contact intelligence
- message and application traceability
- analytics-ready event design
- secure integrations
- scalable background processing support

The most important modeling principle is this:

Every job application, outreach message, and campaign action must be traceable to the exact resume version, job context, contact context, and provider event history that existed at the time of execution.

## 26. Next Recommended Document

The next recommended document is:

`API_CONTRACTS.md`

It should define:
- route groups
- request and response schemas
- authentication requirements
- server action boundaries
- webhook endpoints
- pagination and filtering conventions
- error format standards