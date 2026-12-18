import { NextResponse } from "next/server";
import { ResourceType } from "@prisma/client";
import { requireApprovedUser } from "@/lib/auth";
import { isValidAssetUrl, resolveSubjectHi } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const { errorResponse } = await requireApprovedUser();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const subject = searchParams.get("subject")?.trim();
  const type = searchParams.get("type")?.trim();

  const resources = await prisma.trainerLibraryResource.findMany({
    where: {
      ...(subject && subject !== "ALL" ? { subject } : {}),
      ...(type && type !== "ALL" ? { resourceType: type as ResourceType } : {}),
    },
    include: {
      trainer: { select: { id: true, name: true, nameHi: true, department: true } },
      course: { select: { id: true, code: true, title: true, titleHi: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ resources });
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApprovedUser(["TRAINER", "ADMIN"]);
  if (errorResponse || !user) return errorResponse!;

  const body = await request.json().catch(() => ({}));
  const title = String(body.title ?? "").trim();
  const titleHi = String(body.titleHi ?? title).trim();
  const subject = String(body.subject ?? "").trim();
  const subjectHi = resolveSubjectHi(subject, body.subjectHi);
  const url = String(body.url ?? "").trim();
  const description = String(body.description ?? "").trim();
  const descriptionHi = String(body.descriptionHi ?? description).trim();
  const fileSizeLabel = body.fileSizeLabel
    ? String(body.fileSizeLabel).trim()
    : null;
  const courseId = body.courseId ? String(body.courseId).trim() : null;
  const rawType = String(body.resourceType ?? "STUDY_MATERIAL").toUpperCase();

  const validTypes: ResourceType[] = ["VIDEO", "PPT", "PDF", "STUDY_MATERIAL"];
  const resourceType: ResourceType = validTypes.includes(rawType as ResourceType)
    ? (rawType as ResourceType)
    : "STUDY_MATERIAL";

  if (!title || !subject || !url) {
    return NextResponse.json(
      { error: "Title, subject, and URL or uploaded file are required." },
      { status: 400 }
    );
  }

  if (!isValidAssetUrl(url)) {
    return NextResponse.json(
      {
        error:
          "Please provide a valid https:// URL or an uploaded /uploads/ or /resources/ asset path.",
      },
      { status: 400 }
    );
  }

  const resource = await prisma.trainerLibraryResource.create({
    data: {
      title,
      titleHi: titleHi || title,
      resourceType,
      subject,
      subjectHi: subjectHi || subject,
      url,
      description: description || `${resourceType} resource for ${subject}`,
      descriptionHi:
        descriptionHi || description || `${subjectHi || subject} अध्ययन सामग्री`,
      fileSizeLabel,
      trainerId: user.id,
      courseId: courseId || null,
    },
    include: {
      trainer: { select: { id: true, name: true, nameHi: true } },
      course: { select: { id: true, code: true, title: true, titleHi: true } },
    },
  });

  return NextResponse.json({ resource }, { status: 201 });
}
