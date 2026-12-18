import { NextResponse } from "next/server";
import { requireApprovedUser } from "@/lib/auth";
import { resolveSubjectHi } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const { user, errorResponse } = await requireApprovedUser();
  if (errorResponse || !user) return errorResponse!;

  const { searchParams } = new URL(request.url);
  const subject = searchParams.get("subject")?.trim();
  const query = searchParams.get("q")?.trim();

  const courses = await prisma.course.findMany({
    where: {
      isPublished: true,
      ...(subject && subject !== "ALL" ? { subject } : {}),
      ...(query
        ? {
            OR: [
              { title: { contains: query, mode: "insensitive" } },
              { titleHi: { contains: query, mode: "insensitive" } },
              { code: { contains: query, mode: "insensitive" } },
              { subject: { contains: query, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      trainer: {
        select: {
          id: true,
          name: true,
          nameHi: true,
          department: true,
          trainerProfile: {
            select: { rating: true, subjectExpertiseTags: true },
          },
        },
      },
      competency: {
        select: { id: true, code: true, title: true, titleHi: true },
      },
      enrollments: {
        where: { userId: user.id },
        select: {
          id: true,
          status: true,
          progressPct: true,
          completedModuleIds: true,
        },
      },
      _count: {
        select: { modules: true, feedbacks: true, assessments: true },
      },
    },
    orderBy: { code: "asc" },
  });

  return NextResponse.json({ courses });
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApprovedUser(["TRAINER", "ADMIN"]);
  if (errorResponse || !user) return errorResponse!;

  const body = await request.json().catch(() => ({}));
  const code = String(body.code ?? "")
    .trim()
    .toUpperCase();
  const title = String(body.title ?? "").trim();
  const titleHi = String(body.titleHi ?? "").trim() || title;
  const description = String(body.description ?? "").trim();
  const descriptionHi = String(body.descriptionHi ?? "").trim() || description;
  const subject = String(body.subject ?? "").trim();
  const subjectHi = resolveSubjectHi(subject, body.subjectHi);
  const level = String(body.level ?? "Intermediate").trim() || "Intermediate";
  const durationHours = Math.max(
    0.5,
    Number.parseFloat(String(body.durationHours ?? "4")) || 4
  );
  const competencyId = body.competencyId
    ? String(body.competencyId).trim()
    : null;
  const modulesInput = Array.isArray(body.modules) ? body.modules : [];

  if (!code || !title || !description || !subject || modulesInput.length === 0) {
    return NextResponse.json(
      {
        error:
          "Course code, title, description, subject, and at least 1 module are required.",
      },
      { status: 400 }
    );
  }

  type ValidModule = {
    orderIndex: number;
    title: string;
    titleHi: string;
    contentType: string;
    contentUrl: string | null;
    body: string;
    bodyHi: string;
    durationMin: number;
  };

  const validModules: ValidModule[] = modulesInput
    .map((m: Record<string, unknown>, idx: number): ValidModule | null => {
      const mTitle = String(m.title ?? "").trim();
      const mBody = String(m.body ?? "").trim();
      if (!mTitle || !mBody) return null;
      const mTitleHi = String(m.titleHi ?? "").trim() || mTitle;
      const mBodyHi = String(m.bodyHi ?? "").trim() || mBody;
      const rawType = String(m.contentType ?? "READING").toUpperCase();
      const contentType = ["READING", "VIDEO", "PPT", "PDF"].includes(rawType)
        ? rawType
        : "READING";
      const contentUrl = m.contentUrl ? String(m.contentUrl).trim() : null;
      const durationMin = Math.max(
        5,
        Number.parseInt(String(m.durationMin ?? "20"), 10) || 20
      );

      return {
        orderIndex: idx + 1,
        title: mTitle,
        titleHi: mTitleHi,
        contentType,
        contentUrl: contentUrl || null,
        body: mBody,
        bodyHi: mBodyHi,
        durationMin,
      };
    })
    .filter((m: ValidModule | null): m is ValidModule => m !== null);

  if (validModules.length === 0) {
    return NextResponse.json(
      { error: "Each module requires a title and content body." },
      { status: 400 }
    );
  }

  const existing = await prisma.course.findUnique({ where: { code } });
  if (existing) {
    return NextResponse.json(
      { error: `Course code "${code}" already exists.` },
      { status: 409 }
    );
  }

  const course = await prisma.course.create({
    data: {
      code,
      title,
      titleHi,
      description,
      descriptionHi,
      subject,
      subjectHi,
      level,
      durationHours,
      isPublished: true,
      trainerId: user.id,
      competencyId: competencyId || null,
      modules: {
        create: validModules,
      },
    },
    include: {
      competency: { select: { id: true, code: true, title: true, titleHi: true } },
      _count: { select: { modules: true, enrollments: true } },
    },
  });

  return NextResponse.json({ course }, { status: 201 });
}
