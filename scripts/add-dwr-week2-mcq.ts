import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const ASSESSMENT_TITLE =
  "Week 2: Doppler Weather Radar & Severe Convective Storm Evaluation";

async function main() {
  const existing = await prisma.assessment.findFirst({
    where: { title: ASSESSMENT_TITLE },
    include: { _count: { select: { questions: true } } },
  });

  if (existing) {
    console.log(
      `Already exists: "${existing.title}" (id=${existing.id}, questions=${existing._count.questions})`
    );
    return;
  }

  const course = await prisma.course.findFirst({
    where: { code: "IMD-101" },
    select: { id: true, code: true, competencyId: true },
  });

  if (!course) {
    throw new Error("Required course IMD-101 not found in database.");
  }

  const radarCompetency = await prisma.competency.findFirst({
    where: {
      OR: [
        { code: "IMD-COMP-RADAR" },
        { title: { contains: "Doppler Radar", mode: "insensitive" } },
      ],
    },
    select: { id: true, code: true, title: true },
  });

  const competencyId = radarCompetency?.id ?? course.competencyId;
  if (!competencyId) {
    throw new Error("Doppler Radar competency not found in database.");
  }

  const questions = [
    {
      orderIndex: 1,
      prompt:
        "Why does IMD primarily deploy S-band (10 cm wavelength) Doppler Weather Radars along India's east and west coasts for cyclone tracking?",
      promptHi:
        "चक्रवात ट्रैकिंग के लिए आईएमडी मुख्य रूप से भारत के पूर्वी और पश्चिमी तटों पर एस-बैंड (10 सेमी तरंगदैर्ध्य) डॉप्लर मौसम रडार क्यों तैनात करता है?",
      options: [
        "S-band experiences minimal rain attenuation even inside intense eyewall precipitation",
        "S-band antennas require zero radome calibration during monsoon winds",
        "S-band detects only cloud-top infrared brightness temperatures",
        "S-band cannot measure radial wind velocity beyond 50 km",
      ],
      optionsHi: [
        "एस-बैंड में तीव्र आईवॉल वर्षा के भीतर भी वर्षा क्षीणन (attenuation) न्यूनतम होता है",
        "एस-बैंड एंटीना को मानसूनी हवाओं के दौरान किसी रैडोम कैलिब्रेशन की आवश्यकता नहीं होती",
        "एस-बैंड केवल बादल के शीर्ष इन्फ्रारेड तापमान का पता लगाता है",
        "एस-बैंड 50 किमी से आगे त्रिज्यीय पवन वेग नहीं माप सकता",
      ],
      correctIndex: 0,
      explanation:
        "At ~10 cm (2.7–3.0 GHz), S-band radiation suffers far less Rayleigh/Mie attenuation through heavy tropical rain bands than C-band or X-band.",
    },
    {
      orderIndex: 2,
      prompt:
        "In a Plan Position Indicator (PPI) Doppler Radial Velocity (V) display, what does a closely packed red-to-green couplet aligned perpendicular to the radar beam indicate?",
      promptHi:
        "प्लान पोजिशन इंडिकेटर (PPI) डॉप्लर रेडियल वेलोसिटी (V) डिस्प्ले में रडार बीम के लंबवत संरेखित लाल-से-हरे रंग का घना युग्म (couplet) क्या दर्शाता है?",
      options: [
        "Strong mesocyclonic / cyclonic rotation or localized wind shear",
        "Clear-sky nocturnal ground clutter",
        "Radar transmitter magnetron power failure",
        "Uniform stratiform light drizzle across the domain",
      ],
      optionsHi: [
        "तीव्र मेसोसाइक्लोनिक / चक्रवातीय घूर्णन या स्थानीयकृत पवन अपरूपण (wind shear)",
        "स्पष्ट आकाश रात्रिकालीन ग्राउंड क्लटर",
        "रडार ट्रांसमीटर मैग्नेट्रॉन पावर विफलता",
        "संपूर्ण क्षेत्र में एकसमान स्तरित हल्की बूंदाबांदी",
      ],
      correctIndex: 0,
      explanation:
        "Adjacent inbound (green/negative) and outbound (red/positive) radial velocities perpendicular to the beam signify rotational vortex signatures.",
    },
    {
      orderIndex: 3,
      prompt:
        "What operational technique is used on IMD Doppler Weather Radars to extend the unambiguous Nyquist velocity range and mitigate velocity folding (aliasing)?",
      promptHi:
        "स्पष्ट नाइक्विस्ट वेग सीमा बढ़ाने और वेग फोल्डिंग (aliasing) को कम करने के लिए आईएमडी डॉप्लर मौसम रडार पर किस परिचालन तकनीक का उपयोग किया जाता है?",
      options: [
        "Dual-PRF (staggered Pulse Repetition Frequency) processing",
        "Switching the radar off during convective gusts",
        "Reducing antenna elevation permanently to 0.0 degrees",
        "Disabling ZDR polarimetric phase calibration",
      ],
      optionsHi: [
        "डुअल-पीआरएफ (स्टैगर्ड पल्स रिपीटिशन फ्रीक्वेंसी) प्रोसेसिंग",
        "संवहनी झोंकों के दौरान रडार को बंद करना",
        "एंटीना ऊंचाई को स्थायी रूप से 0.0 डिग्री तक कम करना",
        "ZDR ध्रुवीकरण चरण कैलिब्रेशन को अक्षम करना",
      ],
      correctIndex: 0,
      explanation:
        "Alternating two PRFs (e.g., 4:3 or 3:2 ratio) enables dual-PRF unfolding to resolve high cyclone and squall wind speeds cleanly.",
    },
    {
      orderIndex: 4,
      prompt:
        "Which reflectivity (Z) signature on a DWR volume scan most strongly signals an intense hail-bearing convective core / severe hailstorm nowcast trigger?",
      promptHi:
        "डीडब्ल्यूआर वॉल्यूम स्कैन पर कौन-सा परावर्तकता (Z) संकेत तीव्र ओलावृष्टि-युक्त संवहनी कोर / गंभीर ओलावृष्टि नाउकास्ट ट्रिगर का सबसे प्रबल संकेत देता है?",
      options: [
        "Reflectivity values exceeding 55–60 dBZ extending above the freezing level",
        "Uniform 15–20 dBZ echoes confined below 1 km AGL",
        "Negative -10 dBZ clear-air Bragg scattering layers",
        "Zero reflectivity with high surface barometric pressure",
      ],
      optionsHi: [
        "फ्रीजिंग स्तर से ऊपर तक फैले 55–60 dBZ से अधिक के परावर्तकता मान",
        "1 किमी AGL के नीचे सीमित एकसमान 15–20 dBZ प्रतिध्वनियाँ",
        "नकारात्मक -10 dBZ स्पष्ट-वायु ब्रैग प्रकीर्णन परतें",
        "उच्च सतही वायुदाब के साथ शून्य परावर्तकता",
      ],
      correctIndex: 0,
      explanation:
        "High-reflectivity cores (>55–60 dBZ) lofted above the 0°C isotherm indicate strong updrafts supporting large hail growth.",
    },
    {
      orderIndex: 5,
      prompt:
        "What causes the classic 'Bright Band' ring frequently observed in stratiform rain on Range Height Indicator (RHI) and PPI reflectivity scans?",
      promptHi:
        "रेंज हाइट इंडिकेटर (RHI) और PPI परावर्तकता स्कैन में स्तरित वर्षा में अक्सर दिखाई देने वाली क्लासिक 'ब्राइट बैंड' रिंग का क्या कारण है?",
      options: [
        "Ice snowflakes melting into water-coated aggregates just below the 0°C melting layer, boosting dielectric constant",
        "Sea-surface clutter reflected from coastal fishing vessels",
        "Solar interference at local solar noon along the western horizon",
        "Dry adiabatic subsidence warming near the tropopause",
      ],
      optionsHi: [
        "0°C पिघलने वाली परत के ठीक नीचे बर्फ के टुकड़ों का पानी-लेपित समुच्चय में पिघलना, जिससे परावैद्युत स्थिरांक बढ़ जाता है",
        "तटीय मछली पकड़ने वाले जहाजों से परावर्तित समुद्री सतह क्लटर",
        "पश्चिमी क्षितिज पर स्थानीय सौर मध्याह्न पर सौर हस्तक्षेप",
        "ट्रोपोपॉज़ के पास शुष्क एडियाबेटिक अवतलन तापन",
      ],
      correctIndex: 0,
      explanation:
        "Liquid-coated melting snowflakes just below the 0°C isotherm scatter like large water drops, temporarily spiking radar reflectivity before collapsing into smaller faster-falling raindrops.",
    },
  ];

  const created = await prisma.assessment.create({
    data: {
      title: ASSESSMENT_TITLE,
      titleHi: "सप्ताह 2: डॉप्लर मौसम रडार एवं गंभीर संवहनी तूफान मूल्यांकन",
      subject: "Doppler Radar Meteorology",
      subjectHi: "डॉप्लर रडार मौसम विज्ञान",
      description:
        "Week 2 proctored MCQ evaluation covering S-band attenuation, Doppler radial velocity, dual-PRF unfolding, convective reflectivity (dBZ), and bright-band signatures.",
      isBaseline: false,
      passingScore: 70,
      durationMin: 15,
      deadline: new Date("2026-12-31T18:00:00+05:30"),
      enableProctoring: true,
      requireWebcam: true,
      maxAttempts: 2,
      courseId: course.id,
      competencyId,
      questions: {
        create: questions.map((q) => ({
          competencyId,
          orderIndex: q.orderIndex,
          prompt: q.prompt,
          promptHi: q.promptHi,
          optionsJson: JSON.stringify(q.options),
          optionsHiJson: JSON.stringify(q.optionsHi),
          correctIndex: q.correctIndex,
          explanation: q.explanation,
        })),
      },
    },
    include: {
      course: { select: { code: true } },
      competency: { select: { code: true, title: true } },
      _count: { select: { questions: true } },
    },
  });

  console.log(
    `Created "${created.title}" (id=${created.id}) linked to course=${created.course?.code}, competency=${created.competency?.code}, questions=${created._count.questions}`
  );
}

main()
  .catch((err) => {
    console.error("Failed to add DWR Week 2 MCQ:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
