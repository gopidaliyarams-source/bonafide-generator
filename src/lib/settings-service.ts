import { DEFAULT_COLLEGE_SETTINGS } from "./certificate-utils";
import { prisma } from "./prisma";
import type { CollegeSettingsData } from "./types";

export async function getOrCreateSettings(): Promise<CollegeSettingsData> {
  const existing = await prisma.collegeSettings.findUnique({
    where: { id: 1 },
  });
  if (existing) {
    return existing;
  }

  return prisma.collegeSettings.create({
    data: {
      id: 1,
      universityName: DEFAULT_COLLEGE_SETTINGS.universityName,
      collegeName: DEFAULT_COLLEGE_SETTINGS.collegeName,
      collegeShortName: DEFAULT_COLLEGE_SETTINGS.collegeShortName,
      address: DEFAULT_COLLEGE_SETTINGS.address,
      website: DEFAULT_COLLEGE_SETTINGS.website,
      email: DEFAULT_COLLEGE_SETTINGS.email,
      mobile: DEFAULT_COLLEGE_SETTINGS.mobile,
      principalName: DEFAULT_COLLEGE_SETTINGS.principalName,
      principalDesignation: DEFAULT_COLLEGE_SETTINGS.principalDesignation,
      principalTitle: DEFAULT_COLLEGE_SETTINGS.principalTitle,
      stampLine1: DEFAULT_COLLEGE_SETTINGS.stampLine1,
      stampLine2: DEFAULT_COLLEGE_SETTINGS.stampLine2,
      refPrefix: DEFAULT_COLLEGE_SETTINGS.refPrefix,
      nextSerial: DEFAULT_COLLEGE_SETTINGS.nextSerial,
      showRefNo: DEFAULT_COLLEGE_SETTINGS.showRefNo,
      showStampPlaceholder: DEFAULT_COLLEGE_SETTINGS.showStampPlaceholder,
    },
  });
}
