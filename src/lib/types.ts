export type GenderOption = "Male" | "Female" | "Unspecified";

export interface CollegeSettingsData {
  id: number;
  universityName: string;
  collegeName: string;
  collegeShortName: string;
  address: string;
  website: string;
  email: string;
  mobile: string;
  principalName: string;
  principalDesignation: string;
  principalTitle: string;
  stampLine1: string;
  stampLine2: string;
  refPrefix: string;
  nextSerial: number;
  showRefNo: boolean;
  showStampPlaceholder: boolean;
  logoDataUrl: string | null;
  sealDataUrl: string | null;
  signatureDataUrl: string | null;
}

export interface CertificateInput {
  studentName: string;
  gender: GenderOption;
  parentTitle: string;
  parentName: string;
  hallTicketNo: string;
  course: string;
  yearOfStudy: string;
  branch: string;
  academicYear: string;
  purpose: string;
  customRemarks?: string | null;
  issueDate: string; // YYYY-MM-DD
  batchName?: string | null;
}

export interface CertificateRecord extends CertificateInput {
  id: string;
  certificateNo: string;
  createdAt: string;
}
