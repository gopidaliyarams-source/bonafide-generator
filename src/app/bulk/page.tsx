"use client";

import { useState } from "react";
import Papa from "papaparse";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FolderArchive,
  Trash2,
  Upload,
} from "lucide-react";
import {
  getDefaultAcademicYear,
  getTodayIsoDate,
} from "@/lib/certificate-utils";
import {
  createBulkCertificates,
  exportCertificatePdf,
  exportCertificatesZip,
} from "@/lib/client-store";
import type { CertificateRecord, GenderOption } from "@/lib/types";

interface ParsedStudentRow {
  rowIndex: number;
  selected: boolean;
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
  issueDate: string;
  customRemarks: string;
  errors: string[];
}

function buildSampleCsv(): string {
  const today = getTodayIsoDate();
  return `studentName,gender,parentTitle,parentName,hallTicketNo,course,yearOfStudy,branch,academicYear,purpose,issueDate
G DALIARAMS,Male,Sri,G VENKATESWARLU,24XW1A6619,B.Tech,I Year,COMPUTER SCIENCE AND ENGINEERING (AI&ML),2025-26,SCHOLARSHIP,${today}
A SNEHA REDDY,Female,Sri,A RAMESH REDDY,24XW1A0512,B.Tech,II Year,COMPUTER SCIENCE AND ENGINEERING,2025-26,EDUCATION LOAN,${today}
K SAI KIRAN,Male,Sri,K NARASIMHA,23XW1A0408,B.Tech,III Year,ELECTRONICS AND COMMUNICATION ENGINEERING,2025-26,PASSPORT APPLICATION,${today}
`;
}

function pickField(
  raw: Record<string, string>,
  aliases: string[],
  fallback = ""
): string {
  const entries = Object.entries(raw);
  for (const alias of aliases) {
    const target = alias.toLowerCase().replace(/[^a-z0-9]/g, "");
    for (const [k, v] of entries) {
      const normalizedKey = k.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (normalizedKey === target && String(v ?? "").trim() !== "") {
        return String(v).trim();
      }
    }
  }
  return fallback;
}

function normalizeGender(raw: string): GenderOption {
  const lower = raw.trim().toLowerCase();
  if (lower.startsWith("f") || lower.includes("d/o")) return "Female";
  if (lower.startsWith("m") || lower.includes("s/o")) return "Male";
  return "Unspecified";
}

