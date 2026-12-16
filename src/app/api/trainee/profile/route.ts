import { NextResponse } from "next/server";
import { requireApprovedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const { user, errorResponse } = await requireApprovedUser(["TRAINEE"]);
  if (errorResponse || !user) return errorResponse!;

  const profile = await prisma.traineeProfile.findUnique({
    where: { userId: user.id },
  });

  return NextResponse.json({ profile });
}

export async function PATCH(request: Request) {
  const { user, errorResponse } = await requireApprovedUser(["TRAINEE"]);
  if (errorResponse || !user) return errorResponse!;

  const body = await request.json().catch(() => ({}));
  const qualifications = String(body.qualifications ?? "").trim();
  const workExperience = String(body.workExperience ?? "").trim();
  const interests = String(body.interests ?? "").trim();
  const skills = String(body.skills ?? "").trim();

  let certificatesJson = "[]";
  if (Array.isArray(body.certificates)) {
    const cleaned = body.certificates
      .map((item: unknown) => String(item ?? "").trim())
      .filter(Boolean);
    certificatesJson = JSON.stringify(cleaned);
  } else if (typeof body.certificates === "string") {
    try {
      const parsed = JSON.parse(body.certificates);
      certificatesJson = JSON.stringify(Array.isArray(parsed) ? parsed : []);
    } catch {
      const lines = body.certificates
        .split(/\r?\n|,/)
        .map((s: string) => s.trim())
        .filter(Boolean);
      certificatesJson = JSON.stringify(lines);
    }
  }

  const profile = await prisma.traineeProfile.upsert({
    where: { userId: user.id },
    update: {
      qualifications,
      workExperience,
      interests,
      skills,
      certificates: certificatesJson,
    },
    create: {
      userId: user.id,
      qualifications,
      workExperience,
      interests,
      skills,
      certificates: certificatesJson,
    },
  });

  return NextResponse.json({ profile });
}
