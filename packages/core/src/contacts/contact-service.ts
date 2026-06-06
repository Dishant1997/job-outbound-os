import { type Contact, type ContactContext, Prisma } from "@prisma/client";
import type { ContactListQuery, PatchContactBody } from "@job-outbound/validation";

import { prisma } from "@job-outbound/db";

import { buildHeuristicContactSeeds, rankHeuristicContactSeeds } from "./heuristic-contacts";
import {
  discoverPublicWebContactSeeds,
  mergeDiscoverySeeds,
} from "./public-web-discovery";
import { discoverContactSeedsViaPythonCli } from "./python-contact-discovery";

export type ContactListFilters = {
  jobId?: string;
  contactType?: Contact["contactType"];
  confidenceMin?: number;
  search?: string;
  page: number;
  pageSize: number;
};

export function contactListQueryToFilters(
  q: ContactListQuery,
): ContactListFilters {
  return {
    jobId: q.jobId,
    contactType: q.contactType,
    confidenceMin: q.confidenceMin,
    search: q.search,
    page: q.page,
    pageSize: q.pageSize,
  };
}

export async function userHasJobMatch(
  userId: string,
  jobId: string,
): Promise<boolean> {
  const row = await prisma.jobMatch.findFirst({
    where: { userId, jobId },
    select: { id: true },
  });
  return !!row;
}

