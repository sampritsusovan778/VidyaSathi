import { redirect, notFound } from "next/navigation";
import { getCurrentUser, getRoleDashboardPath } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CertificateViewClient } from "@/components/CertificateViewClient";

export const dynamic = "force-dynamic";

export default async function CertificatePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.approvalStatus !== "APPROVED") redirect("/pending-approval");

  const { code } = await params;
  const cleanCode = decodeURIComponent(code).trim();

  const cert = await prisma.certificate.findUnique({
    where: { certificateCode: cleanCode },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          nameHi: true,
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
          durationHours: true,
          trainer: { select: { name: true } },
        },
      },
    },
  });

  if (!cert) notFound();

  // Only the certificate owner, an approved Trainer, or Admin can open the printable view
  if (user.role === "TRAINEE" && cert.userId !== user.id) {
    redirect("/trainee");
  }

  return (
    <CertificateViewClient
      backHref={getRoleDashboardPath(user.role)}
      certificate={{
        certificateCode: cert.certificateCode,
        scorePct: cert.scorePct,
        issuedAt: cert.issuedAt.toISOString(),
        userName: cert.user.name,
        userNameHi: cert.user.nameHi,
        department: cert.user.department,
        departmentHi: cert.user.departmentHi,
        cadre: cert.user.cadre,
        cadreHi: cert.user.cadreHi,
        employeeCode: cert.user.employeeCode,
        courseCode: cert.course.code,
        courseTitle: cert.course.title,
        courseTitleHi: cert.course.titleHi,
        courseSubject: cert.course.subject,
        durationHours: cert.course.durationHours,
        trainerName: cert.course.trainer.name,
      }}
    />
  );
}
