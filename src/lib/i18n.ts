export type Locale = "en" | "hi";

export const LOCALE_COOKIE_NAME = "vs_locale";

export interface Dictionary {
  portalName: string;
  portalSubtitle: string;
  ministryHeader: string;
  problemStatementBadge: string;
  navHome: string;
  navLogin: string;
  navSignup: string;
  navDashboard: string;
  navLogout: string;
  langToggleLabel: string;
  heroTag: string;
  heroTitle: string;
  heroDesc: string;
  ctaLogin: string;
  ctaSignup: string;
  ctaOpenWorkspace: string;
  statsCourses: string;
  statsCompetencies: string;
  statsTrainers: string;
  statsResources: string;
  sectionNoticesTitle: string;
  sectionNoticesSub: string;
  sectionCoursesTitle: string;
  sectionCoursesSub: string;
  sectionClosedLoopTitle: string;
  catAll: string;
  catAnnouncement: string;
  catNotification: string;
  catAchievement: string;
  catNewContent: string;
  loginTitle: string;
  loginSubtitle: string;
  demoHeading: string;
  demoSubheading: string;
  emailLabel: string;
  passwordLabel: string;
  signInButton: string;
  signingInButton: string;
  noAccountPrompt: string;
  signupLink: string;
  signupTitle: string;
  signupSubtitle: string;
  fullNameLabel: string;
  roleLabel: string;
  roleTrainee: string;
  roleTrainer: string;
  departmentLabel: string;
  cadreLabel: string;
  qualificationsLabel: string;
  experienceLabel: string;
  interestsOrTagsLabel: string;
  skillsLabel: string;
  createAccountButton: string;
  creatingAccountButton: string;
  haveAccountPrompt: string;
  loginLink: string;
  approvalPendingTitle: string;
  approvalPendingDesc: string;
  approvalRejectedTitle: string;
  approvalRejectedDesc: string;
  statusApproved: string;
  statusPending: string;
  statusRejected: string;
  footerText: string;
}

