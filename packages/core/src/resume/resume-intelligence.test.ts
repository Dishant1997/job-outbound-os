import { describe, expect, it } from "vitest";

import { parseResumeTextToStructured } from "./resume-intelligence";

describe("parseResumeTextToStructured", () => {
  it("extracts contacts and headline", () => {
    const text = `
jane@example.com | (415) 555-0100
Senior Software Engineer

Skills
TypeScript, Python, Go

Experience

Engineer at Acme Inc
Shipped the billing service.

Staff Engineer | Beta LLC
2020 - 2023
Led platform migrations.

Education
BS Computer Science — State University
`;
    const r = parseResumeTextToStructured(text);
    expect(r.kind).toBe("resume_intelligence_v1");
    expect(r.contacts.emails).toContain("jane@example.com");
    expect(r.contacts.phones.length).toBeGreaterThan(0);
    expect(r.headline).toMatch(/Senior Software Engineer/);
    expect(r.skills).toEqual(expect.arrayContaining(["TypeScript", "Python", "Go"]));
    expect(r.experience.length).toBe(2);
    expect(r.experience[0]?.title).toMatch(/Engineer/);
    expect(r.experience[0]?.company).toMatch(/Acme/);
    expect(r.education.length).toBeGreaterThanOrEqual(1);
    expect(r.meta.lineCount).toBeGreaterThan(5);
    expect(r.meta.previewLines.length).toBeLessThanOrEqual(12);
  });

  it("uses first substantive line as headline when no email on first line", () => {
    const r = parseResumeTextToStructured("Product Manager\n\nSkills\nSQL");
    expect(r.headline).toBe("Product Manager");
    expect(r.skills).toContain("SQL");
  });

  it("returns empty structure for whitespace", () => {
    const r = parseResumeTextToStructured("   \n\t  ");
    expect(r.kind).toBe("resume_intelligence_v1");
    expect(r.headline).toBeNull();
    expect(r.skills).toEqual([]);
    expect(r.experience).toEqual([]);
    expect(r.meta.charCount).toBe(0);
  });
});
