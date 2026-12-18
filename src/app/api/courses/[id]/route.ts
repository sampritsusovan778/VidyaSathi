import { NextResponse } from "next/server";
import { requireApprovedUser } from "@/lib/auth";
import { resolveSubjectHi } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApprovedUser(["TRAINER", "ADMIN"]);
  if (errorResponse || !user) return errorResponse!;

  const { id } = await context.params;
  const existing = await prisma.course.findUnique({
    where: { id },
    include: { modules: { select: { orderIndex: true }, orderBy: { orderIndex: "desc" }, take: 1 } },
  });
  if (!existing) {
    return NextResponse.json({ error: "Course not found." }, { status: 404 });
  }
  if (user.role !== "ADMIN" && existing.trainerId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const data: {
    title?: string;
    titleHi?: string;
    description?: string;
    descriptionHi?: string;
    subject?: string;
    subjectHi?: string;
    level?: string;
    durationHours?: number;
    isPublished?: boolean;
  } = {};

  if (body.title !== undefined) {
    const t = String(body.title).trim();
    if (!t) {
      return NextResponse.json({ error: "Title cannot be empty." }, { status: 400 });
    }
    data.title = t;
    if (body.titleHi === undefined && existing.titleHi === existing.title) {
      data.titleHi = t;
    }
  }
  if (body.titleHi !== undefined) {
    data.titleHi = String(body.titleHi).trim() || data.title || existing.titleHi;
  }
  if (body.description !== undefined) {
    const d = String(body.description).trim();
    if (!d) {
      return NextResponse.json(
        { error: "Description cannot be empty." },
        { status: 400 }
      );
    }
    data.description = d;
    if (
      body.descriptionHi === undefined &&
      existing.descriptionHi === existing.description
    ) {
      data.descriptionHi = d;
    }
  }
  if (body.descriptionHi !== undefined) {
    data.descriptionHi =
      String(body.descriptionHi).trim() ||
      data.description ||
      existing.descriptionHi;
  }
  if (body.subject !== undefined) {
    const s = String(body.subject).trim();
    if (s) {
      data.subject = s;
      data.subjectHi = resolveSubjectHi(s, body.subjectHi);
    }
  } else if (body.subjectHi !== undefined) {
    data.subjectHi = resolveSubjectHi(existing.subject, body.subjectHi);
  }
  if (body.level !== undefined) {
    data.level = String(body.level).trim() || existing.level;
  }
  if (body.durationHours !== undefined) {
    data.durationHours = Math.max(
      0.5,
      Number.parseFloat(String(body.durationHours)) || existing.durationHours
    );
  }
  if (body.isPublished !== undefined) {
    data.isPublished = Boolean(body.isPublished);
  }

  let newModuleData: {
    orderIndex: number;
    title: string;
    titleHi: string;
    contentType: string;
    contentUrl: string | null;
    body: string;
    bodyHi: string;
    durationMin: number;
  } | null = null;

  if (body.newModule && typeof body.newModule === "object") {
    const m = body.newModule as Record<string, unknown>;
    const mTitle = String(m.title ?? "").trim();
    const mBody = String(m.body ?? "").trim();
    if (mTitle && mBody) {
      const maxOrder = existing.modules[0]?.orderIndex ?? 0;
      const rawType = String(m.contentType ?? "READING").toUpperCase();
      newModuleData = {
        orderIndex: maxOrder + 1,
        title: mTitle,
        titleHi: String(m.titleHi ?? "").trim() || mTitle,
        contentType: ["READING", "VIDEO", "PPT", "PDF"].includes(rawType)
          ? rawType
          : "READING",
        contentUrl: m.contentUrl ? String(m.contentUrl).trim() || null : null,
        body: mBody,
        bodyHi: String(m.bodyHi ?? "").trim() || mBody,
        durationMin: Math.max(
          5,
          Number.parseInt(String(m.durationMin ?? "20"), 10) || 20
        ),
      };
    }
  }

  const course = await prisma.course.update({
    where: { id },
    data: {
      ...data,
      ...(newModuleData ? { modules: { create: newModuleData } } : {}),
    },
    include: {
      competency: { select: { id: true, code: true, title: true, titleHi: true } },
      _count: { select: { modules: true, enrollments: true } },
    },
  });

  return NextResponse.json({ course });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApprovedUser(["TRAINER", "ADMIN"]);
  if (errorResponse || !user) return errorResponse!;

  const { id } = await context.params;
  const existing = await prisma.course.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Course not found." }, { status: 404 });
  }
  if (user.role !== "ADMIN" && existing.trainerId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.course.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
