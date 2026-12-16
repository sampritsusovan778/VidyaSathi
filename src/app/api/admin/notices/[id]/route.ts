import { NextResponse } from "next/server";
import { NoticeCategory } from "@prisma/client";
import { requireApprovedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireApprovedUser(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));

  const data: {
    category?: NoticeCategory;
    title?: string;
    titleHi?: string;
    summary?: string;
    summaryHi?: string;
    badge?: string;
    badgeHi?: string;
    isPinned?: boolean;
  } = {};

  if (
    body.category &&
    ["NOTIFICATION", "ANNOUNCEMENT", "ACHIEVEMENT", "NEW_CONTENT"].includes(
      String(body.category).toUpperCase()
    )
  ) {
    data.category = String(body.category).toUpperCase() as NoticeCategory;
  }
  if (body.title !== undefined) data.title = String(body.title).trim();
  if (body.titleHi !== undefined) data.titleHi = String(body.titleHi).trim();
  if (body.summary !== undefined) data.summary = String(body.summary).trim();
  if (body.summaryHi !== undefined)
    data.summaryHi = String(body.summaryHi).trim();
  if (body.badge !== undefined) data.badge = String(body.badge).trim();
  if (body.badgeHi !== undefined) data.badgeHi = String(body.badgeHi).trim();
  if (body.isPinned !== undefined) data.isPinned = Boolean(body.isPinned);

  const notice = await prisma.homepageNotice.update({
    where: { id },
    data,
  });

  return NextResponse.json({ notice });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireApprovedUser(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  await prisma.homepageNotice.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
