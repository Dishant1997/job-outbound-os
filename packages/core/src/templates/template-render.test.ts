import { describe, expect, it } from "vitest";

import { interpolateTemplate } from "./template-render";

describe("interpolateTemplate", () => {
  it("replaces known tokens", () => {
    const out = interpolateTemplate("Hi {{firstName}} at {{companyName}}", {
      firstName: "Alex",
      companyName: "Acme",
    });
    expect(out).toBe("Hi Alex at Acme");
  });

  it("uses empty string for missing tokens", () => {
    expect(interpolateTemplate("{{a}} and {{b}}", { a: "1" })).toBe("1 and ");
  });

  it("trims token whitespace", () => {
    expect(
      interpolateTemplate("{{  firstName  }}", { firstName: "x" }),
    ).toBe("x");
  });
});
