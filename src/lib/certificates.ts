import crypto from "node:crypto";
import { prisma } from "./prisma";

export async function maybeIssueCourseCertificate(
  userId: string,
  courseId: string
) {
  const existing = await prisma.certificate.findUnique({
    where: { userId_courseId: { userId, courseId } },
    include: {
      course: { select: { code: true, title: true, titleHi: true } },
    },
  });

  if (existing) {
    return { issued: false, eligible: true, certificate: existing };
  }

  const [enrollment, course, courseAssessments] = await Promise.all([
    prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    }),
    prisma.course.findUnique({
      where: { id: courseId },
      select: { id: true, code: true, title: true, titleHi: true },
    }),
    prisma.assessment.findMany({
      where: { courseId, isBaseline: false },
      select: { id: true },
    }),
  ]);

  if (!enrollment || !course) {
    return { issued: false, eligible: false, certificate: null };
  }

  if (enrollment.progressPct < 100 && enrollment.status !== "COMPLETED") {
    return { issued: false, eligible: false, certificate: null };
  }

  let bestPassingScore = 100;
  if (courseAssessments.length > 0) {
    const passingSubs = await prisma.submission.findMany({
      where: {
        userId,
        assessmentId: { in: courseAssessments.map((a) => a.id) },
        passed: true,
      },
      orderBy: { scorePct: "desc" },
      take: 1,
    });

    if (passingSubs.length === 0) {
      return { issued: false, eligible: false, certificate: null };
    }
    bestPassingScore = passingSubs[0].scorePct;
  }

  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  const certificateCode = `IMD-CERT-2026-${suffix}`;
  const qrPayload = `/verify/${certificateCode}`;

  let certificate;
  try {
    certificate = await prisma.certificate.create({
      data: {
        certificateCode,
        qrPayload,
        scorePct: bestPassingScore,
        userId,
        courseId,
      },
      include: {
        course: { select: { code: true, title: true, titleHi: true } },
      },
    });
  } catch {
    // Handle concurrent certificate creation gracefully
    const raced = await prisma.certificate.findUnique({
      where: { userId_courseId: { userId, courseId } },
      include: {
        course: { select: { code: true, title: true, titleHi: true } },
      },
    });
    if (raced) {
      return { issued: false, eligible: true, certificate: raced };
    }
    throw new Error("Unable to persist course certificate.");
  }

  // Also record into TraineeProfile.certificates summary list
  const profile = await prisma.traineeProfile.findUnique({
    where: { userId },
  });
  if (profile) {
    let list: string[] = [];
    try {
      const parsed = JSON.parse(profile.certificates);
      if (Array.isArray(parsed)) list = parsed.map(String);
    } catch {
      list = [];
    }
    const label = `${course.code}: ${course.title} (${certificateCode})`;
    if (!list.some((item) => item.includes(certificateCode))) {
      list.push(label);
      await prisma.traineeProfile.update({
        where: { userId },
        data: { certificates: JSON.stringify(list) },
      });
    }
  }

  return { issued: true, eligible: true, certificate };
}
