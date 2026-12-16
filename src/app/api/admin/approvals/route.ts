import { NextResponse } from "next/server";
import { ApprovalStatus, Role } from "@prisma/client";
import { requireApprovedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const { errorResponse } = await requireApprovedUser(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      name: true,
      nameHi: true,
      role: true,
      approvalStatus: true,
      department: true,
      cadre: true,
      employeeCode: true,
      createdAt: true,
    },
    orderBy: [{ approvalStatus: "asc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ users });
}

export async function PATCH(request: Request) {
  const { user: currentUser, errorResponse } = await requireApprovedUser(["ADMIN"]);
  if (errorResponse || !currentUser) return errorResponse!;

  const body = await request.json().catch(() => ({}));
  const userId = String(body.userId || "").trim();
  const statusStr = body.approvalStatus
    ? String(body.approvalStatus).toUpperCase()
    : null;
  const roleStr = body.role ? String(body.role).toUpperCase() : null;

  if (!userId || (!statusStr && !roleStr)) {
    return NextResponse.json(
      { error: "userId and either approvalStatus or role are required." },
      { status: 400 }
    );
  }

  if (userId === currentUser.id) {
    return NextResponse.json(
      { error: "Cannot alter your own active Admin status or role." },
      { status: 400 }
    );
  }

  if (statusStr && !["APPROVED", "REJECTED", "PENDING"].includes(statusStr)) {
    return NextResponse.json(
      { error: "Invalid approvalStatus." },
      { status: 400 }
    );
  }

  if (roleStr && !["TRAINEE", "TRAINER", "ADMIN"].includes(roleStr)) {
    return NextResponse.json({ error: "Invalid role." }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(statusStr ? { approvalStatus: statusStr as ApprovalStatus } : {}),
      ...(roleStr ? { role: roleStr as Role } : {}),
    },
    select: {
      id: true,
      email: true,
      name: true,
      nameHi: true,
      role: true,
      approvalStatus: true,
      department: true,
      cadre: true,
      employeeCode: true,
      createdAt: true,
    },
  });

  // Ensure matching profile record exists when role changes
  if (roleStr === "TRAINEE") {
    await prisma.traineeProfile.upsert({
      where: { userId },
      update: {},
      create: {
        userId,
        qualifications: "Meteorological Officer",
        workExperience: "IMD Service",
        interests: "Operational Meteorology",
        skills: "Weather Forecasting",
      },
    });
  } else if (roleStr === "TRAINER") {
    await prisma.trainerProfile.upsert({
      where: { userId },
      update: {},
      create: {
        userId,
        qualifications: "Senior Meteorological Faculty",
        experienceYears: 5,
        subjectExpertiseTags: "Doppler Radar, Meteorology",
        rating: 4.8,
      },
    });
  }

  return NextResponse.json({ user: updated });
}
