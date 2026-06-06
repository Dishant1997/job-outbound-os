import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import {
  inferGoogleJobRemoteType,
  parseGoogleCareersMarkdownExport,
} from "./google-careers-markdown";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

describe("parseGoogleCareersMarkdownExport", () => {
  it("parses bundled Google careers sample export", () => {
    const md = readFileSync(
      path.join(__dirname, "fixtures", "google-careers-results-sample.md"),
      "utf8",
    );
    const jobs = parseGoogleCareersMarkdownExport(md);
    expect(jobs.length).toBeGreaterThanOrEqual(10);
    const first = jobs[0];
    expect(first?.title).toContain("Software Engineering Manager");
    expect(first?.location).toContain("Mountain View");
    expect(first?.descriptionRaw.length).toBeGreaterThan(40);
    expect(first?.sourceJobId.length).toBeGreaterThan(8);
  });

  it("classifies remote vs onsite heuristically", () => {
    expect(inferGoogleJobRemoteType("Remote (US)")).toBe("REMOTE");
    expect(inferGoogleJobRemoteType("Mountain View, CA, USA")).toBe("ONSITE");
  });
});
