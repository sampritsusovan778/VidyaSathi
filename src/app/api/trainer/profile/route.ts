import { NextResponse } from "next/server";
import { requireApprovedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const { user, errorResponse } = await requireApprovedUser(["TRAINER"]);
  if (errorResponse || !user) return errorResponse!;

  const profile = await prisma.trainerProfile.findUnique({
    where: { userId: user.id },
  });

  return NextResponse.json({ profile });
}

export async function PATCH(request: Request) {
  const { user, errorResponse } = await requireApprovedUser(["TRAINER"]);
  if (errorResponse || !user) return errorResponse!;

  const body = await request.json().catch(() => ({}));
  const qualifications = String(body.qualifications ?? "").trim();
  const experienceYears = Math.max(
    0,
    Number.parseInt(String(body.experienceYears ?? "0"), 10) || 0
  );
  const subjectExpertiseTags = String(body.subjectExpertiseTags ?? "").trim();
  const bio = body.bio !== undefined ? String(body.bio).trim() : null;
  const bioHi = body.bioHi !== undefined ? String(body.bioHi).trim() : null;

  const profile = await prisma.trainerProfile.upsert({
    where: { userId: user.id },
    update: {
      qualifications,
      experienceYears,
      subjectExpertiseTags,
      ...(bio !== null ? { bio } : {}),
      ...(bioHi !== null ? { bioHi } : {}),
    },
    create: {
      userId: user.id,
      qualifications,
      experienceYears,
      subjectExpertiseTags,
      bio,
      bioHi,
    },
  });

  return NextResponse.json({ profile });
}
