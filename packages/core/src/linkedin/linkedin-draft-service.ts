import type { Contact, GeneratedDraft, Job } from "@prisma/client";

import { prisma } from "@job-outbound/db";

export type LinkedInDraftKind = "connection" | "followup";

/** Pure helper for tests and reuse. */
export function buildLinkedInDraftText(
  contact: Pick<Contact, "fullName" | "firstName" | "companyName" | "title">,
  job: Pick<Job, "title" | "companyName"> | null,
  kind: LinkedInDraftKind,
): { subject: string; body: string } {
  const first =
    contact.firstName?.trim() ||
    contact.fullName.trim().split(/\s+/)[0] ||
    "there";
  const company = contact.companyName;
  const role = contact.title?.trim() || "your team";
  const jobContext = job?.title
    ? `${job.title} at ${job.companyName}`
    : `${role} at ${company}`;

  if (kind === "connection") {
    return {
      subject: `Connect — ${company}`,
      body: `Hi ${first},

I came across your profile and your work at ${company}. I'm exploring roles aligned with ${jobContext} and would value staying connected here on LinkedIn.

Best`,
    };
  }

  return {
    subject: `Follow-up — ${company}`,
    body: `Hi ${first},

Following up on my connection request—I'm still very interested in ${jobContext} and would appreciate any guidance you might share when you have a moment.

Thank you`,
  };
}

export async function createLinkedInDraftForContact(
  userId: string,
  contactId: string,
  kind: LinkedInDraftKind,
): Promise<
  | { ok: true; draft: GeneratedDraft }
  | { ok: false; error: string; status: number }
> {
  const contact = await prisma.contact.findFirst({
    where: { id: contactId, userId },
    include: {
      job: {
        select: { id: true, title: true, companyName: true },
      },
    },
  });

  if (!contact) {
    return { ok: false, error: "Contact not found", status: 404 };
  }

  if (!contact.linkedinUrl?.trim()) {
    return {
      ok: false,
      error: "Add a LinkedIn URL on this contact to use LinkedIn assist.",
      status: 400,
    };
  }

  const { subject, body } = buildLinkedInDraftText(
    contact,
    contact.job,
    kind,
  );

  const draft = await prisma.generatedDraft.create({
    data: {
      userId,
      contactId: contact.id,
      jobId: contact.jobId,
      channel: "LINKEDIN",
      subject,
      body,
      generationMode: "TEMPLATE_ONLY",
      status: "DRAFT",
    },
  });

  await prisma.contact.update({
    where: { id: contact.id },
    data: { linkedinLastNoteAt: new Date() },
  });

  return { ok: true, draft };
}
