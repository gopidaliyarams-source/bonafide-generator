"use client";

import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import JSZip from "jszip";
import {
  DEFAULT_COLLEGE_SETTINGS,
  formatCertificateNo,
  getTodayIsoDate,
} from "./certificate-utils";
import { generateCertificatePdfBytes } from "./pdf-generator";
import type {
  CertificateInput,
  CertificateRecord,
  CollegeSettingsData,
} from "./types";

const SETTINGS_KEY = "bonafidedesk_settings_v1";
const CERTS_KEY = "bonafidedesk_certificates_v1";

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof localStorage !== "undefined";
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function triggerBrowserDownload(bytes: Uint8Array, filename: string, mime: string) {
  const copy = new Uint8Array(bytes.length);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function saveOrShareFile(
  bytes: Uint8Array,
  filename: string,
  mimeType: string,
  title: string
): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    const base64Data = uint8ArrayToBase64(bytes);
    const result = await Filesystem.writeFile({
      path: filename,
      data: base64Data,
      directory: Directory.Cache,
    });
    await Share.share({
      title,
      url: result.uri,
      dialogTitle: title,
    });
    return;
  }

  triggerBrowserDownload(bytes, filename, mimeType);
}

export function loadSettings(): CollegeSettingsData {
  if (!isBrowser()) return { ...DEFAULT_COLLEGE_SETTINGS };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_COLLEGE_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<CollegeSettingsData>;
    return {
      ...DEFAULT_COLLEGE_SETTINGS,
      ...parsed,
      id: 1,
      showStampPlaceholder: false,
    };
  } catch {
    return { ...DEFAULT_COLLEGE_SETTINGS };
  }
}

export function saveSettings(next: CollegeSettingsData): CollegeSettingsData {
  const nextSerialRaw = Number(next.nextSerial);
  const normalized: CollegeSettingsData = {
    ...DEFAULT_COLLEGE_SETTINGS,
    ...next,
    id: 1,
    refPrefix: (next.refPrefix || "BON").trim() || "BON",
    nextSerial:
      Number.isFinite(nextSerialRaw) && nextSerialRaw >= 1
        ? Math.floor(nextSerialRaw)
        : 1,
    showStampPlaceholder: false,
  };
  if (isBrowser()) {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(normalized));
  }
  return normalized;
}

