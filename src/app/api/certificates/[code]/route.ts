import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const cleanCode = decodeURIComponent(code).trim();

  const certificate = await prisma.certificate.findUnique({
    where: { certificateCode: cleanCode },
    include: {
      user: {
        select: {
          name: true,
          nameHi: true,
          email: true,
          department: true,
          departmentHi: true,
          cadre: true,
          cadreHi: true,
          employeeCode: true,
        },
      },
      course: {
        select: {
          code: true,
          title: true,
          titleHi: true,
          subject: true,
          subjectHi: true,
          durationHours: true,
          trainer: { select: { name: true, nameHi: true } },
        },
      },
    },
  });

  if (!certificate) {
    return NextResponse.json(
      { valid: false, error: "Certificate code not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    valid: true,
    certificate,
  });
}
