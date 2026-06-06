import { auth } from "@clerk/nextjs/server";
import {
  getTemplateForUser,
  updateUserTemplate,
} from "@job-outbound/core";
import { patchTemplateBodySchema } from "@job-outbound/validation";
import { NextResponse } from "next/server";

import { getAppUserIdFromSession } from "@/lib/api-user";

export const dynamic = "force-dynamic";

type RouteParams = { params: Promise<{ templateId: string }> };

export async function GET(_request: Request, context: RouteParams) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = await getAppUserIdFromSession();
  if (!userId) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const { templateId } = await context.params;
  const template = await getTemplateForUser(userId, templateId);
  if (!template) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ template });
}

export async function PATCH(request: Request, context: RouteParams) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = await getAppUserIdFromSession();
  if (!userId) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const { templateId } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = patchTemplateBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid body", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const updated = await updateUserTemplate(userId, templateId, parsed.data);
  if (!updated) {
    return NextResponse.json(
      { error: "Not found or cannot edit system template" },
      { status: 404 },
    );
  }

  return NextResponse.json({ template: updated });
}
