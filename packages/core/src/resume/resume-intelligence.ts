import { resumeIntelligenceV1Schema, type ResumeIntelligenceV1 } from "@job-outbound/validation";

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const EMAIL_LINE_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
/** Loose match for common resume phone formats (US-heavy, allows extensions). */
const PHONE_RE =
  /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}(?:\s*(?:x|ext\.?)\s*\d+)?/g;

type Section = "skills" | "experience" | "education" | "projects";

function normalizeNewlines(text: string): string {
  return text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
}

function uniqueStrings(values: string[], max: number): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const v of values) {
    const t = v.trim();
    if (!t || seen.has(t)) continue;
    seen.add(t);
    out.push(t);
    if (out.length >= max) break;
  }
  return out;
}

function extractEmails(text: string): string[] {
  const m = text.match(EMAIL_RE);
  return uniqueStrings(m ?? [], 8);
}

function extractPhones(text: string): string[] {
  const raw = text.match(PHONE_RE) ?? [];
  return uniqueStrings(raw, 6);
}

function lineLooksLikeEmail(line: string): boolean {
  return EMAIL_LINE_RE.test(line);
}

function stripBullet(line: string): string {
  return line.replace(/^[\s•\-\*–—]+/, "").trim();
}

function matchSectionHeader(line: string): Section | null {
  const t = line.trim();
  if (/^skills(\s|$|:)/i.test(t) || /^technical skills/i.test(t)) return "skills";
  if (
    /^(experience|work experience|employment|professional experience)(\s|$|:)/i.test(t)
  ) {
    return "experience";
  }
  if (/^education(\s|$|:)/i.test(t)) return "education";
  if (/^projects?(\s|$|:)/i.test(t)) return "projects";
  return null;
}

function parseTitleCompanyLine(line: string): { title?: string; company?: string } {
  const t = line.trim();
  const pipe = t.split(/\s*\|\s*/);
  if (pipe.length >= 2) {
    return { title: pipe[0]?.trim(), company: pipe.slice(1).join(" | ").trim() };
  }
  const at = /\s+at\s+/i.exec(t);
  if (at && at.index !== undefined && at.index > 0) {
    return {
      title: t.slice(0, at.index).trim(),
      company: t.slice(at.index + at[0].length).trim(),
    };
  }
  const comma = t.match(/^(.+?),\s+(.+)$/);
  if (comma && comma[1].length < 80 && comma[2].length < 80) {
    return { title: comma[1].trim(), company: comma[2].trim() };
  }
  return { title: t };
}

function looksLikeDateOrRange(line: string): boolean {
  return (
    /\b(19|20)\d{2}\b/.test(line) ||
    /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+/i.test(line)
  );
}

function splitSkillLine(line: string): string[] {
  const s = stripBullet(line);
  if (!s) return [];
  if ((s.match(/,/g) ?? []).length >= 2 && !/[•\-\*]/.test(s)) {
    return s
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
  }
  return [s];
}

/**
 * Deterministic heuristic parse of plain resume text into structured fields.
 * Intended for job matching and outreach context (not legal identity extraction).
 */
export function parseResumeTextToStructured(rawText: string): ResumeIntelligenceV1 {
  const text = normalizeNewlines(rawText).trim();
  const emails = extractEmails(text);
  const phones = extractPhones(text.replace(EMAIL_RE, " "));

  const nonEmptyLines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  let headline: string | null = null;
  for (const line of nonEmptyLines) {
    if (lineLooksLikeEmail(line)) continue;
    if (line.length < 2) continue;
    if (matchSectionHeader(line)) continue;
    headline = line.length > 160 ? `${line.slice(0, 157)}…` : line;
    break;
  }

  const skills: string[] = [];
  const experience: ResumeIntelligenceV1["experience"] = [];
  const education: ResumeIntelligenceV1["education"] = [];

  let section: Section | null = null;
  let expBuffer: string[] = [];

  function flushExperienceBuffer(): void {
    if (expBuffer.length === 0) return;
    const block = [...expBuffer];
    expBuffer = [];
    const first = block[0] ?? "";
    const rest = block.slice(1);
    const { title, company } = parseTitleCompanyLine(first);
    let highlights = rest.map(stripBullet).filter(Boolean);
    let duration: string | undefined;
    const durIdx = highlights.findIndex((h) => looksLikeDateOrRange(h) && h.length < 48);
    if (durIdx >= 0) {
      duration = highlights[durIdx];
      highlights = highlights.filter((_, i) => i !== durIdx);
    }
    experience.push({
      title,
      company,
      duration,
      highlights,
    });
  }

  const rows = normalizeNewlines(rawText).trim().split("\n");

  for (const rawRow of rows) {
    const line = rawRow.trim();
    if (!line) {
      if (section === "experience" && expBuffer.length > 0) flushExperienceBuffer();
      continue;
    }

    const next = matchSectionHeader(line);
    if (next) {
      if (section === "experience") flushExperienceBuffer();
      section = next;
      continue;
    }

    if (!section || section === "projects") {
      continue;
    }

    if (section === "skills") {
      for (const part of splitSkillLine(line)) {
        if (part.length > 120) continue;
        skills.push(part);
      }
      continue;
    }

    if (section === "education") {
      education.push({ line: stripBullet(line) });
      continue;
    }

    if (section === "experience") {
      expBuffer.push(line);
    }
  }
  if (section === "experience") flushExperienceBuffer();

  const dedupedSkills = uniqueStrings(skills, 80);

  const result: ResumeIntelligenceV1 = {
    kind: "resume_intelligence_v1",
    headline,
    contacts: { emails, phones },
    skills: dedupedSkills,
    experience,
    education,
    meta: {
      lineCount: nonEmptyLines.length,
      charCount: text.length,
      previewLines: nonEmptyLines.slice(0, 12),
    },
  };

  return resumeIntelligenceV1Schema.parse(result);
}
