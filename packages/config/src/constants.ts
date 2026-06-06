export const APP_NAME = "Job Outbound OS";

/** BullMQ queue for async resume text extraction / parsing. */
export const RESUME_PARSE_QUEUE_NAME = "resumeParse" as const;

/** BullMQ queue for async job ingestion (static feed / future providers). */
export const JOB_INGEST_QUEUE_NAME = "jobIngest" as const;

/** BullMQ queue for async contact discovery (heuristic / future providers). */
export const CONTACT_DISCOVERY_QUEUE_NAME = "contactDiscovery" as const;

/** BullMQ queue for async contact enrichment. */
export const CONTACT_ENRICH_QUEUE_NAME = "contactEnrich" as const;

export const ROUTES = {
  signIn: "/sign-in",
  signUp: "/sign-up",
  dashboard: "/dashboard",
  resumes: "/resumes",
  jobs: "/jobs",
  contacts: "/contacts",
  templates: "/templates",
  drafts: "/drafts",
  messages: "/messages",
  campaigns: "/campaigns",
  inbox: "/inbox",
  applications: "/applications",
  analytics: "/analytics",
  settings: "/settings",
} as const;

export type AppRoutePath = (typeof ROUTES)[keyof typeof ROUTES];