function readAllCertificates(): CertificateRecord[] {
  if (!isBrowser()) return [];
  try {
    const raw = localStorage.getItem(CERTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAllCertificates(certs: CertificateRecord[]): void {
  if (!isBrowser()) return;
  localStorage.setItem(CERTS_KEY, JSON.stringify(certs));
}

export function listCertificates(
  query = "",
  purposeFilter = "ALL"
): {
  certificates: CertificateRecord[];
  stats: { totalCount: number; todayCount: number; bulkCount: number };
} {
  const all = readAllCertificates().sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const todayIso = getTodayIsoDate();
  const stats = {
    totalCount: all.length,
    todayCount: all.filter((c) => c.issueDate === todayIso).length,
    bulkCount: all.filter((c) => Boolean(c.batchName)).length,
  };

  const q = query.trim().toLowerCase();
  const filtered = all.filter((c) => {
    if (purposeFilter && purposeFilter !== "ALL" && c.purpose !== purposeFilter) {
      return false;
    }
    if (!q) return true;
    return (
      c.studentName.toLowerCase().includes(q) ||
      c.hallTicketNo.toLowerCase().includes(q) ||
      c.certificateNo.toLowerCase().includes(q) ||
      c.branch.toLowerCase().includes(q) ||
      c.parentName.toLowerCase().includes(q)
    );
  });

  return { certificates: filtered, stats };
}

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `cert_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function createCertificate(input: CertificateInput): CertificateRecord {
  const settings = loadSettings();
  const all = readAllCertificates();
  const existingNos = new Set(all.map((c) => c.certificateNo));

  const issueDate = input.issueDate.trim() || getTodayIsoDate();
  let serial = settings.nextSerial;
  let certificateNo = formatCertificateNo(settings.refPrefix, serial, issueDate);

  while (existingNos.has(certificateNo)) {
    serial += 1;
    certificateNo = formatCertificateNo(settings.refPrefix, serial, issueDate);
  }

  const record: CertificateRecord = {
    id: generateId(),
    certificateNo,
    studentName: input.studentName.trim(),
    gender: input.gender,
    parentTitle: input.parentTitle.trim(),
    parentName: input.parentName.trim(),
    hallTicketNo: input.hallTicketNo.trim().toUpperCase(),
    course: input.course.trim() || "B.Tech",
    yearOfStudy: input.yearOfStudy.trim() || "I Year",
    branch: input.branch.trim(),
    academicYear: input.academicYear.trim(),
    purpose: input.purpose.trim() || "SCHOLARSHIP",
    customRemarks: input.customRemarks?.trim() || null,
    issueDate,
    batchName: input.batchName?.trim() || null,
    createdAt: new Date().toISOString(),
  };

  writeAllCertificates([record, ...all]);
  saveSettings({ ...settings, nextSerial: serial + 1 });
  return record;
}

export function createBulkCertificates(
  rows: CertificateInput[],
  batchName?: string
): CertificateRecord[] {
  const settings = loadSettings();
  const all = readAllCertificates();
  const existingNos = new Set(all.map((c) => c.certificateNo));
  const resolvedBatch =
    batchName?.trim() || `Batch ${getTodayIsoDate()}`;

  let serial = settings.nextSerial;
  const created: CertificateRecord[] = [];

  for (const row of rows) {
    const issueDate = row.issueDate.trim() || getTodayIsoDate();
    let certificateNo = formatCertificateNo(settings.refPrefix, serial, issueDate);
    while (existingNos.has(certificateNo)) {
      serial += 1;
      certificateNo = formatCertificateNo(settings.refPrefix, serial, issueDate);
    }
    existingNos.add(certificateNo);

    created.push({
      id: generateId(),
      certificateNo,
      studentName: row.studentName.trim(),
      gender: row.gender,
      parentTitle: row.parentTitle.trim(),
      parentName: row.parentName.trim(),
      hallTicketNo: row.hallTicketNo.trim().toUpperCase(),
      course: row.course.trim() || "B.Tech",
      yearOfStudy: row.yearOfStudy.trim() || "I Year",
      branch: row.branch.trim(),
      academicYear: row.academicYear.trim(),
      purpose: row.purpose.trim() || "SCHOLARSHIP",
      customRemarks: row.customRemarks?.trim() || null,
      issueDate,
      batchName: resolvedBatch,
      createdAt: new Date().toISOString(),
    });
    serial += 1;
  }

  writeAllCertificates([...created.slice().reverse(), ...all]);
  saveSettings({ ...settings, nextSerial: serial });
  return created;
}

export function deleteCertificate(id: string): void {
  const all = readAllCertificates().filter((c) => c.id !== id);
  writeAllCertificates(all);
}

export async function exportCertificatePdf(
  cert: CertificateRecord,
  settings?: CollegeSettingsData
): Promise<void> {
  const resolvedSettings = settings ?? loadSettings();
  const pdfBytes = await generateCertificatePdfBytes(cert, resolvedSettings);
  const safeRoll = cert.hallTicketNo.replace(/[^a-zA-Z0-9_-]/g, "_");
  await saveOrShareFile(
    pdfBytes,
    `BONAFIDE_${safeRoll}.pdf`,
    "application/pdf",
    `Bonafide Certificate - ${cert.studentName}`
  );
}

export async function exportCertificatesZip(
  certs: CertificateRecord[],
  filename = "bonafide_certificates_batch.zip",
  settings?: CollegeSettingsData
): Promise<void> {
  const resolvedSettings = settings ?? loadSettings();
  const zip = new JSZip();

  for (const cert of certs) {
    const pdfBytes = await generateCertificatePdfBytes(cert, resolvedSettings);
    const safeRoll = cert.hallTicketNo.replace(/[^a-zA-Z0-9_-]/g, "_");
    const safeName = cert.studentName
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, "_")
      .slice(0, 28);
    zip.file(`BONAFIDE_${safeRoll}_${safeName}.pdf`, pdfBytes);
  }

  const zipBytes = await zip.generateAsync({ type: "uint8array" });
  const safeZipName = filename.endsWith(".zip") ? filename : `${filename}.zip`;
  await saveOrShareFile(
    zipBytes,
    safeZipName,
    "application/zip",
    `Bonafide Certificates (${certs.length})`
  );
}
