import { describe, expect, it } from "vitest";

import { discoverContactSeedsViaPythonCli } from "./python-contact-discovery";
import type { Job } from "@prisma/client";

const baseJob = {
  id: "j1",
  companyName: "Acme",
  title: "Engineer",
  companyDomain: "acme.com",
} as unknown as Job;

describe("python-contact-discovery", () => {
  it("returns null when CONTACT_DISCOVERY_SCRIPT is not set", async () => {
    const prev = process.env.CONTACT_DISCOVERY_SCRIPT;
    delete process.env.CONTACT_DISCOVERY_SCRIPT;
    await expect(discoverContactSeedsViaPythonCli(baseJob)).resolves.toBeNull();
    if (prev !== undefined) process.env.CONTACT_DISCOVERY_SCRIPT = prev;
  });
});
