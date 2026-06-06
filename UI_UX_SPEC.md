# UI_UX_SPEC.md

## 1. Purpose

This document defines the UI and UX specification for Job Outbound OS.

The goal is to create a product that feels:

- premium
- modern
- intelligent
- operationally powerful
- easy to navigate
- trustworthy for serious users

The interface should feel like a blend of:

- a modern SaaS dashboard
- a job search operating system
- a lightweight outreach CRM
- an AI-assisted productivity tool

This specification is intended to guide:

- page design
- component design
- interaction patterns
- responsive behavior
- design consistency across the product

## 2. UX Goals

The product should optimize for the following user experience outcomes:

- users understand what to do next at every stage
- data-heavy screens still feel clean and readable
- users can move quickly between list and detail views
- important actions are always visible
- the product feels intelligent but not noisy
- AI-generated features feel assistive, not overwhelming
- workflows are predictable and low-friction
- the visual design communicates confidence and quality

## 3. Design Principles

### Clarity first

The interface should avoid visual clutter. Information density is good, but only when structure is strong.

### Action oriented

Every major screen should make the next step obvious.

Examples:
- upload a resume
- review matched jobs
- find contacts
- generate outreach
- send draft
- track responses

### Context preserved

Users should not lose context while moving through workflows. Jobs, contacts, resumes, and drafts should stay logically connected.

### Data with hierarchy

The UI should visually separate:
- primary actions
- contextual insights
- secondary metadata
- historical information

### Premium restraint

Avoid flashy visuals, excessive gradients, unnecessary color noise, or gimmicky interactions. The product should feel expensive because it is polished and intentional.

## 4. Visual Style Direction

### Overall style

The visual direction should be:

- modern SaaS
- minimal but not empty
- slightly editorial in typography hierarchy
- polished and high-trust
- soft surfaces and depth
- focused on legibility

### Visual tone

The app should feel:
- serious
- strategic
- intelligent
- calm
- efficient

It should not feel:
- playful
- overly gamified
- salesy
- cluttered
- robotic

### Color usage

Use a restrained color system.

Primary use of color:
- primary action buttons
- selected states
- active navigation
- charts and score indicators
- alerts and statuses

Use neutral colors for:
- backgrounds
- borders
- tables
- cards
- secondary text

Status colors should be consistent:
- success
- warning
- danger
- info
- neutral

Fit scores and analytics should use color carefully. Never rely on color alone. Always pair with labels or badges.

### Surfaces

The UI should use layered surfaces:

- app background
- navigation background
- card background
- elevated dialog/drawer surfaces
- subtle border and shadow separation

Cards should use:
- rounded corners
- thin borders
- soft shadows
- internal spacing with strong rhythm

### Typography

Typography should be a major part of the premium feel.

Recommended type hierarchy:
- page titles with strong size and weight
- section headers slightly smaller but bold
- card titles concise and readable
- body text neutral and legible
- metadata smaller and lower emphasis
- table text compact but not cramped

Typography should feel clean and modern, not overly stylized.

### Iconography

Icons should be:
- simple
- consistent stroke weight
- used functionally
- never excessive

Icons should support:
- navigation
- actions
- statuses
- entity recognition

## 5. Layout System

## 5.1 Global App Layout

The authenticated product should use a three-part layout:

- left sidebar navigation
- top header bar
- main content area

### Sidebar
Persistent on desktop. Collapsible on smaller widths.

Purpose:
- global navigation
- product orientation
- fast section switching

### Top header
Contains:
- page title or contextual breadcrumb
- global search later if needed
- quick actions on some pages
- notifications placeholder
- user account menu

### Main content
Contains:
- page-level summaries
- filters
- tables
- cards
- detail panels
- forms
- modals/drawers

## 5.2 Page Width Rules

Pages should use one of these container styles:

### Standard content width
Used for most settings, forms, and focused workflows.

### Full-width data layout
Used for jobs, campaigns, messages, analytics, and dashboard pages.

### Split-pane layout
Used where list and detail should coexist.

Examples:
- jobs list + job detail
- messages list + message thread
- templates list + preview
- resumes list + version detail

## 5.3 Spacing System

Spacing must be consistent.

Use a predictable spacing rhythm for:
- page padding
- section spacing
- card spacing
- table spacing
- form spacing
- modal spacing

The product should feel comfortably dense, not crowded.

## 6. Navigation Structure

## 6.1 Primary Navigation

Main sidebar navigation should include:

- Dashboard
- Resumes
- Jobs
- Contacts
- Templates
- Campaigns
- Inbox
- Applications
- Analytics
- Settings

