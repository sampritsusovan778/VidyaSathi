import { prisma } from "./prisma";

const STOP_WORDS = new Set([
  "and",
  "or",
  "the",
  "for",
  "with",
  "of",
  "in",
  "to",
  "imd",
  "moes",
  "course",
  "system",
  "systems",
]);

const DOMAIN_SYNONYMS: Record<string, string[]> = {
  radar: ["dwr", "doppler", "nowcasting", "reflectivity", "squall", "storm"],
  doppler: ["radar", "dwr", "nowcasting"],
  nowcasting: ["radar", "doppler", "dwr", "convective", "storm"],
  cyclone: ["cyclogenesis", "dvorak", "surge", "tropical", "bay"],
  tropical: ["cyclone", "cyclogenesis", "dvorak"],
  nwp: ["numerical", "wrf", "bfs", "forecast", "assimilation", "modeling"],
  numerical: ["nwp", "wrf", "assimilation", "modeling"],
  agrometeorology: ["agromet", "gkms", "crop", "drought", "agriculture"],
  agromet: ["agrometeorology", "gkms", "crop"],
  satellite: ["insat", "remote", "sensing", "radiometry", "infrared", "cloud"],
  insat: ["satellite", "remote", "sensing", "cloud"],
};

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

function expandTokens(tokens: string[]): Set<string> {
  const expanded = new Set(tokens);
  for (const t of tokens) {
    const syns = DOMAIN_SYNONYMS[t];
    if (syns) {
      for (const s of syns) expanded.add(s);
    }
  }
  return expanded;
}

export interface TrainerMatchResult {
  trainerId: string;
  name: string;
  nameHi: string | null;
  email: string;
  department: string;
  cadre: string;
  qualifications: string;
  experienceYears: number;
  rating: number;
  expertiseTags: string[];
  authoredCoursesCount: number;
  hasDirectSubjectMatch: boolean;
  totalScore: number;
  breakdown: {
    tagScore: number;
    qualScore: number;
    expScore: number;
    ratingScore: number;
  };
  matchedTags: string[];
  whyMatchedEn: string;
  whyMatchedHi: string;
}

export async function rankTrainersForTopic(params: {
  subject?: string;
  keywords?: string;
  courseId?: string;
}): Promise<{
  topicLabel: string;
  matches: TrainerMatchResult[];
}> {
  let topicText = `${params.subject ?? ""} ${params.keywords ?? ""}`.trim();
  let topicLabel = params.subject || params.keywords || "General IMD Topic";

  if (params.courseId) {
    const course = await prisma.course.findUnique({
      where: { id: params.courseId },
      include: { competency: true },
    });
    if (course) {
      topicLabel = `${course.code}: ${course.title}`;
      topicText = `${course.subject} ${course.title} ${course.competency?.title ?? ""} ${params.keywords ?? ""}`;
    }
  }

  const queryTokens = expandTokens(tokenize(topicText));

  const trainers = await prisma.user.findMany({
    where: { role: "TRAINER", approvalStatus: "APPROVED" },
    include: {
      trainerProfile: true,
      _count: { select: { coursesAuthored: true } },
    },
  });

  const matches: TrainerMatchResult[] = trainers.map((t) => {
    const profile = t.trainerProfile;
    const rawTags = (profile?.subjectExpertiseTags ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const qualifications = profile?.qualifications ?? "Meteorological Faculty";
    const experienceYears = profile?.experienceYears ?? 1;
    const rating = profile?.rating ?? 4.5;

    const matchedTags: string[] = [];
    let tagHitCount = 0;

    for (const tag of rawTags) {
      const tagTokens = tokenize(tag);
      const hasHit = tagTokens.some((tok) => queryTokens.has(tok));
      if (hasHit) {
        matchedTags.push(tag);
        tagHitCount += 1;
      }
    }

    // Also check direct substring match on full subject
    const tagScore =
      queryTokens.size === 0
        ? Math.min(45, rawTags.length * 10)
        : Math.min(45, tagHitCount * 22 + (matchedTags.length > 0 ? 5 : 0));

    const qualTokens = tokenize(qualifications);
    const qualHits = qualTokens.filter((tok) => queryTokens.has(tok)).length;
    const hasAdvancedDegree = /ph\.?d|m\.?tech|m\.?sc|wmo/i.test(qualifications);
    const qualScore = Math.min(
      15,
      qualHits * 6 + (hasAdvancedDegree ? 7 : 3)
    );

    const expScore = Math.min(20, Math.round((experienceYears / 15) * 20));
    const ratingScore = Math.min(20, Math.round((rating / 5) * 20));
    const hasDirectSubjectMatch = matchedTags.length > 0;
    const rawTotal = Math.min(
      100,
      tagScore + qualScore + expScore + ratingScore
    );
    const totalScore =
      queryTokens.size > 0 && !hasDirectSubjectMatch
        ? Math.min(45, rawTotal)
        : rawTotal;

    const whyMatchedEn =
      matchedTags.length > 0
        ? `Matched expertise [${matchedTags.join(", ")}], ${experienceYears} yrs experience, ${rating.toFixed(1)}★ rating.`
        : `${experienceYears} yrs faculty experience, ${rating.toFixed(1)}★ rating, ${qualifications}.`;

    const whyMatchedHi =
      matchedTags.length > 0
        ? `मिलती विशेषज्ञता [${matchedTags.join(", ")}], ${experienceYears} वर्ष अनुभव, ${rating.toFixed(1)}★ रेटिंग।`
        : `${experienceYears} वर्ष संकाय अनुभव, ${rating.toFixed(1)}★ रेटिंग, ${qualifications}।`;

    return {
      trainerId: t.id,
      name: t.name,
      nameHi: t.nameHi,
      email: t.email,
      department: t.department,
      cadre: t.cadre,
      qualifications,
      experienceYears,
      rating,
      expertiseTags: rawTags,
      authoredCoursesCount: t._count.coursesAuthored,
      hasDirectSubjectMatch,
      totalScore,
      breakdown: {
        tagScore,
        qualScore,
        expScore,
        ratingScore,
      },
      matchedTags,
      whyMatchedEn,
      whyMatchedHi,
    };
  });

  matches.sort((a, b) => b.totalScore - a.totalScore);

  return { topicLabel, matches };
}