export async function listContactsForUser(
  userId: string,
  filters: ContactListFilters,
): Promise<{ items: Contact[]; total: number }> {
  const where: Prisma.ContactWhereInput = { userId };

  if (filters.jobId) {
    where.jobId = filters.jobId;
  }
  if (filters.contactType) {
    where.contactType = filters.contactType;
  }
  if (filters.confidenceMin !== undefined) {
    where.confidenceScore = { gte: filters.confidenceMin };
  }
  if (filters.search?.trim()) {
    const q = filters.search.trim();
    where.OR = [
      { fullName: { contains: q, mode: "insensitive" } },
      { companyName: { contains: q, mode: "insensitive" } },
      { title: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
    ];
  }

  const [items, total] = await prisma.$transaction([
    prisma.contact.findMany({
      where,
      orderBy: [{ confidenceScore: "desc" }, { updatedAt: "desc" }],
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
    }),
    prisma.contact.count({ where }),
  ]);

  return { items, total };
}

export async function getContactWithContextsForUser(
  userId: string,
  contactId: string,
): Promise<(Contact & { contexts: ContactContext[] }) | null> {
  const row = await prisma.contact.findFirst({
    where: { id: contactId, userId },
    include: {
      contexts: { orderBy: { fetchedAt: "desc" } },
    },
  });
  return row;
}

export async function patchContactForUser(
  userId: string,
  contactId: string,
  patch: PatchContactBody,
): Promise<Contact | null> {
  const existing = await prisma.contact.findFirst({
    where: { id: contactId, userId },
  });
  if (!existing) {
    return null;
  }
  return prisma.contact.update({
    where: { id: contactId },
    data: {
      ...(patch.linkedinWorkflowStatus !== undefined
        ? { linkedinWorkflowStatus: patch.linkedinWorkflowStatus }
        : {}),
    },
  });
}

async function createContactDiscoverySession(
  userId: string,
  jobId: string,
): Promise<{ id: string }> {
  const session = await prisma.contactDiscoverySession.create({
    data: {
      userId,
      jobId,
      status: "PENDING",
    },
    select: { id: true },
  });
  return { id: session.id };
}

/**
 * Returns an in-flight session if discovery is already queued or running; otherwise creates a new one.
 */
export async function startOrReuseContactDiscovery(
  userId: string,
  jobId: string,
): Promise<{ sessionId: string; status: "PENDING" | "PROCESSING" }> {
  const inflight = await prisma.contactDiscoverySession.findFirst({
    where: {
      userId,
      jobId,
      status: { in: ["PENDING", "PROCESSING"] },
    },
    orderBy: { createdAt: "desc" },
  });
  if (inflight) {
    const s = inflight.status;
    if (s === "PENDING" || s === "PROCESSING") {
      return { sessionId: inflight.id, status: s };
    }
  }
  const created = await createContactDiscoverySession(userId, jobId);
  return { sessionId: created.id, status: "PENDING" };
}

/**
 * Worker / inline processor: generates heuristic contacts for a discovery session.
 */
export async function processContactDiscoveryJob(sessionId: string): Promise<void> {
  const session = await prisma.contactDiscoverySession.findUnique({
    where: { id: sessionId },
    include: { job: true },
  });

  if (!session || !session.job) {
    return;
  }

  if (session.status === "COMPLETED") {
    return;
  }

  const { userId, jobId, job } = session;

  try {
    await prisma.contactDiscoverySession.update({
      where: { id: sessionId },
      data: { status: "PROCESSING", errorMessage: null },
    });

    const hasMatch = await userHasJobMatch(userId, jobId);
    if (!hasMatch) {
      await prisma.contactDiscoverySession.update({
        where: { id: sessionId },
        data: {
          status: "FAILED",
          errorMessage: "No job match for this user; refresh matches first.",
        },
      });
      return;
    }

    await prisma.contact.deleteMany({
      where: {
        userId,
        jobId,
        source: "HEURISTIC",
      },
    });

    const pythonSeeds = await discoverContactSeedsViaPythonCli(job);
    const publicSeeds =
      pythonSeeds !== null && pythonSeeds.length > 0
        ? pythonSeeds
        : await discoverPublicWebContactSeeds(job);
    const heuristicSeeds = rankHeuristicContactSeeds(
      buildHeuristicContactSeeds(job.companyName, job.companyDomain, job.title),
      job.title,
    );
    const merged = mergeDiscoverySeeds(publicSeeds, heuristicSeeds);
    const seeds = rankHeuristicContactSeeds(merged, job.title);

    for (const seed of seeds) {
      await prisma.contact.create({
        data: {
          userId,
          jobId,
          companyName: job.companyName,
          companyDomain: job.companyDomain,
          fullName: seed.fullName,
          firstName: seed.firstName,
          lastName: seed.lastName,
          title: seed.title,
          email: seed.email,
          linkedinUrl: seed.linkedinUrl?.trim() || null,
          emailVerificationStatus: "UNVERIFIED",
          source: "HEURISTIC",
          sourceRef: sessionId,
          contactType: seed.contactType,
          relevanceScore: seed.relevanceScore,
          reachabilityScore: seed.reachabilityScore,
          confidenceScore: seed.confidenceScore,
          enrichmentStatus: "NOT_STARTED",
          contexts: {
            create: {
              source:
                seed.discoveryChannel === "python"
                  ? "PYTHON_DISCOVERY_V1"
                  : seed.linkedinUrl
                    ? "PUBLIC_WEB_V1"
                    : "HEURISTIC_V1",
              summary: seed.contextSummary,
              currentRole: seed.title,
              fetchedAt: new Date(),
            },
          },
        },
      });
    }

    await prisma.contactDiscoverySession.update({
      where: { id: sessionId },
      data: { status: "COMPLETED", errorMessage: null },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Discovery failed";
    await prisma.contactDiscoverySession.update({
      where: { id: sessionId },
      data: { status: "FAILED", errorMessage: message },
    });
  }
}

export async function processContactEnrichmentJob(
  contactId: string,
): Promise<void> {
  const contact = await prisma.contact.findUnique({
    where: { id: contactId },
    include: { job: true },
  });

  if (!contact) {
    return;
  }

  try {
    await prisma.contact.update({
      where: { id: contactId },
      data: { enrichmentStatus: "PROCESSING" },
    });

    const company = contact.companyName;
    const role = contact.title ?? "this role";
    const summary = `Enriched snapshot: ${contact.fullName} is associated with ${company} (${role}). Public footprint is simulated for MVP—swap in Apify/LinkedIn enrichment later.`;

    await prisma.contactContext.create({
      data: {
        contactId,
        source: "ENRICH_HEURISTIC_V1",
        summary,
        currentRole: contact.title,
        professionalBackground: `Estimated background aligned with ${role} at ${company}.`,
        companyContextJson: { company, note: "Demo enrichment payload" },
        fetchedAt: new Date(),
      },
    });

    await prisma.contact.update({
      where: { id: contactId },
      data: { enrichmentStatus: "COMPLETED" },
    });
  } catch {
    await prisma.contact.update({
      where: { id: contactId },
      data: { enrichmentStatus: "FAILED" },
    });
  }
}

export async function getLatestDiscoverySessionForJob(
  userId: string,
  jobId: string,
) {
  return prisma.contactDiscoverySession.findFirst({
    where: { userId, jobId },
    orderBy: { createdAt: "desc" },
  });
}