These labels should remain stable and easy to scan.

## 6.2 Secondary Navigation

Secondary navigation should appear inside sections when needed.

Examples:

### Settings
- Profile
- Account
- Integrations
- Preferences
- Security

### Analytics
- Overview
- Campaigns
- Templates
- Resume Performance
- Message Performance

### Resumes
- All Resumes
- Primary Resume
- Archived

Use tabs or internal section nav depending on complexity.

## 6.3 Navigation Behavior

### Active state
The current section should be strongly highlighted.

### Hover state
Hover should feel responsive but subtle.

### Collapsed sidebar
On smaller desktop widths, the sidebar may collapse to icons with tooltips.

### Mobile navigation
Use a top-left menu trigger or bottom sheet pattern, not a permanent sidebar.

## 7. Page Hierarchy

## 7.1 Top-Level Pages

### Dashboard
Purpose:
- quick status overview
- important metrics
- shortcuts into core actions

### Resumes
Purpose:
- upload resumes
- view resume versions
- set primary resume
- inspect parsed results

### Jobs
Purpose:
- browse matched jobs
- sort/filter by score and status
- inspect fit details
- trigger contact discovery

### Contacts
Purpose:
- view discovered contacts
- inspect context
- organize outreach targets

### Templates
Purpose:
- manage reusable messaging templates
- create and edit content blocks
- preview template variables

### Campaigns
Purpose:
- manage outreach campaigns
- review targets
- schedule or send messages

### Inbox
Purpose:
- view sent messages
- view statuses and replies
- inspect message thread context

### Applications
Purpose:
- track application status
- link applications with outreach and resume versions

### Analytics
Purpose:
- understand performance
- see trends
- identify what works

### Settings
Purpose:
- profile
- account
- integrations
- preferences
- security

## 7.2 Typical Page Structure

Most pages should follow this structure:

1. page header
2. optional summary or KPI strip
3. filters and controls
4. primary content region
5. detail region or modal/drawer if needed

This pattern should remain consistent across pages.

## 8. Dashboard Design Language

The dashboard should feel strategic, not like a generic admin page.

## 8.1 Dashboard Objectives

The dashboard should answer:

- how is my job search going
- what needs my attention today
- what improved or dropped
- what should I do next

## 8.2 Dashboard Sections

Recommended sections:

### KPI cards
Examples:
- total resumes
- matched jobs
- outreach sent
- reply rate
- interviews booked

### Activity timeline
Recent actions:
- resume uploaded
- new jobs matched
- contacts discovered
- campaign sent
- reply received

### Action queue
Examples:
- follow-up due
- resume needs review
- matched jobs with no outreach started
- campaign awaiting approval

### Performance snapshot
Examples:
- best template this week
- best resume version
- highest reply rate campaign
- top performing contact type

### Opportunity highlights
Examples:
- newly matched high-fit jobs
- jobs with fresh contacts available
- jobs worth outreach now

## 8.3 Dashboard Visual Style

- clean cards
- short insights
- trend indicators
- selective chart use
- no cluttered widget overload

Cards should have clear titles, concise numbers, and readable subtext.

## 9. Table Design System

Tables are core to this product and must be handled carefully.

## 9.1 Table Principles

Tables should be:
- highly scannable
- filterable
- sortable
- visually lightweight
- not overcrowded

Tables should support:
- search
- filters
- bulk select when relevant
- row click to detail panel
- status badges
- quick actions

## 9.2 Common Tables

### Jobs table
Suggested columns:
- company
- title
- location
- fit score
- outreach score
- status
- matched date

### Contacts table
Suggested columns:
- name
- title
- company
- contact type
- confidence
- email status
- last updated

### Campaigns table
Suggested columns:
- campaign name
- status
- channel
- targets
- sent
- replies
- created date

### Messages table
Suggested columns:
- contact
- company
- subject
- channel
- status
- sent date
- reply status

### Applications table
Suggested columns:
- company
- role
- status
- stage
- applied date
- resume version

## 9.3 Table UX Rules

- sticky header where helpful
- row hover highlight
- compact row height but readable
- badges for statuses
- inline icons for key metadata
- avoid more than 7 to 8 visible columns on standard desktop without thoughtful handling

## 9.4 Bulk Actions

Bulk actions should appear only when rows are selected.

Examples:
- archive
- add to campaign
- regenerate drafts
- export
- update status

## 10. Detail Panel Design

A major interaction pattern in this product should be list plus detail.

## 10.1 Detail Panel Modes

Use two patterns:

