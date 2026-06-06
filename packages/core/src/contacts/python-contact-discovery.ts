import { spawn } from "node:child_process";
import { dirname, resolve } from "node:path";

import type { ContactType, Job } from "@prisma/client";

import { guessEmailDomain, type HeuristicContactSeed } from "./heuristic-contacts";
import { careersPageUrls, normalizeLinkedInProfileUrl } from "./public-web-discovery";

type PythonContactRow = {
  full_name?: string;
  title?: string;
  email?: string;
  linkedin_url?: string;
  source?: string;
  confidence_note?: string;
};

type PythonDiscoveryJson = {
  contacts?: PythonContactRow[];
};

function splitFirstLast(display: string): { firstName: string; lastName: string } {
  const parts = display.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: "Contact", lastName: "User" };
  if (parts.length === 1) return { firstName: parts[0]!, lastName: "User" };
  return { firstName: parts[0]!, lastName: parts[parts.length - 1]! };
}

function guessEmailLocal(first: string, last: string): string {
  const f = first.toLowerCase().replace(/[^a-z]/g, "");
  const l = last.toLowerCase().replace(/[^a-z]/g, "");
  return `${f}.${l}`;
}

function inferContactType(text: string): ContactType {
  const t = text.toLowerCase();
  if (/recruit|talent|people|hr |human resources|staffing/.test(t)) {
    return "RECRUITER";
  }
  if (/manager|director|vp |head of|lead\b/.test(t)) {
    return "HIRING_MANAGER";
  }
  if (/engineer|developer|scientist|architect/.test(t)) {
    return "TEAM_MEMBER";
  }
  return "OTHER";
}

function rowToSeed(row: PythonContactRow, job: Job, mailDomain: string): HeuristicContactSeed {
  const display = (row.full_name ?? "").trim() || "Contact";
  const { firstName, lastName } = splitFirstLast(display);
  const rawLi = row.linkedin_url?.trim();
  const linkedinUrl = rawLi ? normalizeLinkedInProfileUrl(rawLi) : null;
  let email = (row.email ?? "").trim();
  if (!email && mailDomain) {
    email = `${guessEmailLocal(firstName, lastName)}@${mailDomain}`;
  }
  if (!email) {
    email = `unknown.${Math.random().toString(36).slice(2, 10)}@${mailDomain || "company.com"}`;
  }
  const title = (row.title ?? "").trim() || "Professional contact";
  const contactType = inferContactType(`${title} ${display}`);
  const note = (row.confidence_note ?? "").trim();
  const src = (row.source ?? "").trim();

  return {
    fullName: display,
    firstName,
    lastName,
    title,
    email,
    contactType,
    relevanceScore: 92,
    reachabilityScore: 74,
    confidenceScore: 88,
    linkedinUrl,
    discoveryChannel: "python",
    contextSummary: [
      note || `Python contact-discovery (${src || "pipeline"})`,
      `${job.companyName} — ${job.title}`,
    ].join(". "),
  };
}

function parseDiscoveryStdout(stdout: string): PythonContactRow[] {
  const trimmed = stdout.trim();
  const json = JSON.parse(trimmed) as PythonDiscoveryJson;
  return json.contacts ?? [];
}

/**
 * When `CONTACT_DISCOVERY_SCRIPT` is set (absolute path to `discover_contacts.py`),
 * runs the Python CLI and returns mapped seeds. On failure or empty output, returns `null`
 * so callers can fall back to TypeScript discovery.
 */
export async function discoverContactSeedsViaPythonCli(
  job: Job,
): Promise<HeuristicContactSeed[] | null> {
  const scriptPath = process.env.CONTACT_DISCOVERY_SCRIPT?.trim();
  if (!scriptPath) {
    return null;
  }

  const mailDomain = guessEmailDomain(job.companyName, job.companyDomain);

  try {
    const pythonBin = process.env.CONTACT_DISCOVERY_PYTHON?.trim() || "python3";
    const scriptAbs = resolve(scriptPath);
    const cwd = dirname(scriptAbs);
    const aboutUrls = careersPageUrls(job.companyDomain);

    const args: string[] = [
      scriptAbs,
      "--company",
      job.companyName,
      "--job-title",
      job.title,
      "--mail-domain",
      mailDomain,
    ];
    for (const u of aboutUrls) {
      args.push("--about-url", u);
    }
    if (process.env.SERPAPI_KEY?.trim()) {
      args.push("--serp");
    }

    const timeoutMs = Math.min(
      Math.max(Number(process.env.CONTACT_DISCOVERY_TIMEOUT_MS) || 120_000, 15_000),
      300_000,
    );

    const { stdout, stderr, code } = await runPythonProcess(pythonBin, args, cwd, timeoutMs);
    if (code !== 0) {
      console.error(
        "[contact-discovery] Python exited non-zero",
        code,
        stderr.slice(0, 500),
      );
      return null;
    }

    let rows: PythonContactRow[];
    try {
      rows = parseDiscoveryStdout(stdout);
    } catch (e) {
      console.error("[contact-discovery] Invalid JSON from Python", e, stdout.slice(0, 400));
      return null;
    }

    if (!rows.length) {
      return [];
    }

    return rows.slice(0, 5).map((row) => rowToSeed(row, job, mailDomain));
  } catch (e) {
    console.error("[contact-discovery] Python runner failed", e);
    return null;
  }
}

function runPythonProcess(
  pythonBin: string,
  args: string[],
  cwd: string,
  timeoutMs: number,
): Promise<{ stdout: string; stderr: string; code: number | null }> {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(pythonBin, args, {
      cwd,
      env: process.env,
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error(`Python discovery timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    child.stdout?.on("data", (d: Buffer) => {
      stdout += d.toString("utf8");
    });
    child.stderr?.on("data", (d: Buffer) => {
      stderr += d.toString("utf8");
    });
    child.on("error", (e) => {
      clearTimeout(timer);
      reject(e);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolvePromise({ stdout, stderr, code });
    });
  });
}
