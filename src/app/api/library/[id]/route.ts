import { NextResponse } from "next/server";
import { ResourceType } from "@prisma/client";
import { requireApprovedUser } from "@/lib/auth";
import { isValidAssetUrl, resolveSubjectHi } from "@/lib/format";
import { prisma } from "@/lib/prisma";

const VALID_TYPES: ResourceType[] = ["VIDEO", "PPT", "PDF", "STUDY_MATERIAL"];

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApprovedUser(["TRAINER", "ADMIN"]);
  if (errorResponse || !user) return errorResponse!;

  const { id } = await context.params;
  const existing = await prisma.trainerLibraryResource.findUnique({
    where: { id },
  });

  if (!existing) {
    return NextResponse.json({ error: "Resource not found." }, { status: 404 });
  }
  if (user.role !== "ADMIN" && existing.trainerId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const data: {
    title?: string;
    titleHi?: string;
    subject?: string;
    subjectHi?: string;
    resourceType?: ResourceType;
    url?: string;
    description?: string;
    descriptionHi?: string;
    courseId?: string | null;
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
  if (body.subject !== undefined) {
    const s = String(body.subject).trim();
    if (s) {
      data.subject = s;
      data.subjectHi = resolveSubjectHi(s, body.subjectHi);
    }
  } else if (body.subjectHi !== undefined) {
    data.subjectHi = resolveSubjectHi(existing.subject, body.subjectHi);
  }
  if (body.resourceType !== undefined) {
    const rawType = String(body.resourceType).toUpperCase();
    if (VALID_TYPES.includes(rawType as ResourceType)) {
      data.resourceType = rawType as ResourceType;
    }
  }
  if (body.url !== undefined) {
    const u = String(body.url).trim();
    if (!u || !isValidAssetUrl(u)) {
      return NextResponse.json(
        {
          error:
            "Please provide a valid https:// URL or an uploaded /uploads/ or /resources/ asset path.",
        },
        { status: 400 }
      );
    }
    data.url = u;
  }
  if (body.description !== undefined) {
    const d = String(body.description).trim();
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
  if (body.courseId !== undefined) {
    data.courseId = body.courseId ? String(body.courseId).trim() : null;
  }

  const resource = await prisma.trainerLibraryResource.update({
    where: { id },
    data,
    include: {
      trainer: { select: { id: true, name: true, nameHi: true } },
      course: { select: { id: true, code: true, title: true, titleHi: true } },
    },
  });

  return NextResponse.json({ resource });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApprovedUser(["TRAINER", "ADMIN"]);
  if (errorResponse || !user) return errorResponse!;

  const { id } = await context.params;
  const existing = await prisma.trainerLibraryResource.findUnique({
    where: { id },
  });

  if (!existing) {
    return NextResponse.json({ error: "Resource not found." }, { status: 404 });
  }

  if (user.role !== "ADMIN" && existing.trainerId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.trainerLibraryResource.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
