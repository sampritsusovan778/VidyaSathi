import { NextResponse } from "next/server";
import { ApprovalStatus } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const currentUser = await getCurrentUser();
  if (
    !currentUser ||
    currentUser.role !== "ADMIN" ||
    currentUser.approvalStatus !== "APPROVED"
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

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
  const currentUser = await getCurrentUser();
  if (
    !currentUser ||
    currentUser.role !== "ADMIN" ||
    currentUser.approvalStatus !== "APPROVED"
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const userId = String(body.userId || "");
  const statusStr = String(body.approvalStatus || "").toUpperCase();

  if (
    !userId ||
    !["APPROVED", "REJECTED", "PENDING"].includes(statusStr)
  ) {
    return NextResponse.json(
      { error: "Valid userId and approvalStatus required." },
      { status: 400 }
    );
  }

  if (userId === currentUser.id) {
    return NextResponse.json(
      { error: "Cannot change your own admin approval status." },
      { status: 400 }
    );
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { approvalStatus: statusStr as ApprovalStatus },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      approvalStatus: true,
    },
  });

  return NextResponse.json({ user: updated });
}
