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
