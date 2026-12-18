import { PrismaClient } from "@prisma/client";
import crypto from "node:crypto";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

async function main() {
  console.log("Seeding Capacity Connect (VidyaSathi) — MoES & IMD database...");

  // Clear existing data in dependency order for clean idempotent seeding
  await prisma.certificate.deleteMany();
  await prisma.feedback.deleteMany();
  await prisma.submission.deleteMany();
  await prisma.question.deleteMany();
  await prisma.assessment.deleteMany();
  await prisma.enrollment.deleteMany();
  await prisma.trainerLibraryResource.deleteMany();
  await prisma.module.deleteMany();
  await prisma.course.deleteMany();
  await prisma.competency.deleteMany();
  await prisma.traineeProfile.deleteMany();
  await prisma.trainerProfile.deleteMany();
  await prisma.homepageNotice.deleteMany();
  await prisma.user.deleteMany();

  const demoPasswordHash = hashPassword("Demo@IMD2026");

  // 1. Seed Users (Approved Demo Accounts + Realistic IMD Staff + Pending Queue)
  const traineeAarav = await prisma.user.create({
    data: {
      email: "trainee@imd.gov.in",
      name: "Dr. Aarav Sharma",
      nameHi: "डॉ. आरव शर्मा",
      passwordHash: demoPasswordHash,
      role: "TRAINEE",
      approvalStatus: "APPROVED",
      department: "Cyclone Warning Division (CWD)",
      departmentHi: "चक्रवात चेतावनी प्रभाग (CWD)",
      cadre: "Scientist-B",
      cadreHi: "वैज्ञानिक-बी",
      employeeCode: "IMD-SCI-2041",
      traineeProfile: {
        create: {
          qualifications: "M.Sc. Atmospheric Sciences, IIT Delhi",
          workExperience:
            "3 years in Synoptic Weather Charting & Bay of Bengal Cyclone Bulletins",
          interests:
            "Tropical Cyclone Intensity Estimation, Doppler Radar Reflectivity, NWP Ensembles",
          skills: "Synoptic Analysis, MetPy, Python NetCDF, Satellite Interpretation",
          certificates: JSON.stringify([
            "WMO Basic Instruction Package for Meteorologists (BIP-M)",
          ]),
          baselineCompleted: false,
        },
      },
    },
  });

  const traineePriya = await prisma.user.create({
    data: {
      email: "priya.observer@imd.gov.in",
      name: "Priya Deshmukh",
      nameHi: "प्रिया देशमुख",
      passwordHash: demoPasswordHash,
      role: "TRAINEE",
      approvalStatus: "APPROVED",
      department: "Agrometeorology Division, Pune",
      departmentHi: "कृषि मौसम विज्ञान प्रभाग, पुणे",
      cadre: "Scientific Assistant",
      cadreHi: "वैज्ञानिक सहायक",
      employeeCode: "IMD-AGRO-1182",
      traineeProfile: {
        create: {
          qualifications: "B.Tech Agricultural Engineering, MPKV Rahuri",
          workExperience:
            "4 years issuing District Agromet Advisories under GKMS",
          interests: "Crop-Weather Modeling, Soil Moisture Telemetry, Monsoon Onset",
          skills: "AWS Calibration, GIS Mapping, Agromet Advisory Drafting",
          certificates: JSON.stringify(["GKMS District Nodal Workshop 2025"]),
          baselineCompleted: true,
        },
      },
    },
  });

  const trainerMeera = await prisma.user.create({
    data: {
      email: "trainer@imd.gov.in",
      name: "Prof. Meera Nair",
      nameHi: "प्रो. मीरा नायर",
      passwordHash: demoPasswordHash,
      role: "TRAINER",
      approvalStatus: "APPROVED",
      department: "Radar & Observation Directorate",
      departmentHi: "रडार एवं प्रेक्षण निदेशालय",
      cadre: "Scientist-E & Lead Faculty",
      cadreHi: "वैज्ञानिक-ई एवं प्रमुख संकाय",
      employeeCode: "IMD-FAC-0891",
      trainerProfile: {
        create: {
          qualifications:
            "Ph.D. Radar Meteorology (CUSAT), Former WMO Regional Training Fellow",
          experienceYears: 14,
          subjectExpertiseTags:
            "Doppler Radar Meteorology, Tropical Cyclone Forecasting, Nowcasting, Meso-scale Convective Systems",
          rating: 4.9,
          bio: "Leads national DWR calibration & severe weather nowcasting workshops at IMD Training Institute, Pune.",
          bioHi:
            "आईएमडी प्रशिक्षण संस्थान, पुणे में राष्ट्रीय डॉप्लर रडार अंशांकन और गंभीर मौसम नाउकास्टिंग कार्यशालाओं का नेतृत्व करती हैं।",
        },
      },
    },
  });

  const trainerSuresh = await prisma.user.create({
    data: {
      email: "suresh.nwp@imd.gov.in",
      name: "Dr. Suresh Kulkarni",
      nameHi: "डॉ. सुरेश कुलकर्णी",
      passwordHash: demoPasswordHash,
      role: "TRAINER",
      approvalStatus: "APPROVED",
      department: "Numerical Weather Prediction Division",
      departmentHi: "संख्यात्मक मौसम पूर्वानुमान प्रभाग",
      cadre: "Scientist-D & NWP Instructor",
      cadreHi: "वैज्ञानिक-डी एवं एनडब्ल्यूपी प्रशिक्षक",
      employeeCode: "IMD-FAC-1044",
      trainerProfile: {
        create: {
          qualifications: "Ph.D. Computational Fluid Dynamics & Atmospheric Modeling",
          experienceYears: 11,
          subjectExpertiseTags:
            "Numerical Weather Prediction, WRF Modeling, Data Assimilation, Monsoon Dynamics",
          rating: 4.8,
          bio: "Specializes in Bharat Forecast System high-resolution ensemble grids and 3D-Var/4D-Var assimilation.",
          bioHi:
            "भारत पूर्वानुमान प्रणाली के उच्च-रिज़ॉल्यूशन एन्सेम्बल ग्रिड और डेटा आत्मसात के विशेषज्ञ।",
        },
      },
    },
  });

  await prisma.user.create({
    data: {
      email: "admin@imd.gov.in",
      name: "Rajesh Verma",
      nameHi: "राजेश वर्मा",
      passwordHash: demoPasswordHash,
      role: "ADMIN",
      approvalStatus: "APPROVED",
      department: "MoES Capacity Building & Training Directorate",
      departmentHi: "पृथ्वी विज्ञान मंत्रालय क्षमता निर्माण निदेशालय",
      cadre: "Nodal Officer",
      cadreHi: "नोडल अधिकारी",
      employeeCode: "MOES-NODAL-0012",
    },
  });

  // Pending accounts to showcase Admin Approval gating right away
  await prisma.user.create({
    data: {
      email: "vikram.pending@imd.gov.in",
      name: "Vikramaditya Joshi",
      nameHi: "विक्रमादित्य जोशी",
      passwordHash: demoPasswordHash,
      role: "TRAINEE",
      approvalStatus: "PENDING",
      department: "Regional Meteorological Centre, Mumbai",
      departmentHi: "क्षेत्रीय मौसम विज्ञान केंद्र, मुंबई",
      cadre: "Meteorological Observer",
      cadreHi: "मौसम विज्ञान प्रेक्षक",
      employeeCode: "IMD-OBS-3309",
      traineeProfile: {
        create: {
          qualifications: "B.Sc. Physics & Meteorology",
          workExperience: "1.5 years at Automatic Weather Station (AWS) network",
          interests: "Coastal Wind Telemetry, Doppler Radar Operations",
          skills: "Surface Observation, Pilot Balloon Tracking",
        },
      },
    },
  });

  await prisma.user.create({
    data: {
      email: "anita.pending@imd.gov.in",
      name: "Dr. Anita Sengupta",
      nameHi: "डॉ. अनीता सेनगुप्ता",
      passwordHash: demoPasswordHash,
      role: "TRAINER",
      approvalStatus: "PENDING",
      department: "Satellite Meteorology Division",
      departmentHi: "उपग्रह मौसम विज्ञान प्रभाग",
      cadre: "Scientist-C (Applicant Faculty)",
      cadreHi: "वैज्ञानिक-सी (प्रशिक्षक आवेदक)",
      employeeCode: "IMD-SAT-2270",
      trainerProfile: {
        create: {
          qualifications: "Ph.D. Remote Sensing & INSAT Radiometry",
          experienceYears: 7,
          subjectExpertiseTags: "INSAT-3DR, Cloud Top Temperature, Infrared Sounders",
          rating: 4.7,
        },
      },
    },
  });

  // 2. Seed Core IMD Competencies
  const compRadar = await prisma.competency.create({
    data: {
      code: "IMD-COMP-RADAR",
      title: "Doppler Radar & Nowcasting",
      titleHi: "डॉप्लर रडार एवं नाउकास्टिंग",
      description:
        "Interpreting S-band/C-band/X-band DWR reflectivity, radial velocity, and hail/squall signatures for 0–3 hr severe weather nowcasts.",
      descriptionHi:
        "0–3 घंटे के गंभीर मौसम नाउकास्ट के लिए डॉप्लर रडार परावर्तकता और रेडियल वेग की व्याख्या।",
      department: "Radar & Observation Directorate",
      targetScore: 80,
    },
  });

  const compCyclone = await prisma.competency.create({
    data: {
      code: "IMD-COMP-CYCLONE",
      title: "Tropical Cyclone Forecasting",
      titleHi: "उष्णकटिबंधीय चक्रवात पूर्वानुमान",
      description:
        "Dvorak intensity estimation, track cone uncertainty communication, and storm surge impact-based warnings for coastal districts.",
      descriptionHi:
        "ड्वोरक तीव्रता आकलन, ट्रैक पूर्वानुमान और तटीय जिलों के लिए प्रभाव-आधारित चक्रवात चेतावनी।",
      department: "Cyclone Warning Division (CWD)",
      targetScore: 80,
    },
  });

  const compNwp = await prisma.competency.create({
    data: {
      code: "IMD-COMP-NWP",
      title: "Numerical Weather Prediction",
      titleHi: "संख्यात्मक मौसम पूर्वानुमान",
      description:
        "High-resolution WRF/BFS grid parameterization, radar/satellite data assimilation, and ensemble verification metrics.",
      descriptionHi:
        "उच्च-रिज़ॉल्यूशन WRF/BFS ग्रिड पैरामीटरीकरण, डेटा आत्मसात और एन्सेम्बल सत्यापन।",
      department: "Numerical Weather Prediction Division",
      targetScore: 75,
    },
  });

  const compAgro = await prisma.competency.create({
    data: {
      code: "IMD-COMP-AGROMET",
      title: "Agrometeorology & GKMS Advisories",
      titleHi: "कृषि मौसम विज्ञान एवं GKMS सलाह",
      description:
        "Translating medium-range block-level forecasts into actionable crop, irrigation, and pest advisories for farmers.",
      descriptionHi:
        "मध्यम-अवधि के ब्लॉक-स्तरीय पूर्वानुमानों को किसानों के लिए उपयोगी कृषि सलाह में बदलना।",
      department: "Agrometeorology Division, Pune",
      targetScore: 75,
    },
  });

  const compSat = await prisma.competency.create({
    data: {
      code: "IMD-COMP-SAT",
      title: "INSAT Satellite Meteorology",
      titleHi: "इनसैट उपग्रह मौसम विज्ञान",
      description:
        "Multi-spectral RGB composite interpretation, OLR anomalies, and convective cloud monitoring using INSAT-3D/3DR/3DS.",
      descriptionHi:
        "इनसैट-3D/3DR/3DS का उपयोग करके बहु-स्पेक्ट्रल उपग्रह चित्रों और संवहनी बादलों की निगरानी।",
      department: "Satellite Meteorology Division",
      targetScore: 75,
    },
  });

  // 3. Seed Authentic IMD Courses + Modules
  const courseRadar = await prisma.course.create({
    data: {
      code: "IMD-101",
      title: "Doppler Radar Meteorology & Severe Storm Nowcasting",
      titleHi: "डॉप्लर रडार मौसम विज्ञान और गंभीर तूफान नाउकास्टिंग",
      description:
        "Operational mastery of IMD's national Doppler Weather Radar network—from base reflectivity (dBZ) and radial velocity aliasing to mesocyclone and thunderstorm nowcasting.",
      descriptionHi:
        "आईएमडी के राष्ट्रीय डॉप्लर मौसम रडार नेटवर्क का व्यावहारिक प्रशिक्षण—परावर्तकता (dBZ), रेडियल वेग और आंधी-तूफान नाउकास्टिंग।",
      subject: "Doppler Radar Meteorology",
      subjectHi: "डॉप्लर रडार मौसम विज्ञान",
      level: "Intermediate",
      durationHours: 6.5,
      isPublished: true,
      trainerId: trainerMeera.id,
      competencyId: compRadar.id,
      modules: {
        create: [
          {
            orderIndex: 1,
            title: "DWR Architecture: S-Band, C-Band & Dual-Polarization Basics",
            titleHi: "DWR संरचना: S-बैंड, C-बैंड और दोहरे ध्रुवीकरण के मूल सिद्धांत",
            contentType: "VIDEO",
            contentUrl: "https://www.youtube.com/watch?v=Lr4q8dIrfk0",
            body: "Understand IMD's coastal S-band cyclone radars versus inland C-band/X-band systems, PRF trade-offs, and ZDR/KDP dual-pol hydrometeor classification.",
            bodyHi:
              "आईएमडी के तटीय S-बैंड चक्रवात रडार बनाम अंतर्देशीय C-बैंड/X-बैंड सिस्टम, PRF सीमाएं और दोहरे ध्रुवीकरण वर्गीकरण को समझें।",
            durationMin: 35,
          },
          {
            orderIndex: 2,
            title: "Identifying Bow Echoes, Microbursts & Hail Signatures",
            titleHi: "बो इको, माइक्रोबर्स्ट और ओलावृष्टि संकेतों की पहचान",
            contentType: "PPT",
            contentUrl: "/resources/dwr-severe-storm-signatures.pdf",
            body: "Step-by-step SOP for spotting 55+ dBZ hail cores, velocity couplets, and gust fronts ahead of Nor'wester (Kalbaishakhi) squalls.",
            bodyHi:
              "कालबैसाखी तूफानों से पहले 55+ dBZ ओलावृष्टि कोर, वेग युग्म और झोंकों के अग्रभाग की पहचान के लिए मानक संचालन प्रक्रिया।",
            durationMin: 40,
          },
          {
            orderIndex: 3,
            title: "Issuing District-Level 3-Hour Nowcast Alerts",
            titleHi: "जिला-स्तरीय 3-घंटे का नाउकास्ट अलर्ट जारी करना",
            contentType: "PDF",
            contentUrl: "/resources/imd-nowcast-sop-2026.pdf",
            body: "Standardizing color-coded Nowcast bulletins (Green/Yellow/Orange/Red) and verifying lead-time accuracy against AWS station gusts.",
            bodyHi:
              "रंग-कोडित नाउकास्ट बुलेटिन (हरा/पीला/नारंगी/लाल) का मानकीकरण और AWS डेटा से सत्यापन।",
            durationMin: 30,
          },
        ],
      },
    },
  });

  const courseCyclone = await prisma.course.create({
    data: {
      code: "IMD-102",
      title: "Tropical Cyclone Forecasting & Storm Surge Modeling",
      titleHi: "उष्णकटिबंधीय चक्रवात पूर्वानुमान और तूफानी लहर मॉडलिंग",
      description:
        "Comprehensive training on North Indian Ocean cyclogenesis, Advanced Dvorak Technique (ADT), multi-model track consensus, and coastal inundation warnings.",
      descriptionHi:
        "उत्तरी हिंद महासागर में चक्रवात उत्पत्ति, उन्नत ड्वोरक तकनीक (ADT), ट्रैक पूर्वानुमान और तटीय जलप्लावन चेतावनी पर गहन प्रशिक्षण।",
      subject: "Tropical Cyclone Forecasting",
      subjectHi: "उष्णकटिबंधीय चक्रवात पूर्वानुमान",
      level: "Advanced",
      durationHours: 8.0,
      isPublished: true,
      trainerId: trainerMeera.id,
      competencyId: compCyclone.id,
      modules: {
        create: [
          {
            orderIndex: 1,
            title: "North Indian Ocean Cyclogenesis & Sea Surface Thermal Potential",
            titleHi: "उत्तरी हिंद महासागर चक्रवात उत्पत्ति और समुद्री तापीय ऊर्जा",
            contentType: "READING",
            body: "Analyze pre-monsoon and post-monsoon Bay of Bengal and Arabian Sea thermodynamic profiles, vertical wind shear thresholds (<10 kt), and MJO modulation.",
            bodyHi:
              "मानसून-पूर्व और मानसून-पश्चात बंगाल की खाड़ी और अरब सागर की ऊष्मागतिकी और ऊर्ध्वाधर पवन कतरनी का विश्लेषण।",
            durationMin: 35,
          },
          {
            orderIndex: 2,
            title: "Dvorak Intensity Estimation & Rapid Intensification Cues",
            titleHi: "ड्वोरक तीव्रता आकलन और तीव्र चक्रवात विकास के संकेत",
            contentType: "PPT",
            contentUrl: "/resources/dvorak-cyclone-deck.html",
            body: "Applying T-number / CI-number rules on INSAT-3D IR imagery and recognizing eyewall replacement cycles prior to landfall.",
            bodyHi:
              "INSAT-3D IR चित्रों पर T-नंबर / CI-नंबर नियमों का अनुप्रयोग और लैंडफॉल से पहले आईवॉल चक्रों की पहचान।",
            durationMin: 45,
          },
          {
            orderIndex: 3,
            title: "Storm Surge & Impact-Based Coastal Bulletins",
            titleHi: "तूफानी लहर एवं प्रभाव-आधारित तटीय चेतावनी बुलेटिन",
            contentType: "PDF",
            contentUrl: "/resources/dvorak-cyclone-guide.pdf",
            body: "Coupling maximum sustained wind radii with bathymetry for astronomical tide + storm surge inundation advisories to NDMA & state SDRFs.",
            bodyHi:
              "NDMA और राज्य SDRF के लिए ज्वार + तूफानी लहर जलप्लावन सलाह तैयार करने की प्रक्रिया।",
            durationMin: 40,
          },
        ],
      },
    },
  });

  const courseNwp = await prisma.course.create({
    data: {
      code: "IMD-201",
      title: "Numerical Weather Prediction & Bharat Forecast System",
      titleHi: "संख्यात्मक मौसम पूर्वानुमान एवं भारत पूर्वानुमान प्रणाली",
      description:
        "Hands-on NWP workflows covering 6 km Bharat Forecast System grids, WRF physics schemes, 3D-Var data assimilation, and verification skill scores.",
      descriptionHi:
        "6 किमी भारत पूर्वानुमान प्रणाली ग्रिड, WRF भौतिकी योजनाओं, 3D-Var डेटा आत्मसात और सत्यापन कौशल स्कोर पर व्यावहारिक प्रशिक्षण।",
      subject: "Numerical Weather Prediction",
      subjectHi: "संख्यात्मक मौसम पूर्वानुमान",
      level: "Advanced",
      durationHours: 7.5,
      isPublished: true,
      trainerId: trainerSuresh.id,
      competencyId: compNwp.id,
      modules: {
        create: [
          {
            orderIndex: 1,
            title: "Governing Equations, Spectral vs Grid-Point Models & BFS 6 km",
            titleHi: "मूल समीकरण, स्पेक्ट्रल बनाम ग्रिड-पॉइंट मॉडल और BFS 6 किमी",
            contentType: "READING",
            body: "Explore hydrostatic vs non-hydrostatic dynamics, triangular cubic-octahedral grids, and how 6 km resolution captures Western Ghats orographic rain.",
            bodyHi:
              "हाइड्रोस्टेटिक बनाम नॉन-हाइड्रोस्टेटिक गतिकी और 6 किमी रिज़ॉल्यूशन द्वारा पश्चिमी घाट की वर्षा के सटीक पूर्वानुमान को समझें।",
            durationMin: 40,
          },
          {
            orderIndex: 2,
            title: "Assimilating DWR Radial Winds & INSAT Radiances",
            titleHi: "DWR रेडियल पवन और INSAT विकिरण डेटा आत्मसात",
            contentType: "PPT",
            body: "Observational quality control, background error covariance (B-matrix), and minimizing spin-up errors in monsoon depression forecasts.",
            bodyHi:
              "अवलोकन गुणवत्ता नियंत्रण और मानसून अवदाब पूर्वानुमानों में स्पिन-अप त्रुटियों को कम करना।",
            durationMin: 45,
          },
          {
            orderIndex: 3,
            title: "Forecast Verification: ETS, CSI, RMSE & Bias Diagnostics",
            titleHi: "पूर्वानुमान सत्यापन: ETS, CSI, RMSE और पूर्वाग्रह निदान",
            contentType: "PDF",
            contentUrl: "/resources/wrf-bfs-nwp-handbook.html",
            body: "Evaluating heavy rainfall (>64.5 mm/day) skill scores using gridded IMD rain-gauge observations.",
            bodyHi:
              "ग्रिडेड IMD वर्षा-मापी अवलोकनों का उपयोग करके भारी वर्षा (>64.5 मिमी/दिन) के कौशल स्कोर का मूल्यांकन।",
            durationMin: 35,
          },
        ],
      },
    },
  });

  const courseAgromet = await prisma.course.create({
    data: {
      code: "IMD-103",
      title: "Agrometeorology & Gramin Krishi Mausam Sewa (GKMS)",
      titleHi: "कृषि मौसम विज्ञान एवं ग्रामीण कृषि मौसम सेवा (GKMS)",
      description:
        "Equipping regional Agromet Field Units (AMFUs) to convert 5-day weather forecasts and NDVI/soil moisture into timely bi-weekly advisories for farmers.",
      descriptionHi:
        "क्षेत्रीय कृषि मौसम इकाइयों (AMFUs) को 5-दिवसीय पूर्वानुमान और मिट्टी की नमी को किसानों के लिए समयबद्ध सलाह में बदलने का प्रशिक्षण।",
      subject: "Agrometeorology",
      subjectHi: "कृषि मौसम विज्ञान",
      level: "Beginner",
      durationHours: 4.5,
      isPublished: true,
      trainerId: trainerSuresh.id,
      competencyId: compAgro.id,
      modules: {
        create: [
          {
            orderIndex: 1,
            title: "Agromet Observations: Soil Temperature, Evapotranspiration & AWS",
            titleHi: "कृषि मौसम प्रेक्षण: मृदा तापमान, वाष्पोत्सर्जन एवं AWS",
            contentType: "READING",
            body: "Standard IMD agromet observatory instrument calibration, Penman-Monteith PET estimation, and crop water requirement indices.",
            bodyHi:
              "मानक IMD कृषि मौसम वेधशाला उपकरण अंशांकन और फसल जल आवश्यकता सूचकांक।",
            durationMin: 30,
          },
          {
            orderIndex: 2,
            title: "Drafting Block-Level Advisories for Kharif & Rabi Crops",
            titleHi: "खरीफ और रबी फसलों के लिए ब्लॉक-स्तरीय सलाह तैयार करना",
            contentType: "PDF",
            contentUrl: "/resources/meghdoot-gkms-advisory-templates.pdf",
            body: "Integrating heatwave/frost thresholds, dry-spell alerts, and pest-weather calendars into regional language SMS/Meghdoot bulletins.",
            bodyHi:
              "लू/पाला सीमाओं और कीट-मौसम कैलेंडर को क्षेत्रीय भाषा के मेघदूत बुलेटिन में एकीकृत करना।",
            durationMin: 35,
          },
          {
            orderIndex: 3,
            title: "Drought Monitoring: SPI, SPEI & Aridity Anomaly Index",
            titleHi: "सूखा निगरानी: SPI, SPEI और शुष्कता विसंगति सूचकांक",
            contentType: "READING",
            body: "Using Standardized Precipitation Index maps to trigger early contingency crop planning with State Agriculture Departments.",
            bodyHi:
              "राज्य कृषि विभागों के साथ आकस्मिक फसल योजना शुरू करने के लिए मानकीकृत वर्षा सूचकांक मानचित्रों का उपयोग।",
            durationMin: 25,
          },
        ],
      },
    },
  });

  const courseSat = await prisma.course.create({
    data: {
      code: "IMD-202",
      title: "INSAT-3D/3DR Satellite Meteorology & Cloud Microphysics",
      titleHi: "इनसैट-3D/3DR उपग्रह मौसम विज्ञान एवं मेघ सूक्ष्मभौतिकी",
      description:
        "Operational interpretation of 6-channel Imager and 19-channel Sounder products from INSAT-3D/3DR/3DS for convective tracking and fog detection.",
      descriptionHi:
        "संवहनी ट्रैकिंग और कोहरे की पहचान के लिए INSAT-3D/3DR/3DS इमेजर और साउंडर उत्पादों की परिचालन व्याख्या।",
      subject: "Satellite Meteorology",
      subjectHi: "उपग्रह मौसम विज्ञान",
      level: "Intermediate",
      durationHours: 5.0,
      isPublished: true,
      trainerId: trainerMeera.id,
      competencyId: compSat.id,
      modules: {
        create: [
          {
            orderIndex: 1,
            title: "Visible, Water Vapor & Thermal IR Channels (10.8 / 12.0 µm)",
            titleHi: "दृश्यमान, जलवाष्प और थर्मल IR चैनल (10.8 / 12.0 µm)",
            contentType: "READING",
            body: "Differentiating deep convective overshooting tops (<-70°C) from thin cirrus and low-level stratus clouds.",
            bodyHi:
              "गहरे संवहनी शीर्ष (<-70°C) को पतले सिरस और निचले स्तर के बादलों से अलग करना।",
            durationMin: 30,
          },
          {
            orderIndex: 2,
            title: "Indo-Gangetic Plain Winter Fog & Dust RGB Composites",
            titleHi: "सिंधु-गंगा के मैदान में शीतकालीन कोहरा एवं धूल RGB संयोजन",
            contentType: "PPT",
            contentUrl: "/resources/insat-3dr-rgb-deck.html",
            body: "Using Night Microphysics RGB (12.0–10.8 µm, 10.8–3.9 µm) for aviation visibility warnings at Delhi IGI & northern airports.",
            bodyHi:
              "दिल्ली IGI और उत्तरी हवाई अड्डों पर विमानन दृश्यता चेतावनी के लिए रात्रि सूक्ष्मभौतिकी RGB का उपयोग।",
            durationMin: 35,
          },
        ],
      },
    },
  });

  // 4. Seed Trainer Library Resources (Videos, PPTs, PDFs, Study Materials)
  await prisma.trainerLibraryResource.createMany({
    data: [
      {
        title: "Doppler Weather Radar Fundamentals (NPTEL Lecture)",
        titleHi: "डॉप्लर मौसम रडार मूल सिद्धांत (NPTEL व्याख्यान)",
        resourceType: "VIDEO",
        subject: "Doppler Radar Meteorology",
        subjectHi: "डॉप्लर रडार मौसम विज्ञान",
        url: "https://www.youtube.com/watch?v=Lr4q8dIrfk0",
        description:
          "Open-courseware lecture on Doppler Weather Radar reflectivity, radial velocity, and severe storm sensing.",
        descriptionHi:
          "डॉप्लर मौसम रडार परावर्तकता, रेडियल वेग और गंभीर तूफान संवेदन पर खुला शैक्षणिक व्याख्यान।",
        fileSizeLabel: "Video Lecture",
        trainerId: trainerMeera.id,
        courseId: courseRadar.id,
      },
      {
        title: "The Dvorak Technique for Tropical Cyclones (NOAA/NHC)",
        titleHi: "उष्णकटिबंधीय चक्रवातों के लिए ड्वोरक तकनीक (NOAA/NHC)",
        resourceType: "VIDEO",
        subject: "Tropical Cyclone Forecasting",
        subjectHi: "उष्णकटिबंधीय चक्रवात पूर्वानुमान",
        url: "https://www.youtube.com/watch?v=puzwXj7sSlw",
        description:
          "Official NOAA National Hurricane Center instructional video explaining satellite Dvorak intensity estimation.",
        descriptionHi:
          "उपग्रह ड्वोरक तीव्रता आकलन की व्याख्या करने वाला आधिकारिक NOAA प्रशिक्षण वीडियो।",
        fileSizeLabel: "NOAA Training Video",
        trainerId: trainerMeera.id,
        courseId: courseCyclone.id,
      },
      {
        title: "Tropical Cyclone Dvorak Technique Field Deck (Slides)",
        titleHi: "उष्णकटिबंधीय चक्रवात ड्वोरक तकनीक प्रस्तुति डेक",
        resourceType: "PPT",
        subject: "Tropical Cyclone Forecasting",
        subjectHi: "उष्णकटिबंधीय चक्रवात पूर्वानुमान",
        url: "/resources/dvorak-cyclone-deck.html",
        description:
          "Interactive slide deck covering CI-number mapping, curved band/eye patterns, and Bay of Bengal warning protocols.",
        descriptionHi:
          "CI-नंबर मानचित्रण, आईवॉल पैटर्न और बंगाल की खाड़ी चेतावनी प्रोटोकॉल की इंटरैक्टिव स्लाइड डेक।",
        fileSizeLabel: "4 Interactive Slides",
        trainerId: trainerMeera.id,
        courseId: courseCyclone.id,
      },
      {
        title: "IMD Standard Operating Procedure: Nowcast & Squall Warnings (2026)",
        titleHi: "आईएमडी मानक संचालन प्रक्रिया: नाउकास्ट एवं झोंका चेतावनी (2026)",
        resourceType: "PDF",
        subject: "Doppler Radar Meteorology",
        subjectHi: "डॉप्लर रडार मौसम विज्ञान",
        url: "/resources/imd-nowcast-sop-2026.pdf",
        description:
          "Official operational manual defining impact thresholds, color codes, and district escalation protocols.",
        descriptionHi:
          "प्रभाव सीमा, रंग कोड और जिला स्तरीय चेतावनी प्रोटोकॉल को परिभाषित करने वाला आधिकारिक मैनुअल।",
        fileSizeLabel: "PDF Manual",
        trainerId: trainerMeera.id,
        courseId: courseRadar.id,
      },
      {
        title: "WRF-ARW & Bharat Forecast System Configuration Handbook",
        titleHi: "WRF-ARW एवं भारत पूर्वानुमान प्रणाली विन्यास पुस्तिका",
        resourceType: "STUDY_MATERIAL",
        subject: "Numerical Weather Prediction",
        subjectHi: "संख्यात्मक मौसम पूर्वानुमान",
        url: "/resources/wrf-bfs-nwp-handbook.html",
        description:
          "Reference namelist parameters, cumulus schemes (Kain-Fritsch vs explicit convection), and ETS/CSI verification formulas.",
        descriptionHi:
          "संदर्भ नेमलिस्ट पैरामीटर, क्यूम्यलस योजनाएं और ETS/CSI सत्यापन सूत्र।",
        fileSizeLabel: "Interactive Study Kit",
        trainerId: trainerSuresh.id,
        courseId: courseNwp.id,
      },
      {
        title: "Meghdoot & GKMS District Agromet Advisory Templates",
        titleHi: "मेघदूत एवं GKMS जिला कृषि मौसम सलाह टेम्पलेट्स",
        resourceType: "PDF",
        subject: "Agrometeorology",
        subjectHi: "कृषि मौसम विज्ञान",
        url: "/resources/meghdoot-gkms-advisory-templates.pdf",
        description:
          "Bilingual crop-stage weather advisory matrix for paddy, wheat, cotton, and pulses.",
        descriptionHi:
          "धान, गेहूं, कपास और दलहन के लिए द्विभाषी फसल-चरण मौसम सलाह मैट्रिक्स।",
        fileSizeLabel: "PDF Guide",
        trainerId: trainerSuresh.id,
        courseId: courseAgromet.id,
      },
      {
        title: "INSAT-3DR Fog & Convective RGB Interpretation Guide",
        titleHi: "इनसैट-3DR कोहरा एवं संवहनी RGB व्याख्या मार्गदर्शिका",
        resourceType: "PPT",
        subject: "Satellite Meteorology",
        subjectHi: "उपग्रह मौसम विज्ञान",
        url: "/resources/insat-3dr-rgb-deck.html",
        description:
          "Interactive slide guide for interpreting Night Microphysics Fog RGB and convective brightness temperatures.",
        descriptionHi:
          "रात्रि सूक्ष्मभौतिकी कोहरा RGB और संवहनी चमक तापमान की व्याख्या के लिए स्लाइड गाइड।",
        fileSizeLabel: "3 Interactive Slides",
        trainerId: trainerMeera.id,
        courseId: courseSat.id,
      },
    ],
  });

  // 5. Seed Assessments (Baseline Competency Quiz + Timed Subject MCQs)
  const baselineDeadline = new Date("2026-12-31T23:59:59Z");

  await prisma.assessment.create({
    data: {
      title: "IMD Role-Based Competency Baseline Assessment",
      titleHi: "आईएमडी भूमिका-आधारित दक्षता आधारभूत मूल्यांकन",
      subject: "Multi-Domain IMD Baseline",
      subjectHi: "बहु-क्षेत्रीय आईएमडी आधारभूत",
      description:
        "Diagnostic baseline quiz across Radar, Cyclone, NWP, Agrometeorology, and INSAT Satellite competencies to generate your personalized learning path.",
      isBaseline: true,
      passingScore: 70,
      durationMin: 15,
      deadline: baselineDeadline,
      questions: {
        create: [
          {
            orderIndex: 1,
            competencyId: compRadar.id,
            prompt:
              "Which Doppler Weather Radar band is primarily deployed along India's coastline by IMD for long-range tropical cyclone surveillance?",
            promptHi:
              "लम्बी दूरी की उष्णकटिबंधीय चक्रवात निगरानी के लिए भारत की तटरेखा पर आईएमडी द्वारा मुख्यतः किस डॉप्लर मौसम रडार बैंड का उपयोग किया जाता है?",
            optionsJson: JSON.stringify([
              "S-band (10 cm wavelength)",
              "X-band (3 cm wavelength)",
              "Ka-band (0.8 cm wavelength)",
              "Ku-band (2 cm wavelength)",
            ]),
            optionsHiJson: JSON.stringify([
              "S-बैंड (10 सेमी तरंगदैर्ध्य)",
              "X-बैंड (3 सेमी तरंगदैर्ध्य)",
              "Ka-बैंड (0.8 सेमी तरंगदैर्ध्य)",
              "Ku-बैंड (2 सेमी तरंगदैर्ध्य)",
            ]),
            correctIndex: 0,
            explanation:
              "S-band suffers minimal attenuation in heavy tropical rainbands, making it ideal for coastal cyclone monitoring up to 400–500 km.",
          },
          {
            orderIndex: 2,
            competencyId: compCyclone.id,
            prompt:
              "In IMD's Tropical Cyclone intensity scale, what Maximum Sustained Surface Wind (3-min mean) corresponds to a 'Very Severe Cyclonic Storm (VSCS)'?",
            promptHi:
              "आईएमडी के उष्णकटिबंधीय चक्रवात तीव्रता पैमाने में, 'अति गंभीर चक्रवाती तूफान (VSCS)' के लिए अधिकतम सतही पवन गति (3-मिनट औसत) क्या है?",
            optionsJson: JSON.stringify([
              "34–47 knots",
              "48–63 knots",
              "64–89 knots",
              "90–119 knots",
            ]),
            optionsHiJson: JSON.stringify([
              "34–47 समुद्री मील (knots)",
              "48–63 समुद्री मील (knots)",
              "64–89 समुद्री मील (knots)",
              "90–119 समुद्री मील (knots)",
            ]),
            correctIndex: 2,
            explanation:
              "IMD classifies 64–89 kt (118–166 km/h) as a Very Severe Cyclonic Storm (VSCS).",
          },
          {
            orderIndex: 3,
            competencyId: compNwp.id,
            prompt:
              "What horizontal grid spacing does MoES/IITM's operational Bharat Forecast System (BFS) run at for high-resolution national weather prediction?",
            promptHi:
              "उच्च-रिज़ॉल्यूशन राष्ट्रीय मौसम पूर्वानुमान के लिए MoES/IITM की परिचालन भारत पूर्वानुमान प्रणाली (BFS) किस क्षैतिज ग्रिड अंतराल पर चलती है?",
            optionsJson: JSON.stringify([
              "27 km",
              "12 km",
              "6 km",
              "50 km",
            ]),
            optionsHiJson: JSON.stringify([
              "27 किमी",
              "12 किमी",
              "6 किमी",
              "50 किमी",
            ]),
            correctIndex: 2,
            explanation:
              "The Bharat Forecast System operates at 6 km global/regional resolution—doubling the previous 12 km GFS baseline.",
          },
          {
            orderIndex: 4,
            competencyId: compAgro.id,
            prompt:
              "Under Gramin Krishi Mausam Sewa (GKMS), how frequently are district and block-level Agromet Advisories routinely issued?",
            promptHi:
              "ग्रामीण कृषि मौसम सेवा (GKMS) के तहत जिला और ब्लॉक स्तर की कृषि मौसम सलाह सामान्यतः कितनी बार जारी की जाती है?",
            optionsJson: JSON.stringify([
              "Once a month",
              "Twice a week (Tuesday & Friday)",
              "Once per season",
              "Annually before Kharif",
            ]),
            optionsHiJson: JSON.stringify([
              "महीने में एक बार",
              "सप्ताह में दो बार (मंगलवार और शुक्रवार)",
              "प्रति मौसम एक बार",
              "खरीफ से पहले वार्षिक",
            ]),
            correctIndex: 1,
            explanation:
              "AMFUs and DAMUs publish GKMS bulletins every Tuesday and Friday based on 5-day weather forecasts.",
          },
          {
            orderIndex: 5,
            competencyId: compSat.id,
            prompt:
              "In INSAT-3D/3DR nighttime fog detection, which brightness temperature difference channel pair highlights low stratus and radiation fog?",
            promptHi:
              "INSAT-3D/3DR रात्रिकालीन कोहरा पहचान में, कौन-सा चमक तापमान अंतर चैनल युग्म निचले स्तर के कोहरे को दर्शाता है?",
            optionsJson: JSON.stringify([
              "10.8 µm minus 3.9 µm",
              "Visible 0.65 µm minus 1.6 µm",
              "6.8 µm Water Vapor only",
              "Surface albedo ratio",
            ]),
            optionsHiJson: JSON.stringify([
              "10.8 µm घटा 3.9 µm",
              "दृश्यमान 0.65 µm घटा 1.6 µm",
              "केवल 6.8 µm जलवाष्प",
              "सतह एल्बिडो अनुपात",
            ]),
            correctIndex: 0,
            explanation:
              "Water droplets in fog have lower emissivity at 3.9 µm than at 10.8 µm, creating a clear BTD signature at night.",
          },
        ],
      },
    },
  });

  await prisma.assessment.create({
    data: {
      title: "IMD-101 Certification Quiz: Doppler Radar & Nowcasting",
      titleHi: "IMD-101 प्रमाणन प्रश्नोत्तरी: डॉप्लर रडार एवं नाउकास्टिंग",
      subject: "Doppler Radar Meteorology",
      subjectHi: "डॉप्लर रडार मौसम विज्ञान",
      description:
        "Strict timed MCQ evaluation required to earn your IMD-101 verifiable certificate.",
      isBaseline: false,
      passingScore: 70,
      durationMin: 15,
      deadline: new Date("2026-12-28T18:00:00Z"),
      courseId: courseRadar.id,
      competencyId: compRadar.id,
      questions: {
        create: [
          {
            orderIndex: 1,
            competencyId: compRadar.id,
            prompt:
              "What radar reflectivity threshold (dBZ) typically indicates heavy hail-bearing convective cores in severe storms?",
            promptHi:
              "गंभीर तूफानों में भारी ओलावृष्टि वाले संवहनी कोर को सामान्यतः कौन-सी रडार परावर्तकता सीमा (dBZ) दर्शाती है?",
            optionsJson: JSON.stringify([
              "15–25 dBZ",
              "30–35 dBZ",
              "55+ dBZ",
              "5–10 dBZ",
            ]),
            optionsHiJson: JSON.stringify([
              "15–25 dBZ",
              "30–35 dBZ",
              "55+ dBZ",
              "5–10 dBZ",
            ]),
            correctIndex: 2,
          },
          {
            orderIndex: 2,
            competencyId: compRadar.id,
            prompt:
              "A bow-shaped reflectivity echo in a squall line primarily signals high risk of:",
            promptHi:
              "स्क्वॉल लाइन में धनुषाकार (Bow) परावर्तकता मुख्य रूप से किसके उच्च जोखिम का संकेत देती है?",
            optionsJson: JSON.stringify([
              "Persistent radiation fog",
              "Damaging straight-line surface wind gusts",
              "Clear-sky nocturnal cooling",
              "Stratospheric ozone depletion",
            ]),
            optionsHiJson: JSON.stringify([
              "स्थायी विकिरण कोहरा",
              "नुकसानदेह सीधी सतही तेज हवा के झोंके",
              "साफ आकाश में रात्रि शीतलन",
              "समतापमंडलीय ओजोन क्षरण",
            ]),
            correctIndex: 1,
          },
          {
            orderIndex: 3,
            competencyId: compRadar.id,
            prompt:
              "In IMD's district Nowcast system, what lead time is covered by severe weather Nowcast bulletins?",
            promptHi:
              "आईएमडी की जिला नाउकास्ट प्रणाली में, गंभीर मौसम नाउकास्ट बुलेटिन कितने समय की अवधि को कवर करते हैं?",
            optionsJson: JSON.stringify([
              "0 to 3 hours",
              "5 to 7 days",
              "15 to 30 days",
              "Seasonal (4 months)",
            ]),
            optionsHiJson: JSON.stringify([
              "0 से 3 घंटे",
              "5 से 7 दिन",
              "15 से 30 दिन",
              "मौसमी (4 माह)",
            ]),
            correctIndex: 0,
          },
        ],
      },
    },
  });

  await prisma.assessment.create({
    data: {
      title: "IMD-102 Certification Quiz: Tropical Cyclone Forecasting",
      titleHi: "IMD-102 प्रमाणन प्रश्नोत्तरी: उष्णकटिबंधीय चक्रवात पूर्वानुमान",
      subject: "Tropical Cyclone Forecasting",
      subjectHi: "उष्णकटिबंधीय चक्रवात पूर्वानुमान",
      description:
        "Timed evaluation covering Dvorak T-numbers, track cones, and storm surge warnings.",
      isBaseline: false,
      passingScore: 70,
      durationMin: 15,
      deadline: new Date("2026-12-30T18:00:00Z"),
      courseId: courseCyclone.id,
      competencyId: compCyclone.id,
      questions: {
        create: [
          {
            orderIndex: 1,
            competencyId: compCyclone.id,
            prompt:
              "Which Regional Specialized Meteorological Centre (RSMC) issues official cyclone advisories and naming for the North Indian Ocean?",
            promptHi:
              "उत्तरी हिंद महासागर के लिए आधिकारिक चक्रवात सलाह और नामकरण कौन-सा क्षेत्रीय विशिष्ट मौसम विज्ञान केंद्र (RSMC) जारी करता है?",
            optionsJson: JSON.stringify([
              "RSMC New Delhi (IMD)",
              "RSMC Tokyo",
              "RSMC Miami",
              "RSMC Nadi",
            ]),
            optionsHiJson: JSON.stringify([
              "RSMC नई दिल्ली (IMD)",
              "RSMC टोक्यो",
              "RSMC मियामी",
              "RSMC नादी",
            ]),
            correctIndex: 0,
          },
          {
            orderIndex: 2,
            competencyId: compCyclone.id,
            prompt:
              "Total sea-level inundation during cyclone landfall equals Storm Surge combined with:",
            promptHi:
              "चक्रवात लैंडफॉल के दौरान कुल समुद्री जलप्लावन तूफानी लहर के साथ किसके योग के बराबर होता है?",
            optionsJson: JSON.stringify([
              "Astronomical Tide",
              "Barometric dry bias",
              "Stratospheric jet speed",
              "Soil moisture deficit",
            ]),
            optionsHiJson: JSON.stringify([
              "खगोलीय ज्वार (Astronomical Tide)",
              "बैरोमेट्रिक शुष्क पूर्वाग्रह",
              "समतापमंडलीय जेट गति",
              "मृदा नमी की कमी",
            ]),
            correctIndex: 0,
          },
        ],
      },
    },
  });

  const agroAssessment = await prisma.assessment.create({
    data: {
      title: "IMD-103 Certification Quiz: Agrometeorology & GKMS",
      titleHi: "IMD-103 प्रमाणन प्रश्नोत्तरी: कृषि मौसम विज्ञान एवं GKMS",
      subject: "Agrometeorology",
      subjectHi: "कृषि मौसम विज्ञान",
      description:
        "Evaluation on GKMS crop advisory workflows, PET estimation, and drought indices.",
      isBaseline: false,
      passingScore: 70,
      durationMin: 15,
      deadline: new Date("2026-12-29T18:00:00Z"),
      courseId: courseAgromet.id,
      competencyId: compAgro.id,
      questions: {
        create: [
          {
            orderIndex: 1,
            competencyId: compAgro.id,
            prompt:
              "Which mobile application developed by MoES/IMD/ICAR delivers GKMS block-level agromet advisories directly to farmers?",
            promptHi:
              "किसानों तक सीधे GKMS ब्लॉक-स्तरीय कृषि मौसम सलाह पहुंचाने वाला MoES/IMD/ICAR मोबाइल ऐप कौन-सा है?",
            optionsJson: JSON.stringify([
              "Meghdoot",
              "MausamRadar Pro",
              "Bhu-Nakshe",
              "SagarVani Only",
            ]),
            optionsHiJson: JSON.stringify([
              "मेघदूत (Meghdoot)",
              "मौसम रडार प्रो",
              "भू-नक्शे",
              "केवल सागरवाणी",
            ]),
            correctIndex: 0,
          },
        ],
      },
    },
  });

  await prisma.assessment.create({
    data: {
      title: "IMD-101 Practice Check (Expired Deadline Demo)",
      titleHi: "IMD-101 अभ्यास परीक्षा (समाप्त अंतिम तिथि डेमो)",
      subject: "Doppler Radar Meteorology",
      subjectHi: "डॉप्लर रडार मौसम विज्ञान",
      description:
        "Demonstrates automatic submission locking once the strict deadline has passed.",
      isBaseline: false,
      passingScore: 70,
      durationMin: 10,
      deadline: new Date("2026-12-01T18:00:00Z"),
      courseId: courseRadar.id,
      competencyId: compRadar.id,
      questions: {
        create: [
          {
            orderIndex: 1,
            competencyId: compRadar.id,
            prompt:
              "Which meteorological parameter is measured directly via Doppler phase shift?",
            promptHi:
              "डॉप्लर चरण बदलाव के माध्यम से सीधे किस मौसम संबंधी पैरामीटर को मापा जाता है?",
            optionsJson: JSON.stringify([
              "Radial velocity of precipitation targets",
              "Surface barometric pressure",
              "Stratospheric ozone column",
              "Soil moisture tension",
            ]),
            optionsHiJson: JSON.stringify([
              "वर्षण लक्ष्यों का रेडियल वेग",
              "सतही वायुदाब",
              "समतापमंडलीय ओजोन परत",
              "मृदा नमी तनाव",
            ]),
            correctIndex: 0,
          },
        ],
      },
    },
  });

  // 6. Seed Enrollments, Submission, Feedback & Sample Verifiable Certificate
  await prisma.enrollment.create({
    data: {
      userId: traineeAarav.id,
      courseId: courseRadar.id,
      status: "IN_PROGRESS",
      progressPct: 33,
      completedModuleIds: JSON.stringify([]),
    },
  });

  await prisma.enrollment.create({
    data: {
      userId: traineePriya.id,
      courseId: courseAgromet.id,
      status: "COMPLETED",
      progressPct: 100,
      completedModuleIds: JSON.stringify(["m1", "m2", "m3"]),
      completedAt: new Date("2026-12-12T10:30:00Z"),
    },
  });

  await prisma.submission.create({
    data: {
      userId: traineePriya.id,
      assessmentId: agroAssessment.id,
      answersJson: JSON.stringify({ "0": 0 }),
      scorePct: 100,
      passed: true,
    },
  });

  await prisma.feedback.create({
    data: {
      rating: 5,
      comment:
        "Excellent GKMS advisory templates and drought-index examples directly applicable in Pune AMFU operations.",
      userId: traineePriya.id,
      courseId: courseAgromet.id,
      trainerId: trainerSuresh.id,
    },
  });

  await prisma.certificate.create({
    data: {
      certificateCode: "IMD-CERT-2026-8421",
      qrPayload: "https://vidyasathi.imd.gov.in/verify/IMD-CERT-2026-8421",
      scorePct: 100,
      userId: traineePriya.id,
      courseId: courseAgromet.id,
    },
  });

  // 7. Seed Dynamic Homepage Notices (Announcements, Notifications, Achievements, New Content)
  await prisma.homepageNotice.createMany({
    data: [
      {
        category: "ANNOUNCEMENT",
        title: "MoES Mission Mausam Capacity Building Cohort — Q1 2027",
        titleHi: "पृथ्वी विज्ञान मंत्रालय मिशन मौसम क्षमता निर्माण बैच — Q1 2027",
        summary:
          "All Regional Meteorological Centres (RMCs) and State Agromet Units are requested to nominate Scientific Assistants & Scientists-B for the Doppler Radar & NWP certification tracks.",
        summaryHi:
          "सभी क्षेत्रीय मौसम विज्ञान केंद्रों (RMCs) और राज्य कृषि-मौसम इकाइयों से डॉप्लर रडार और NWP प्रमाणन के लिए नामांकन आमंत्रित हैं।",
        badge: "MoES Directive",
        badgeHi: "मंत्रालय निर्देश",
        isPinned: true,
        publishedAt: new Date("2026-12-15T09:00:00Z"),
      },
      {
        category: "NOTIFICATION",
        title: "Strict Assessment Deadline: IMD-101 Doppler Radar MCQ Quiz",
        titleHi: "अनिवार्य मूल्यांकन अंतिम तिथि: IMD-101 डॉप्लर रडार परीक्षा",
        summary:
          "Enrolled trainees in Cyclone & Radar divisions must complete the timed IMD-101 evaluation before 28 Dec 2026, 18:00 IST for Q4 compliance.",
        summaryHi:
          "चक्रवात एवं रडार प्रभाग के पंजीकृत प्रशिक्षुओं को 28 दिसंबर 2026 शाम 6:00 बजे तक समयबद्ध IMD-101 मूल्यांकन पूरा करना अनिवार्य है।",
        badge: "Deadline: 28 Dec",
        badgeHi: "अंतिम तिथि: 28 दिसं",
        isPinned: true,
        publishedAt: new Date("2026-12-14T11:30:00Z"),
      },
      {
        category: "ACHIEVEMENT",
        title: "94.2% Cyclone Track & Landfall Accuracy Milestone Across Eastern RMCs",
        titleHi: "पूर्वी क्षेत्रीय मौसम केंद्रों में 94.2% चक्रवात ट्रैक पूर्वानुमान सटीकता",
        summary:
          "420+ IMD forecasters trained on Dvorak ADT & Storm Surge modeling achieved record lead-time precision during the 2026 North Indian Ocean cyclone season.",
        summaryHi:
          "ड्वोरक ADT और तूफानी लहर मॉडलिंग में प्रशिक्षित 420+ आईएमडी पूर्वानुमानकर्ताओं ने 2026 चक्रवात सत्र में रिकॉर्ड सटीकता हासिल की।",
        badge: "IMD Milestone",
        badgeHi: "आईएमडी उपलब्धि",
        isPinned: false,
        publishedAt: new Date("2026-12-12T15:00:00Z"),
      },
      {
        category: "NEW_CONTENT",
        title: "New Course: Numerical Weather Prediction & 6 km Bharat Forecast System",
        titleHi: "नया पाठ्यक्रम: संख्यात्मक मौसम पूर्वानुमान एवं 6 किमी भारत पूर्वानुमान प्रणाली",
        summary:
          "Added 3 interactive modules, WRF namelist study kits, and DWR assimilation slides authored by Dr. Suresh Kulkarni (NWP Division).",
        summaryHi:
          "डॉ. सुरेश कुलकर्णी (NWP प्रभाग) द्वारा तैयार 3 मॉड्यूल, WRF अध्ययन सामग्री और DWR आत्मसात स्लाइड्स जोड़ी गईं।",
        badge: "New Course",
        badgeHi: "नया पाठ्यक्रम",
        isPinned: false,
        publishedAt: new Date("2026-12-11T10:15:00Z"),
      },
      {
        category: "NEW_CONTENT",
        title: "Library Upload: INSAT-3DR Winter Fog & Convective RGB Guide",
        titleHi: "पुस्तकालय अपलोड: इनसैट-3DR शीतकालीन कोहरा एवं संवहनी RGB मार्गदर्शिका",
        summary:
          "Fresh slide deck and SOP reference added to the Trainer Library for northern airport aviation meteorology teams.",
        summaryHi:
          "उत्तरी हवाई अड्डों की विमानन मौसम विज्ञान टीमों के लिए नई स्लाइड डेक और SOP संदर्भ जोड़ा गया।",
        badge: "Library Asset",
        badgeHi: "पुस्तकालय सामग्री",
        isPinned: false,
        publishedAt: new Date("2026-12-10T08:45:00Z"),
      },
      {
        category: "NOTIFICATION",
        title: "New Trainee & Faculty Registrations Require Nodal Admin Approval",
        titleHi: "नए प्रशिक्षु एवं संकाय पंजीकरण के लिए नोडल प्रशासक अनुमोदन आवश्यक",
        summary:
          "Newly signed-up staff remain in PENDING verification status until validated by the MoES Capacity Building Nodal Officer.",
        summaryHi:
          "नए पंजीकृत कर्मचारी MoES नोडल अधिकारी द्वारा सत्यापित होने तक लंबित (PENDING) स्थिति में रहेंगे।",
        badge: "Governance",
        badgeHi: "प्रशासनिक सूचना",
        isPinned: false,
        publishedAt: new Date("2026-12-09T12:00:00Z"),
      },
    ],
  });

  console.log("Seed completed successfully!");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