export default function BulkCsvPage() {
  const [rows, setRows] = useState<ParsedStudentRow[]>([]);
  const [fileName, setFileName] = useState<string>("");
  const [batchName, setBatchName] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdCerts, setCreatedCerts] = useState<CertificateRecord[]>([]);

  function downloadSampleCsv() {
    const blob = new Blob([buildSampleCsv()], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "bonafide-sample-students.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function handleFileChange(file: File | null) {
    if (!file) return;
    setError(null);
    setCreatedCerts([]);
    setFileName(file.name);
    setBatchName(file.name.replace(/\.csv$/i, ""));

    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const defaultAcYear = getDefaultAcademicYear();
        const defaultDate = getTodayIsoDate();

        const parsed: ParsedStudentRow[] = results.data.map((raw, idx) => {
          const studentName = pickField(raw, [
            "studentName",
            "student_name",
            "name",
            "fullname",
          ]);
          const parentName = pickField(raw, [
            "parentName",
            "parent_name",
            "fatherName",
            "father_name",
            "guardianName",
          ]);
          const hallTicketNo = pickField(raw, [
            "hallTicketNo",
            "hall_ticket_no",
            "htno",
            "rollNo",
            "roll_no",
            "regNo",
          ]);
          const branch = pickField(raw, [
            "branch",
            "department",
            "dept",
            "specialization",
          ]);

          const errors: string[] = [];
          if (!studentName) errors.push("Missing studentName");
          if (!parentName) errors.push("Missing parentName");
          if (!hallTicketNo) errors.push("Missing hallTicketNo");
          if (!branch) errors.push("Missing branch");

          return {
            rowIndex: idx + 1,
            selected: errors.length === 0,
            studentName,
            gender: normalizeGender(pickField(raw, ["gender", "sex"], "Male")),
            parentTitle: pickField(raw, ["parentTitle", "parent_title"], "Sri"),
            parentName,
            hallTicketNo: hallTicketNo.toUpperCase(),
            course: pickField(raw, ["course", "program", "degree"], "B.Tech"),
            yearOfStudy: pickField(
              raw,
              ["yearOfStudy", "year_of_study", "year", "semester"],
              "I Year"
            ),
            branch,
            academicYear: pickField(
              raw,
              ["academicYear", "academic_year"],
              defaultAcYear
            ),
            purpose: pickField(
              raw,
              ["purpose", "reason"],
              "SCHOLARSHIP"
            ).toUpperCase(),
            issueDate: pickField(
              raw,
              ["issueDate", "issue_date", "date"],
              defaultDate
            ),
            customRemarks: pickField(raw, ["customRemarks", "remarks"], ""),
            errors,
          };
        });

        setRows(parsed);
        if (parsed.length === 0) {
          setError("No data rows found in CSV file.");
        }
      },
      error: (err) => {
        setError(`CSV parse error: ${err.message}`);
      },
    });
  }

  function toggleRow(rowIndex: number) {
    setRows((prev) =>
      prev.map((r) =>
        r.rowIndex === rowIndex && r.errors.length === 0
          ? { ...r, selected: !r.selected }
          : r
      )
    );
  }

  function generateBatch() {
    const selectedRows = rows.filter((r) => r.selected && r.errors.length === 0);
    if (selectedRows.length === 0) {
      setError("Select at least one valid student row.");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const certs = createBulkCertificates(selectedRows, batchName);
      setCreatedCerts(certs);
    } catch {
      setError("Failed to generate batch certificates.");
    } finally {
      setSubmitting(false);
    }
  }

  async function downloadAllAsZip(certs: CertificateRecord[]) {
    setDownloadingZip(true);
    try {
      const safeName =
        batchName.replace(/[^a-zA-Z0-9_-]/g, "_") || "bonafide_batch";
      await exportCertificatesZip(certs, `${safeName}.zip`);
    } catch {
      setError("Failed to create ZIP archive.");
    } finally {
      setDownloadingZip(false);
    }
  }

  const validSelectedCount = rows.filter(
    (r) => r.selected && r.errors.length === 0
  ).length;
  const invalidCount = rows.filter((r) => r.errors.length > 0).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Bulk CSV Bonafide Generator
          </h1>
          <p className="text-sm text-slate-600">
            Upload a student CSV roster to generate sequential bonafide
            certificates and export all PDFs in one ZIP.
          </p>
        </div>

        <button
          type="button"
          onClick={downloadSampleCsv}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50"
        >
          <Download className="h-4 w-4 text-indigo-700" />
          Download Sample CSV Template
        </button>
      </div>

      {error && (
        <div className="mb-5 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Upload Dropzone */}
      <div className="mb-6 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/60 px-6 py-10 text-center transition-colors hover:border-indigo-500 hover:bg-indigo-50/40">
          <Upload className="mb-3 h-8 w-8 text-indigo-700" />
          <span className="text-sm font-semibold text-slate-800">
            {fileName
              ? `Loaded: ${fileName} (Click to replace)`
              : "Click to choose a .CSV file of students"}
          </span>
          <span className="mt-1 text-xs text-slate-500">
            Required columns: studentName, parentName, hallTicketNo, branch •
            Optional: gender, parentTitle, course, yearOfStudy, academicYear,
            purpose, issueDate
          </span>
          <input
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
          />
        </label>
      </div>

      {/* Generated Result Banner */}
      {createdCerts.length > 0 && (
        <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-700" />
              <div>
                <h2 className="text-sm font-bold text-emerald-900">
                  Successfully Generated {createdCerts.length} Certificates!
                </h2>
                <p className="text-xs text-emerald-800">
                  All records have been assigned unique Reference Numbers and
                  saved to the Issued Register.
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={downloadingZip}
              onClick={() => downloadAllAsZip(createdCerts)}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60"
            >
              <FolderArchive className="h-4 w-4" />
              {downloadingZip
                ? "Packaging ZIP..."
                : `Export All ${createdCerts.length} PDFs (.zip)`}
            </button>
          </div>

          <div className="mt-4 max-h-64 overflow-auto rounded-lg border border-emerald-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead className="bg-emerald-100/60 text-emerald-950">
                <tr>
                  <th className="px-3 py-2 font-semibold">Ref No.</th>
                  <th className="px-3 py-2 font-semibold">Hall Ticket</th>
                  <th className="px-3 py-2 font-semibold">Student Name</th>
                  <th className="px-3 py-2 font-semibold">Purpose</th>
                  <th className="px-3 py-2 text-right font-semibold">PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {createdCerts.map((cert) => (
                  <tr key={cert.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-mono font-medium">
                      {cert.certificateNo}
                    </td>
                    <td className="px-3 py-2 font-mono">{cert.hallTicketNo}</td>
                    <td className="px-3 py-2 font-medium">
                      {cert.studentName}
                    </td>
                    <td className="px-3 py-2">{cert.purpose}</td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => exportCertificatePdf(cert)}
                        className="inline-flex items-center gap-1 rounded bg-indigo-50 px-2 py-1 font-semibold text-indigo-800 hover:bg-indigo-100"
                      >
                        <Download className="h-3 w-3" />
                        PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Preview Table Before Generation */}
      {rows.length > 0 && createdCerts.length === 0 && (
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                <FileSpreadsheet className="h-4 w-4 text-indigo-700" />
                <span>{rows.length} Rows Parsed</span>
              </div>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                {validSelectedCount} Selected
              </span>
              {invalidCount > 0 && (
                <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-800">
                  {invalidCount} Invalid
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={batchName}
                onChange={(e) => setBatchName(e.target.value)}
                placeholder="Batch label"
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-indigo-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setRows([]);
                  setFileName("");
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
              <button
                type="button"
                disabled={submitting || validSelectedCount === 0}
                onClick={generateBatch}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-900 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-800 disabled:opacity-60"
              >
                {submitting
                  ? "Generating..."
                  : `Generate ${validSelectedCount} Certificates`}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-2.5">Use</th>
                  <th className="px-4 py-2.5">Row</th>
                  <th className="px-4 py-2.5">H.T. No.</th>
                  <th className="px-4 py-2.5">Student Name</th>
                  <th className="px-4 py-2.5">Parent</th>
                  <th className="px-4 py-2.5">Course / Year</th>
                  <th className="px-4 py-2.5">Branch</th>
                  <th className="px-4 py-2.5">Purpose</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <tr
                    key={row.rowIndex}
                    className={
                      row.errors.length > 0 ? "bg-red-50/50" : "hover:bg-slate-50"
                    }
                  >
                    <td className="px-4 py-2.5">
                      <input
                        type="checkbox"
                        checked={row.selected}
                        disabled={row.errors.length > 0}
                        onChange={() => toggleRow(row.rowIndex)}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-700"
                      />
                    </td>
                    <td className="px-4 py-2.5 text-slate-400">
                      #{row.rowIndex}
                    </td>
                    <td className="px-4 py-2.5 font-mono font-semibold">
                      {row.hallTicketNo || "—"}
                    </td>
                    <td className="px-4 py-2.5 font-medium">
                      {row.studentName || "—"}
                    </td>
                    <td className="px-4 py-2.5">
                      {row.parentTitle} {row.parentName || "—"}
                    </td>
                    <td className="px-4 py-2.5">
                      {row.course} {row.yearOfStudy}
                    </td>
                    <td className="max-w-[220px] truncate px-4 py-2.5">
                      {row.branch || "—"}
                    </td>
                    <td className="px-4 py-2.5">{row.purpose}</td>
                    <td className="px-4 py-2.5">
                      {row.errors.length === 0 ? (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                          Ready
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-red-700">
                          {row.errors.join(", ")}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
