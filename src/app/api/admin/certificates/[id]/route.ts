import { NextResponse } from "next/server";
import { requireApprovedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireApprovedUser(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  try {
    await prisma.certificate.delete({ where: { id } });
    return NextResponse.json({ ok: true, revokedId: id });
  } catch {
    return NextResponse.json(
      { error: "Certificate not found." },
      { status: 404 }
    );
  }
}