export const DICTIONARIES: Record<Locale, Dictionary> = {
  en: {
    portalName: "VidyaSathi — CAPACITY CONNECT",
    portalSubtitle:
      "Ministry of Earth Sciences (MoES) & India Meteorological Department (IMD)",
    ministryHeader:
      "Government of India • Ministry of Earth Sciences • India Meteorological Department",
    problemStatementBadge: "SIH PS 26075 • Capacity Building & LMS Portal",
    navHome: "Portal Home",
    navLogin: "Sign In",
    navSignup: "Register",
    navDashboard: "My Workspace",
    navLogout: "Sign Out",
    langToggleLabel: "हिंदी",
    heroTag: "Mission Karmayogi & MoES Capacity Building",
    heroTitle:
      "Centralized Meteorological Training, Competency Mapping & Digital LMS",
    heroDesc:
      "Empowering IMD scientists, meteorological observers, agromet officers, and trainers with structured courses, timed assessments, library resources, and verifiable QR certifications.",
    ctaLogin: "Sign In / Demo Access",
    ctaSignup: "New Trainee / Trainer Registration",
    ctaOpenWorkspace: "Open My Workspace",
    statsCourses: "IMD Courses",
    statsCompetencies: "Core Competencies",
    statsTrainers: "Expert Faculty",
    statsResources: "Library Assets",
    sectionNoticesTitle: "MoES & IMD Live Bulletin",
    sectionNoticesSub:
      "Official notifications, announcements, departmental achievements, and newly added learning content",
    sectionCoursesTitle: "Featured IMD Training Modules",
    sectionCoursesSub:
      "Curated capacity-building tracks across Doppler Radar, Tropical Cyclones, NWP, Agrometeorology, and Satellite Systems",
    sectionClosedLoopTitle: "End-to-End Capacity Building Loop",
    catAll: "All Updates",
    catAnnouncement: "Announcements",
    catNotification: "Notifications",
    catAchievement: "Achievements",
    catNewContent: "New Content",
    loginTitle: "Sign In to Capacity Connect",
    loginSubtitle:
      "Authenticate with your MoES / IMD account or autofill a pre-approved demo account below.",
    demoHeading: "1-Click Demo Credentials (Pre-Approved)",
    demoSubheading:
      "Autofills real credentials and signs in through the standard authentication API.",
    emailLabel: "Official Email",
    passwordLabel: "Password",
    signInButton: "Sign In",
    signingInButton: "Verifying credentials...",
    noAccountPrompt: "New IMD trainee or faculty member?",
    signupLink: "Register for Approval",
    signupTitle: "Trainee & Trainer Registration",
    signupSubtitle:
      "New registrations enter a PENDING queue until verified and approved by an MoES/IMD Admin.",
    fullNameLabel: "Full Name",
    roleLabel: "Account Role",
    roleTrainee: "Trainee (Official / Observer / Scientist)",
    roleTrainer: "Trainer / Subject Matter Faculty",
    departmentLabel: "IMD Division / Directorate",
    cadreLabel: "Designation / Cadre",
    qualificationsLabel: "Academic & Technical Qualifications",
    experienceLabel: "Work / Training Experience",
    interestsOrTagsLabel: "Subject Interests / Expertise Tags",
    skillsLabel: "Core Meteorological & Technical Skills",
    createAccountButton: "Submit Registration",
    creatingAccountButton: "Submitting...",
    haveAccountPrompt: "Already registered?",
    loginLink: "Sign In",
    approvalPendingTitle: "Account Pending Admin Approval",
    approvalPendingDesc:
      "Your credentials are valid, and your profile is currently in the MoES/IMD Admin verification queue. Dashboard access unlocks once approved.",
    approvalRejectedTitle: "Registration Not Approved",
    approvalRejectedDesc:
      "Your account request was marked as rejected by the Nodal Administrator. Please contact the MoES Training Directorate.",
    statusApproved: "APPROVED",
    statusPending: "PENDING APPROVAL",
    statusRejected: "REJECTED",
    footerText:
      "VidyaSathi — Capacity Connect • SIH PS 26075 • Ministry of Earth Sciences & India Meteorological Department",
  },
  hi: {
    portalName: "विद्यासाथी — कैपेसिटी कनेक्ट",
    portalSubtitle:
      "पृथ्वी विज्ञान मंत्रालय (MoES) एवं भारत मौसम विज्ञान विभाग (IMD)",
    ministryHeader:
      "भारत सरकार • पृथ्वी विज्ञान मंत्रालय • भारत मौसम विज्ञान विभाग",
    problemStatementBadge: "SIH PS 26075 • क्षमता निर्माण एवं एलएमएस पोर्टल",
    navHome: "पोर्टल होम",
    navLogin: "लॉगिन",
    navSignup: "पंजीकरण",
    navDashboard: "मेरा कार्यक्षेत्र",
    navLogout: "लॉगआउट",
    langToggleLabel: "English",
    heroTag: "मिशन कर्मयोगी एवं पृथ्वी विज्ञान मंत्रालय क्षमता निर्माण",
    heroTitle:
      "केंद्रीकृत मौसम विज्ञान प्रशिक्षण, दक्षता मानचित्रण एवं डिजिटल एलएमएस",
    heroDesc:
      "आईएमडी वैज्ञानिकों, मौसम विज्ञान प्रेक्षकों, कृषि-मौसम अधिकारियों और प्रशिक्षकों को संरचित पाठ्यक्रम, समयबद्ध मूल्यांकन, पुस्तकालय संसाधन और सत्यापन योग्य क्यूआर प्रमाणपत्रों से सशक्त बनाना।",
    ctaLogin: "साइन इन / डेमो एक्सेस",
    ctaSignup: "नया प्रशिक्षु / प्रशिक्षक पंजीकरण",
    ctaOpenWorkspace: "मेरा कार्यक्षेत्र खोलें",
    statsCourses: "आईएमडी पाठ्यक्रम",
    statsCompetencies: "मुख्य दक्षताएं",
    statsTrainers: "विशेषज्ञ संकाय",
    statsResources: "पुस्तकालय संसाधन",
    sectionNoticesTitle: "मंत्रालय एवं आईएमडी लाइव बुलेटिन",
    sectionNoticesSub:
      "आधिकारिक अधिसूचनाएं, घोषणाएं, विभागीय उपलब्धियां और नव-जोड़ी गई शिक्षण सामग्री",
    sectionCoursesTitle: "प्रमुख आईएमडी प्रशिक्षण पाठ्यक्रम",
    sectionCoursesSub:
      "डॉप्लर रडार, उष्णकटिबंधीय चक्रवात, एनडब्ल्यूपी, कृषि मौसम विज्ञान और उपग्रह प्रणालियों में विशेष पाठ्यक्रम",
    sectionClosedLoopTitle: "संपूर्ण क्षमता निर्माण चक्र",
    catAll: "सभी अपडेट",
    catAnnouncement: "घोषणाएं",
    catNotification: "अधिसूचनाएं",
    catAchievement: "उपलब्धियां",
    catNewContent: "नई सामग्री",
    loginTitle: "कैपेसिटी कनेक्ट में साइन इन करें",
    loginSubtitle:
      "अपने MoES / IMD खाते से प्रमाणित करें या नीचे दिए पूर्व-स्वीकृत डेमो खाते का उपयोग करें।",
    demoHeading: "1-क्लिक डेमो क्रेडेंशियल (पूर्व-स्वीकृत)",
    demoSubheading:
      "वास्तविक क्रेडेंशियल भरता है और मानक प्रमाणीकरण API से लॉगिन करता है।",
    emailLabel: "आधिकारिक ईमेल",
    passwordLabel: "पासवर्ड",
    signInButton: "साइन इन करें",
    signingInButton: "सत्यापन हो रहा है...",
    noAccountPrompt: "क्या आप नए आईएमडी प्रशिक्षु या संकाय सदस्य हैं?",
    signupLink: "अनुमोदन के लिए पंजीकरण करें",
    signupTitle: "प्रशिक्षु एवं प्रशिक्षक पंजीकरण",
    signupSubtitle:
      "नए पंजीकरण तब तक लंबित (PENDING) रहते हैं जब तक MoES/IMD प्रशासक द्वारा अनुमोदित न हों।",
    fullNameLabel: "पूरा नाम",
    roleLabel: "खाता भूमिका",
    roleTrainee: "प्रशिक्षु (अधिकारी / प्रेक्षक / वैज्ञानिक)",
    roleTrainer: "प्रशिक्षक / विषय विशेषज्ञ संकाय",
    departmentLabel: "आईएमडी प्रभाग / निदेशालय",
    cadreLabel: "पदनाम / संवर्ग",
    qualificationsLabel: "शैक्षणिक एवं तकनीकी योग्यता",
    experienceLabel: "कार्य / प्रशिक्षण अनुभव",
    interestsOrTagsLabel: "विषय रुचियां / विशेषज्ञता टैग",
    skillsLabel: "मुख्य मौसम विज्ञान एवं तकनीकी कौशल",
    createAccountButton: "पंजीकरण सबमिट करें",
    creatingAccountButton: "सबमिट हो रहा है...",
    haveAccountPrompt: "पहले से पंजीकृत हैं?",
    loginLink: "साइन इन करें",
    approvalPendingTitle: "खाता प्रशासक अनुमोदन के लिए लंबित है",
    approvalPendingDesc:
      "आपके क्रेडेंशियल मान्य हैं, और आपकी प्रोफ़ाइल वर्तमान में MoES/IMD प्रशासक सत्यापन कतार में है। अनुमोदन के बाद डैशबोर्ड खुल जाएगा।",
    approvalRejectedTitle: "पंजीकरण अस्वीकृत",
    approvalRejectedDesc:
      "आपका खाता अनुरोध नोडल प्रशासक द्वारा अस्वीकृत किया गया है। कृपया MoES प्रशिक्षण निदेशालय से संपर्क करें।",
    statusApproved: "स्वीकृत",
    statusPending: "अनुमोदन लंबित",
    statusRejected: "अस्वीकृत",
    footerText:
      "विद्यासाथी — कैपेसिटी कनेक्ट • SIH PS 26075 • पृथ्वी विज्ञान मंत्रालय एवं भारत मौसम विज्ञान विभाग",
  },
};

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale] ?? DICTIONARIES.en;
}
