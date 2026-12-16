import { prisma } from "@/lib/prisma";
import { VerifyCertificateClient } from "@/components/VerifyCertificateClient";

export const dynamic = "force-dynamic";

export default async function VerifyCodePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const cleanCode = decodeURIComponent(code).trim();

  const cert = await prisma.certificate.findUnique({
    where: { certificateCode: cleanCode },
    include: {
      user: {
        select: {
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
          trainer: { select: { name: true } },
        },
      },
    },
  });

  return (
    <VerifyCertificateClient
      searchedCode={cleanCode}
      certificate={
        cert
          ? {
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
              trainerName: cert.course.trainer.name,
            }
          : null
      }
    />
  );
}