### Side detail panel
Used when users should preserve list context.

Examples:
- clicking a job in the jobs table
- clicking a contact in the contacts list
- clicking a message thread

### Full detail page
Used when the object is complex or editing is heavy.

Examples:
- campaign builder
- template editor
- resume version detail
- settings sections

## 10.2 Detail Panel Structure

A detail panel should typically include:

- header with title and quick actions
- summary metadata row
- main content sections
- supporting context section
- related actions
- activity or history if useful

## 10.3 Job Detail Design

Job detail should show:

- job title and company
- fit score and recommendation
- location and employment metadata
- fit explanation
- missing skills or gaps
- selected resume version
- actions:
  - save
  - find contacts
  - generate outreach
  - add to campaign
  - mark applied

A contacts section should appear directly within or below the main detail view.

## 10.4 Resume Detail Design

Resume detail should show:

- resume title
- version history
- parsing status
- parsed summary
- skills
- experiences
- actions:
  - upload new version
  - set primary
  - archive
  - compare later

## 10.5 Contact Detail Design

Contact detail should show:

- name
- title
- company
- contact type
- confidence score
- public context summary
- associated jobs
- actions:
  - generate draft
  - copy LinkedIn note
  - add to campaign
  - mark contacted

## 11. Component System

The component library should be practical and reusable.

## 11.1 Foundational Components

- Button
- Input
- Textarea
- Select
- Multi-select
- Checkbox
- Radio group
- Switch
- Badge
- Avatar
- Tooltip
- Card
- Divider
- Tabs
- Dialog
- Drawer
- Sheet
- Dropdown menu
- Table wrapper
- Pagination
- Empty state
- Skeleton
- Alert banner
- Toast

## 11.2 Product-Specific Components

- Sidebar nav item
- Page header
- KPI metric card
- Score badge
- Status badge
- Resume version card
- Job match card
- Contact card
- Campaign target row
- Message timeline item
- Template preview card
- Integration connection card
- Analytics insight card

## 11.3 Score Components

Fit score and other scores are central to the product.

Use consistent score presentation:
- numeric score
- visual badge or pill
- optional supporting label

Examples:
- 86 Fit
- 72 Outreach Potential
- 91 Contact Confidence

Avoid noisy gauges unless clearly useful.

## 12. Interaction Patterns

## 12.1 General Interaction Style

Interactions should feel:
- immediate
- polished
- predictable
- low-friction

Use:
- subtle hover states
- smooth focus states
- lightweight transitions
- clear feedback on save, send, connect, and generate actions

## 12.2 Form Patterns

Forms should:
- validate on submit and optionally on blur
- show inline errors near fields
- preserve unsaved state appropriately
- confirm success with toast or inline success state

Long forms should be grouped into sections.

## 12.3 AI Generation Pattern

For AI-generated content such as drafts:

The UX should clearly show:
- input context
- generation mode
- generating state
- generated result
- edit area
- save or discard actions

The user should always feel in control.

## 12.4 Asynchronous Job Pattern

For long-running actions like:
- resume parsing
- contact discovery
- enrichment
- analytics refresh

Show:
- pending status
- progress messaging when possible
- retry option on failure
- last updated state
- non-blocking UX

Never leave the user uncertain whether something is happening.

## 12.5 Confirmation Patterns

Require confirmation for:
- disconnecting integrations
- deleting or archiving important records
- sending large batches
- replacing primary resume
- cancelling scheduled sends

Keep confirmations concise and specific.

## 13. Loading States

Loading states must be designed intentionally.

## 13.1 Principles

- loading should preserve layout structure
- use skeletons over generic spinners where possible
- loading should not cause layout jump
- long operations should show progress copy

## 13.2 Recommended Loading Patterns

### Page loading
Use skeleton headers and content cards.

### Table loading
Use skeleton rows matching table shape.

### Detail panel loading
Use placeholder blocks for title, metadata, and body.

### Draft generation
Use inline generation state inside the draft panel.

### Resume parsing
Use parsing badge and version-level status.

### Contact discovery
Use inline loader inside the contacts section of a job detail.

## 14. Empty States

Empty states are very important in this product.

## 14.1 Empty State Principles

Every empty state should:
- explain what the section is for
- explain why it is empty
- give a clear next action

## 14.2 Common Empty States

### Dashboard
No activity yet
Action: upload your first resume

### Resumes
No resumes uploaded
Action: upload resume

### Jobs
No matched jobs
Action: complete profile or refresh matching

### Contacts
No contacts found yet
Action: find contacts from a matched job

### Templates
No templates created
Action: start with a built-in template

