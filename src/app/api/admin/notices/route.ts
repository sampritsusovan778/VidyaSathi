import { NextResponse } from "next/server";
import { NoticeCategory } from "@prisma/client";
import { requireApprovedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const VALID_CATEGORIES = new Set<NoticeCategory>([
  "NOTIFICATION",
  "ANNOUNCEMENT",
  "ACHIEVEMENT",
  "NEW_CONTENT",
]);

export async function GET() {
  const { errorResponse } = await requireApprovedUser(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const notices = await prisma.homepageNotice.findMany({
    orderBy: [{ isPinned: "desc" }, { publishedAt: "desc" }],
  });

  return NextResponse.json({ notices });
}

export async function POST(request: Request) {
  const { errorResponse } = await requireApprovedUser(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => ({}));
  const categoryRaw = String(body.category ?? "ANNOUNCEMENT").toUpperCase();
  const category: NoticeCategory = VALID_CATEGORIES.has(
    categoryRaw as NoticeCategory
  )
    ? (categoryRaw as NoticeCategory)
    : "ANNOUNCEMENT";

  const title = String(body.title ?? "").trim();
  const titleHi = String(body.titleHi ?? title).trim();
  const summary = String(body.summary ?? "").trim();
  const summaryHi = String(body.summaryHi ?? summary).trim();
  const badge = String(body.badge ?? category).trim();
  const badgeHi = String(body.badgeHi ?? badge).trim();
  const isPinned = Boolean(body.isPinned);

  if (!title || !summary) {
    return NextResponse.json(
      { error: "Title and summary are required." },
      { status: 400 }
    );
  }

  const notice = await prisma.homepageNotice.create({
    data: {
      category,
      title,
      titleHi: titleHi || title,
      summary,
      summaryHi: summaryHi || summary,
      badge: badge || category,
      badgeHi: badgeHi || badge || category,
      isPinned,
    },
  });

  return NextResponse.json({ notice }, { status: 201 });
}
