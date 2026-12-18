import { NextResponse } from "next/server";
import { ApprovalStatus, Role } from "@prisma/client";
import { requireApprovedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const USER_ADMIN_SELECT = {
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
  traineeProfile: {
    select: {
      qualifications: true,
      workExperience: true,
      interests: true,
      skills: true,
    },
  },
  trainerProfile: {
    select: {
      qualifications: true,
      experienceYears: true,
      subjectExpertiseTags: true,
      bio: true,
      rating: true,
    },
  },
};

export async function GET() {
  const { errorResponse } = await requireApprovedUser(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const users = await prisma.user.findMany({
    select: USER_ADMIN_SELECT,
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

  const existing = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  if (existing.role === "TRAINER" && roleStr === "TRAINEE") {
    const ownedCourses = await prisma.course.count({
      where: { trainerId: userId },
    });
    if (ownedCourses > 0) {
      return NextResponse.json(
        {
          error:
            "Reassign this trainer's active courses in Competency Mapping before changing role to Trainee.",
        },
        { status: 400 }
      );
    }
  }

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

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(statusStr ? { approvalStatus: statusStr as ApprovalStatus } : {}),
      ...(roleStr ? { role: roleStr as Role } : {}),
    },
    select: USER_ADMIN_SELECT,
  });

  return NextResponse.json({ user: updated });
}

export async function DELETE(request: Request) {
  const { user: currentUser, errorResponse } = await requireApprovedUser(["ADMIN"]);
  if (errorResponse || !currentUser) return errorResponse!;

  const body = await request.json().catch(() => ({}));
  const { searchParams } = new URL(request.url);
  const userId = String(body.userId || searchParams.get("userId") || "").trim();

  if (!userId) {
    return NextResponse.json(
      { error: "userId is required." },
      { status: 400 }
    );
  }
  if (userId === currentUser.id) {
    return NextResponse.json(
      { error: "Cannot delete your own active Admin account." },
      { status: 400 }
    );
  }

  const ownedCourses = await prisma.course.count({
    where: { trainerId: userId },
  });
  if (ownedCourses > 0) {
    return NextResponse.json(
      {
        error:
          "Reassign this user's authored courses in Competency Mapping before deleting the account.",
      },
      { status: 400 }
    );
  }

  try {
    await prisma.user.delete({ where: { id: userId } });
    return NextResponse.json({ ok: true, deletedUserId: userId });
  } catch {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }
}
