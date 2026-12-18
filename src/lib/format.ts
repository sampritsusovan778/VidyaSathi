const ENUM_LABELS: Record<string, { en: string; hi: string }> = {
  STUDY_MATERIAL: { en: "Study Material", hi: "अध्ययन सामग्री" },
  VIDEO: { en: "Video", hi: "वीडियो" },
  PPT: { en: "Presentation (PPT)", hi: "प्रस्तुति (PPT)" },
  PDF: { en: "PDF", hi: "PDF" },
  READING: { en: "Reading", hi: "पठन सामग्री" },
  ON_TRACK: { en: "On Track", hi: "सही ट्रैक पर" },
  NEEDS_FOCUS: { en: "Needs Focus", hi: "ध्यान आवश्यक" },
  CRITICAL_GAP: { en: "Critical Gap", hi: "गंभीर अंतर" },
  NOT_ASSESSED: { en: "Not Assessed", hi: "मूल्यांकन शेष" },
  UNASSESSED: { en: "Not Assessed", hi: "मूल्यांकन शेष" },
  MISSED_DEADLINE: { en: "Missed Deadline", hi: "समय सीमा चूक" },
  AUTO_SUBMITTED: { en: "Auto-Submitted", hi: "स्वतः सबमिट" },
  IN_PROGRESS: { en: "In Progress", hi: "प्रगति पर" },
  ENROLLED: { en: "Enrolled", hi: "नामांकित" },
  COMPLETED: { en: "Completed", hi: "पूर्ण" },
  SUBMITTED: { en: "Submitted", hi: "सबमिट" },
  PENDING: { en: "Pending", hi: "लंबित" },
  APPROVED: { en: "Approved", hi: "स्वीकृत" },
  REJECTED: { en: "Rejected", hi: "अस्वीकृत" },
  CLEAN: { en: "Clean", hi: "स्वच्छ" },
  FLAGGED: { en: "Flagged", hi: "चिह्नित" },
  NEW_CONTENT: { en: "New Content", hi: "नई सामग्री" },
  ANNOUNCEMENT: { en: "Announcement", hi: "घोषणा" },
  NOTIFICATION: { en: "Notification", hi: "अधिसूचना" },
  ACHIEVEMENT: { en: "Achievement", hi: "उपलब्धि" },
  HIGH: { en: "High", hi: "उच्च" },
  MEDIUM: { en: "Medium", hi: "मध्यम" },
  SUGGESTED: { en: "Suggested", hi: "सुझावित" },
  TRAINEE: { en: "Trainee", hi: "प्रशिक्षु" },
  TRAINER: { en: "Trainer", hi: "प्रशिक्षक" },
  ADMIN: { en: "Admin", hi: "प्रशासक" },
};

export function formatEnumLabel(
  value: string | null | undefined,
  locale: "en" | "hi" = "en"
): string {
  if (!value) return "";
  const normalized = value.trim().toUpperCase();
  const mapped = ENUM_LABELS[normalized];
  if (mapped) {
    return locale === "hi" ? mapped.hi : mapped.en;
  }
  return value
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export const SUBJECT_HI_MAP: Record<string, string> = {
  "Doppler Radar Meteorology": "डॉप्लर रडार मौसम विज्ञान",
  "Tropical Cyclone Forecasting": "उष्णकटिबंधीय चक्रवात पूर्वानुमान",
  "Numerical Weather Prediction": "संख्यात्मक मौसम पूर्वानुमान",
  Agrometeorology: "कृषि मौसम विज्ञान",
  "Satellite Meteorology": "उपग्रह मौसम विज्ञान",
};

export function resolveSubjectHi(
  subject: string,
  providedSubjectHi?: unknown
): string {
  const custom = providedSubjectHi ? String(providedSubjectHi).trim() : "";
  return custom || SUBJECT_HI_MAP[subject] || subject;
}

export function isValidAssetUrl(raw: string): boolean {
  if (
    raw.startsWith("/uploads/") ||
    raw.startsWith("/resources/") ||
    raw.startsWith("/library/")
  ) {
    return true;
  }
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export interface ViolationLogEntry {
  timestamp: string;
  type: string;
  message: string;
}

export function parseViolationLogs(
  raw: string | null | undefined
): ViolationLogEntry[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function aggregateMonitoringRows(
  trainees: Array<{
    id: string;
    name: string;
    nameHi: string | null;
    email: string;
    department: string;
    cadre: string;
    employeeCode?: string | null;
  }>,
  submissions: Array<{
    userId: string;
    scorePct: number;
    passed: boolean;
    submittedAt: Date;
    violationCount: number;
    violationLogsJson: string;
    proctoringStatus: string;
    autoSubmitted: boolean;
    webcamActive: boolean;
  }>,
  isExpired: boolean
) {
  const subsByUser = new Map<string, typeof submissions>();
  for (const sub of submissions) {
    const list = subsByUser.get(sub.userId) ?? [];
    list.push(sub);
    subsByUser.set(sub.userId, list);
  }

  return trainees.map((t) => {
    const userSubs = subsByUser.get(t.id) ?? [];
    const latest = userSubs[0] ?? null;

    if (!latest) {
      return {
        userId: t.id,
        name: t.name,
        nameHi: t.nameHi,
        email: t.email,
        department: t.department,
        cadre: t.cadre,
        employeeCode: t.employeeCode ?? null,
        status: isExpired ? "MISSED_DEADLINE" : "PENDING",
        scorePct: null,
        passed: null,
        submittedAt: null,
        attemptsUsed: 0,
        proctoringStatus: null,
        violationCount: 0,
        autoSubmitted: false,
        webcamActive: false,
        violationLogs: [] as ViolationLogEntry[],
      };
    }

    const totalViolations = userSubs.reduce(
      (sum, s) => sum + (s.violationCount ?? 0),
      0
    );
    const anyAutoSubmitted = userSubs.some(
      (s) => s.autoSubmitted || s.proctoringStatus === "AUTO_SUBMITTED"
    );
    const worstProctoringStatus = anyAutoSubmitted
      ? "AUTO_SUBMITTED"
      : totalViolations > 0 ||
        userSubs.some((s) => s.proctoringStatus === "FLAGGED")
      ? "FLAGGED"
      : "CLEAN";

    const mergedLogs: ViolationLogEntry[] = userSubs
      .flatMap((s) => parseViolationLogs(s.violationLogsJson))
      .sort(
        (a, b) =>
          new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
      );

    return {
      userId: t.id,
      name: t.name,
      nameHi: t.nameHi,
      email: t.email,
      department: t.department,
      cadre: t.cadre,
      employeeCode: t.employeeCode ?? null,
      status: "SUBMITTED",
      scorePct: latest.scorePct,
      passed: latest.passed,
      submittedAt: latest.submittedAt.toISOString(),
      attemptsUsed: userSubs.length,
      proctoringStatus: worstProctoringStatus,
      violationCount: totalViolations,
      autoSubmitted: anyAutoSubmitted,
      webcamActive: latest.webcamActive,
      violationLogs: mergedLogs,
    };
  });
}
