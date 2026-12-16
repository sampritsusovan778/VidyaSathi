import { NextResponse } from "next/server";
import { requireApprovedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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
