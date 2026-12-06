import type { CollegeSettingsData, GenderOption } from "./types";

export const DEFAULT_COLLEGE_SETTINGS: CollegeSettingsData = {
  id: 1,
  universityName: "JAWAHARLAL NEHRU TECHNOLOGICAL UNIVERSITY HYDERABAD",
  collegeName: "UNIVERSITY COLLEGE OF ENGINEERING WANAPARTHY",
  collegeShortName: "JNTUH University College of Engineering Wanaparthy",
  address:
    "Narsingaipalli, Gopalpet Road, Wanaparthy Dist. Telangana State-509103",
  website: "www.jntuh.ac.in",
  email: "principal-jntuhucew@jntuh.ac.in",
  mobile: "8712118828",
  principalName: "Dr. N. V. S. RAJU",
  principalDesignation: "Professor of Mechanical Engg.,",
  principalTitle: "PRINCIPAL",
  stampLine1: "JNTUH UNIVERSITY COLLEGE OF ENGINEERING",
  stampLine2: "WANAPARTHY - 509 103",
  refPrefix: "UCEW/BON",
  nextSerial: 1,
  showRefNo: true,
  showStampPlaceholder: false,
  logoDataUrl: null,
  sealDataUrl: null,
  signatureDataUrl: null,
};

export const PURPOSE_OPTIONS = [
  "SCHOLARSHIP",
  "EDUCATION LOAN",
  "PASSPORT APPLICATION",
  "BUS / TRAIN CONCESSION PASS",
  "INTERNSHIP / INDUSTRIAL TRAINING",
  "HOSTEL ACCOMMODATION",
  "VISA APPLICATION",
  "FEE REIMBURSEMENT",
] as const;

export const COURSE_OPTIONS = [
  "B.Tech",
  "M.Tech",
  "B.E.",
  "B.Sc",
  "M.Sc",
  "B.Com",
  "BBA",
  "MBA",
  "MCA",
  "Diploma",
] as const;

export const YEAR_OPTIONS = [
  "I Year",
  "II Year",
  "III Year",
  "IV Year",
  "I Semester",
  "II Semester",
  "III Semester",
  "IV Semester",
  "V Semester",
  "VI Semester",
  "VII Semester",
  "VIII Semester",
] as const;

export const BRANCH_PRESETS = [
  "COMPUTER SCIENCE AND ENGINEERING",
  "COMPUTER SCIENCE AND ENGINEERING (AI&ML)",
  "COMPUTER SCIENCE AND ENGINEERING (DATA SCIENCE)",
  "ELECTRONICS AND COMMUNICATION ENGINEERING",
  "ELECTRICAL AND ELECTRONICS ENGINEERING",
  "MECHANICAL ENGINEERING",
  "CIVIL ENGINEERING",
  "INFORMATION TECHNOLOGY",
] as const;

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getDefaultAcademicYear(): string {
  const now = new Date();
  const year = now.getMonth() >= 5 ? now.getFullYear() : now.getFullYear() - 1;
  const nextTwo = String((year + 1) % 100).padStart(2, "0");
  return `${year}-${nextTwo}`;
}

/**
 * Formats ISO date (YYYY-MM-DD) as DD.MM.YYYY matching official college certificates.
 */
export function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return "";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!match) return isoDate;
  return `${match[3]}.${match[2]}.${match[1]}`;
}

/**
 * Resolves relation label and pronouns from student gender.
 */
export function getPronouns(gender: GenderOption | string): {
  relation: string;
  subject: string;
  possessive: string;
} {
  if (gender === "Female") {
    return { relation: "D/o", subject: "She", possessive: "her" };
  }
  if (gender === "Male") {
    return { relation: "S/o", subject: "He", possessive: "his" };
  }
  return { relation: "D/o S/o", subject: "She/He", possessive: "her/his" };
}

/**
 * Generates sequential reference numbers like UCEW/BON/2026/0001.
 */
export function formatCertificateNo(
  prefix: string,
  serial: number,
  isoDate?: string
): string {
  const cleanPrefix = (prefix || "BON").trim().replace(/\/+$/, "");
  const yearMatch = isoDate ? /^(\d{4})/.exec(isoDate) : null;
  const year = yearMatch ? yearMatch[1] : "YYYY";
  const padded = String(Math.max(1, serial)).padStart(4, "0");
  return `${cleanPrefix}/${year}/${padded}`;
}

/**
 * Normalizes text for WinAnsi encoding used by standard PDF fonts.
 */
export function sanitizePdfText(value: string): string {
  return value
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u00A0/g, " ")
    .replace(/[^\x20-\x7E\xA1-\xFF]/g, " ");
}

export interface TextRun {
  text: string;
  bold?: boolean;
  underline?: boolean;
}

/**
 * Builds the structured runs for the Bonafide Certificate body paragraph so both
 * the React preview and the PDF renderer share identical wording and emphasis.
 */
export function buildCertificateBodyRuns(
  cert: {
    studentName: string;
    gender: string;
    parentTitle: string;
    parentName: string;
    hallTicketNo: string;
    course: string;
    yearOfStudy: string;
    branch: string;
    academicYear: string;
    purpose: string;
    customRemarks?: string | null;
  },
  collegeShortName: string
): TextRun[] {
  const { relation, subject, possessive } = getPronouns(cert.gender);
  const parentPrefix = cert.parentTitle?.trim()
    ? `${cert.parentTitle.trim()} `
    : "";

  const runs: TextRun[] = [
    { text: "This is to certify that  " },
    {
      text: (cert.studentName || "STUDENT NAME").toUpperCase(),
      bold: true,
      underline: true,
    },
    { text: `  ${relation} ${parentPrefix}` },
    {
      text: (cert.parentName || "PARENT NAME").toUpperCase(),
      bold: true,
      underline: true,
    },
    { text: "  is a bonafide student of this college bearing H.T.No. " },
    {
      text: (cert.hallTicketNo || "HALL TICKET NO").toUpperCase(),
      bold: true,
      underline: true,
    },
    { text: `. ${subject} is studying ` },
    {
      text: `${cert.course || "B.Tech"} ${cert.yearOfStudy || "I Year"}`.trim(),
      bold: true,
    },
    { text: " in Branch " },
    {
      text: (cert.branch || "DEPARTMENT / BRANCH").toUpperCase(),
      bold: true,
      underline: true,
    },
    { text: " for the Academic Year " },
    {
      text: cert.academicYear || "2025-26",
      bold: true,
      underline: true,
    },
    {
      text: ` in ${collegeShortName || "this Institution"}. This certificate is issued on ${possessive} request for the purpose of applying `,
    },
    {
      text: (cert.purpose || "SCHOLARSHIP").toUpperCase(),
      bold: true,
      underline: true,
    },
    { text: "." },
  ];

  if (cert.customRemarks && cert.customRemarks.trim().length > 0) {
    runs.push({ text: ` ${cert.customRemarks.trim()}` });
  }

  return runs;
}
