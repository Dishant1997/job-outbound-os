import type {
  Job,
  JobMatchRecommendation,
  Profile,
  ResumeVersion,
} from "@prisma/client";
import {
  resumeIntelligenceV1Schema,
  type ResumeIntelligenceV1,
} from "@job-outbound/validation";

export type ScoreBundle = {
  semanticScore: number;
  rulesScore: number;
  outreachOpportunityScore: number;
  finalScore: number;
  recommendation: JobMatchRecommendation;
  fitSummary: string;
  gapsSummary: string | null;
  /** Present when LLM keyword extraction ran and was used in layered scoring */
  llmKeywordCoverage?: number;
};

/**
 * Share of LLM-extracted resume keywords that appear in the job corpus (0–100).
 * Used as one signal in layered relevance scoring.
 */
export function keywordCoverageScore(keywords: string[], jobCorpus: string): number {
  if (keywords.length === 0) return 0;
  const lower = jobCorpus.toLowerCase();
  let hits = 0;
  for (const raw of keywords) {
    const t = raw.trim().toLowerCase();
    if (t.length < 2) continue;
    if (lower.includes(t)) {
      hits++;
      continue;
    }
    const compact = t.replace(/[^a-z0-9+#]/g, "");
    if (compact.length >= 3 && lower.includes(compact)) hits++;
  }
  return Math.round((hits / keywords.length) * 100);
}

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .split(/[^a-z0-9+#]+/g)
      .filter((t) => t.length > 2),
  );
}

/** Jaccard similarity on token sets → 0–100 */
export function keywordOverlapScore(a: string, b: string): number {
  const A = tokenize(a);
  const B = tokenize(b);
  if (A.size === 0 || B.size === 0) return 0;
  let inter = 0;
  for (const t of A) {
    if (B.has(t)) inter++;
  }
  const union = A.size + B.size - inter;
  return union === 0 ? 0 : Math.round((inter / union) * 100);
}

function salaryOverlap(
  pMin: number | null,
  pMax: number | null,
  jMin: number | null,
  jMax: number | null,
): number {
  if (jMin == null && jMax == null) return 72;
  if (pMin == null && pMax == null) return 65;
  const userLo = pMin ?? 0;
  const userHi = pMax ?? pMin ?? userLo;
  const jobLo = jMin ?? 0;
  const jobHi = jMax ?? jMin ?? jobLo;
  const overlapStart = Math.max(userLo, jobLo);
  const overlapEnd = Math.min(userHi, jobHi);
  if (overlapEnd >= overlapStart) return 90;
  const gap = Math.min(
    Math.abs(userLo - jobHi),
    Math.abs(jobLo - userHi),
  );
  return Math.max(25, 85 - Math.min(60, Math.floor(gap / 5000)));
}

function remoteOverlap(
  prefs: string[],
  jobRemote: string,
): number {
  if (jobRemote === "UNKNOWN") return 70;
  if (prefs.length === 0) return 75;
  return prefs.includes(jobRemote) ? 92 : 58;
}

function pickRecommendation(
  finalScore: number,
): JobMatchRecommendation {
  if (finalScore >= 78) return "APPLY_AND_OUTREACH";
  if (finalScore >= 62) return "OUTREACH";
  if (finalScore >= 45) return "APPLY";
  return "SKIP";
}

/** Overlap between structured resume skills and job text tokens (0–100). */
export function skillListVsJobOverlap(skills: string[], jobCorpus: string): number {
  const J = tokenize(jobCorpus);
  if (skills.length === 0 || J.size === 0) return 0;
  let hits = 0;
  for (const raw of skills) {
    const t = raw
      .toLowerCase()
      .replace(/[^a-z0-9+#.]/g, "")
      .trim();
    if (t.length < 2) continue;
    if (J.has(t)) {
      hits++;
      continue;
    }
    let matched = false;
    for (const jt of J) {
      if (jt.includes(t) || t.includes(jt)) {
        matched = true;
        break;
      }
    }
    if (matched) hits++;
  }
  return Math.round((hits / skills.length) * 100);
}

export function buildResumeMatchingCorpus(
  profile: Profile | null,
  resumeVersion: ResumeVersion,
): string {
  const parsedIntel = resumeIntelligenceV1Schema.safeParse(resumeVersion.parsedJson);
  const structured = parsedIntel.success
    ? structuredResumeCorpusFromIntel(parsedIntel.data)
    : "";
  return [
    profile?.headline ?? "",
    profile?.skillsText ?? "",
    ...(profile?.targetRoles ?? []),
    ...(profile?.industries ?? []),
    resumeVersion.rawText ?? "",
    resumeVersion.summary ?? "",
    structured,
  ]
    .join("\n\n")
    .trim()
    .slice(0, 24_000);
}

function structuredResumeCorpusFromIntel(r: ResumeIntelligenceV1): string {
  const expLines = r.experience.map((e) =>
    [e.title, e.company, ...e.highlights].filter(Boolean).join(" "),
  );
  const edu = r.education.map((e) => e.line);
  return [
    r.headline ?? "",
    ...r.skills,
    ...expLines,
    ...edu,
    ...r.contacts.emails,
  ]
    .join(" ")
    .trim();
}

/**
 * Layered relevance scoring:
 * - Lexical overlap between profile + resume (incl. structured parse) and job text
 * - Structured skill list vs job (when `resume_intelligence_v1` is present)
 * - Optional LLM keyword coverage: fraction of model-extracted resume signals present in job text
 * - Compensation + remote preference rules
 *
 * Final score is a weighted blend (no embeddings; deterministic + one LLM keyword pass per refresh).
 */
export function computeMatchScores(input: {
  profile: Profile | null;
  resumeVersion: ResumeVersion;
  job: Job;
  /** From `extractResumeKeywordsForMatching` — improves ranking vs job text */
  resumeLlmKeywords?: string[];
}): ScoreBundle {
  const { profile, resumeVersion, job, resumeLlmKeywords } = input;

  const parsedIntel = resumeIntelligenceV1Schema.safeParse(resumeVersion.parsedJson);
  const structured = parsedIntel.success
    ? structuredResumeCorpusFromIntel(parsedIntel.data)
    : "";

  const profileCorpus = [
    profile?.headline ?? "",
    ...(profile?.targetRoles ?? []),
    profile?.skillsText ?? "",
    ...(profile?.industries ?? []),
    resumeVersion.rawText ?? "",
    resumeVersion.summary ?? "",
    structured,
  ].join(" ");

  const jobCorpus = [job.title, job.descriptionRaw, job.companyName].join(
    " ",
  );

  let semanticScore = keywordOverlapScore(profileCorpus, jobCorpus);

  if (parsedIntel.success && parsedIntel.data.skills.length > 0) {
    const skillBoost = skillListVsJobOverlap(parsedIntel.data.skills, jobCorpus);
    semanticScore = Math.min(
      100,
      Math.round(semanticScore * 0.62 + skillBoost * 0.38),
    );
  }

  let llmKeywordCoverage: number | undefined;
  if (resumeLlmKeywords && resumeLlmKeywords.length > 0) {
    llmKeywordCoverage = keywordCoverageScore(resumeLlmKeywords, jobCorpus);
    semanticScore = Math.min(
      100,
      Math.round(semanticScore * 0.52 + llmKeywordCoverage * 0.48),
    );
  }

  const rulesScore = Math.round(
    0.55 *
      salaryOverlap(
        profile?.salaryMin ?? null,
        profile?.salaryMax ?? null,
        job.salaryMin,
        job.salaryMax,
      ) +
      0.45 *
        remoteOverlap(
          (profile?.remotePreferences ?? []).map(String),
          job.remoteType,
        ),
  );

  const outreachOpportunityScore = Math.min(
    100,
    Math.round(semanticScore * 0.55 + rulesScore * 0.4 + 8),
  );

  const finalScore = Math.min(
    100,
    Math.round(
      semanticScore * 0.5 + rulesScore * 0.35 + outreachOpportunityScore * 0.15,
    ),
  );

  const recommendation = pickRecommendation(finalScore);

  const llmPart =
    llmKeywordCoverage !== undefined
      ? `, LLM signal coverage ${llmKeywordCoverage}%`
      : "";
  const fitSummary = `Match ${finalScore}/100 — keyword fit ${semanticScore}${llmPart}, rules ${rulesScore}. ${
    recommendation === "SKIP"
      ? "Low overlap; consider tailoring your profile or resume."
      : "Worth reviewing against your target roles and compensation band."
  }`;

  const gapsSummary =
    semanticScore < 50
      ? "Increase overlap between your headline/skills and this role's title and description."
      : null;

  return {
    semanticScore,
    rulesScore,
    outreachOpportunityScore,
    finalScore,
    recommendation,
    fitSummary,
    gapsSummary,
    ...(llmKeywordCoverage !== undefined ? { llmKeywordCoverage } : {}),
  };
}
