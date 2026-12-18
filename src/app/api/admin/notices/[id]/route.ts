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
    linkUrl?: string | null;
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
  if (body.linkUrl !== undefined) {
    const cleaned = body.linkUrl ? String(body.linkUrl).trim() : "";
    if (cleaned && !cleaned.startsWith("/") && !cleaned.startsWith("https://")) {
      return NextResponse.json(
        { error: "Notice link URL must start with / or https://." },
        { status: 400 }
      );
    }
    data.linkUrl = cleaned || null;
  }
  if (body.isPinned !== undefined) data.isPinned = Boolean(body.isPinned);

  try {
    const notice = await prisma.homepageNotice.update({
      where: { id },
      data,
    });
    return NextResponse.json({ notice });
  } catch {
    return NextResponse.json({ error: "Notice not found." }, { status: 404 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireApprovedUser(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  try {
    await prisma.homepageNotice.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Notice not found." }, { status: 404 });
  }
}