### Campaigns
No campaigns yet
Action: create your first campaign

### Inbox
No messages sent yet
Action: generate and send your first draft

### Applications
No applications tracked yet
Action: save a job or mark one as applied

### Analytics
Not enough activity yet
Action: send outreach to start seeing performance data

## 15. Error States

Errors should be helpful and calm.

## 15.1 Error Principles

- explain what failed
- avoid raw technical language in user-facing screens
- suggest next action
- preserve user input when possible

## 15.2 Error Types

### Recoverable errors
Examples:
- temporary provider failure
- generation timeout
- contact discovery failed
- upload failed

Show:
- message
- retry button
- fallback option if available

### Validation errors
Show inline per field.

### Page-level errors
Use a clean alert region with retry action.

## 16. Responsive Behavior

The app must work well across desktop, tablet, and mobile, though desktop is the primary experience.

## 16.1 Desktop

Desktop is the main target for full workflows.

Use:
- persistent sidebar
- wide tables
- split-pane layouts
- richer multi-column forms
- detail panels

## 16.2 Tablet

Tablet should still support most flows well.

Adjustments:
- collapsible sidebar
- slightly simplified split layouts
- fewer visible columns in tables
- panels may become full width overlays

## 16.3 Mobile

Mobile support should be functional for key workflows, not necessarily equivalent to desktop in complexity.

On mobile:
- sidebar becomes a drawer
- tables become stacked cards or simplified rows
- split panes become sequential navigation
- dense analytics become simplified cards
- forms remain single-column
- detail panels become full screen sheets

## 16.4 Responsive Priorities

Desktop-first priority:
- dashboard
- jobs
- campaigns
- inbox
- analytics

Mobile-first fallback quality:
- profile editing
- viewing jobs
- viewing contacts
- copying drafts
- light status tracking

## 17. Accessibility

The app must be accessible by design.

### Requirements
- visible focus states
- keyboard navigable interactions
- semantic HTML where possible
- accessible labels for fields and buttons
- color contrast sufficient for text and statuses
- icons not used as sole signal
- dialogs and drawers trap focus correctly

Accessibility should not be deferred until late.

## 18. Motion and Transitions

Motion should be subtle and purposeful.

Use motion for:
- opening drawers
- expanding detail panels
- hover feedback
- toasts
- switching tabs
- card appearance in low-key ways

Avoid:
- long or dramatic animations
- excessive motion in analytics
- distracting transitions

The product should feel smooth, not flashy.

## 19. Page-Specific UX Notes

## 19.1 Dashboard
Should prioritize:
- what changed
- what requires action
- what is performing best

## 19.2 Resumes
Should prioritize:
- upload clarity
- parsing status clarity
- version history clarity

## 19.3 Jobs
Should prioritize:
- fit score scanability
- fast review
- easy transition from job to contacts to outreach

## 19.4 Contacts
Should prioritize:
- role clarity
- confidence and context
- clear action into message generation

## 19.5 Templates
Should prioritize:
- category organization
- preview readability
- easy duplication and editing

## 19.6 Campaigns
Should prioritize:
- workflow progress
- target readiness
- safe sending review

## 19.7 Inbox
Should prioritize:
- status visibility
- reply awareness
- relationship between message and job/contact

## 19.8 Applications
Should prioritize:
- stage visibility
- notes and history
- relation to resume version and outreach

## 19.9 Analytics
Should prioritize:
- trend readability
- practical insights
- comparison without clutter

## 20. Suggested Initial Component and Page Build Order

To maintain visual consistency, build UI in this order:

1. app shell
2. sidebar and topbar
3. typography and card system
4. KPI cards
5. badges and score pills
6. table wrapper
7. empty states
8. skeleton states
9. detail panel pattern
10. forms
11. dialogs and drawers
12. dashboard
13. resumes pages
14. jobs pages
15. contacts pages
16. templates pages
17. campaigns pages
18. inbox pages
19. analytics pages
20. settings pages

## 21. Design QA Checklist

Every page should be reviewed for:

- clear hierarchy
- clean spacing
- obvious primary action
- useful empty state
- useful loading state
- useful error state
- responsive behavior
- keyboard usability
- consistency with score and status presentation
- alignment with overall premium SaaS feel

## 22. Summary

The UI for Job Outbound OS should feel like a premium operating system for job search and outreach.

It should be:

- clean
- sleek
- strategic
- fast
- context-rich
- calm
- highly usable

The strongest design pattern in the product should be:

list plus insight plus action

Users should always be able to understand:

- what this item is
- why it matters
- what to do next