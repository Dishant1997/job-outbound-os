import { describe, expect, it } from "vitest";

import {
  computeJobNormalizedHash,
  getStaticFeedJobs,
} from "./job-ingestion";

describe("job ingestion (static feed)", () => {
  it("computes stable normalized hashes", () => {
    const a = computeJobNormalizedHash("static_feed_v1", "static-feed-1");
    const b = computeJobNormalizedHash("static_feed_v1", "static-feed-1");
    const c = computeJobNormalizedHash("static_feed_v1", "static-feed-2");
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(a.startsWith("job-outbound-os:ingest:")).toBe(true);
  });

  it("exposes bundled provider rows", () => {
    const rows = getStaticFeedJobs();
    expect(rows.length).toBeGreaterThanOrEqual(3);
    expect(rows[0]?.sourceJobId).toBeTruthy();
    expect(rows[0]?.title.length).toBeGreaterThan(3);
  });
});
