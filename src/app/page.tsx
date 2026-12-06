"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Download,
  FilePlus2,
  Printer,
  Save,
  Sparkles,
} from "lucide-react";
import CertificatePreview from "@/components/CertificatePreview";
import {
  BRANCH_PRESETS,
  COURSE_OPTIONS,
  DEFAULT_COLLEGE_SETTINGS,
  PURPOSE_OPTIONS,
  YEAR_OPTIONS,
  formatCertificateNo,
  getDefaultAcademicYear,
  getTodayIsoDate,
} from "@/lib/certificate-utils";
import {
  createCertificate,
  exportCertificatePdf,
  loadSettings,
} from "@/lib/client-store";
import type {
  CertificateInput,
  CertificateRecord,
  CollegeSettingsData,
  GenderOption,
} from "@/lib/types";

function createEmptyDraft(): CertificateInput {
  return {
    studentName: "",
    gender: "Male",
    parentTitle: "Sri",
    parentName: "",
    hallTicketNo: "",
    course: "B.Tech",
    yearOfStudy: "I Year",
    branch: "COMPUTER SCIENCE AND ENGINEERING (AI&ML)",
    academicYear: "2025-26",
    purpose: "SCHOLARSHIP",
    customRemarks: "",
    issueDate: "",
  };
}

export default function SingleCertificatePage() {
  const [settings, setSettings] = useState<CollegeSettingsData>(
    DEFAULT_COLLEGE_SETTINGS
  );
  const [draft, setDraft] = useState<CertificateInput>(createEmptyDraft);
  const [savedRecord, setSavedRecord] = useState<CertificateRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.resolve().then(() => {
      setSettings(loadSettings());
      setDraft((prev) => ({
        ...prev,
        issueDate: prev.issueDate || getTodayIsoDate(),
        academicYear: getDefaultAcademicYear(),
      }));
    });
  }, []);

  const previewCertNo =
    savedRecord?.certificateNo ??
    formatCertificateNo(
      settings.refPrefix,
      settings.nextSerial,
      draft.issueDate
    );

  function updateField<K extends keyof CertificateInput>(
    key: K,
    value: CertificateInput[K]
  ) {
    setSavedRecord(null);
    setError(null);
    setDraft((prev) => ({ ...prev, [key]: value }));
  }

  function fillSampleStudent() {
    setSavedRecord(null);
    setError(null);
    setDraft({
      studentName: "G DALIARAMS",
      gender: "Male",
      parentTitle: "Sri",
      parentName: "G VENKATESWARLU",
      hallTicketNo: "24XW1A6619",
      course: "B.Tech",
      yearOfStudy: "I Year",
      branch: "COMPUTER SCIENCE AND ENGINEERING (AI&ML)",
      academicYear: "2024-25",
      purpose: "SCHOLARSHIP",
      customRemarks: "",
      issueDate: getTodayIsoDate(),
    });
  }

  function resetForm() {
    setSavedRecord(null);
    setError(null);
    setDraft({
      ...createEmptyDraft(),
      issueDate: getTodayIsoDate(),
      academicYear: getDefaultAcademicYear(),
    });
  }

  async function saveCertificate(downloadPdfAfter: boolean) {
    setError(null);
    if (
      !draft.studentName.trim() ||
      !draft.parentName.trim() ||
      !draft.hallTicketNo.trim() ||
      !draft.branch.trim()
    ) {
      setError(
        "Please fill Student Name, Parent/Guardian Name, Hall Ticket No., and Branch."
      );
      return;
    }

    setSaving(true);
    try {
      const record = createCertificate(draft);
      const updatedSettings = loadSettings();
      setSavedRecord(record);
      setSettings(updatedSettings);

      if (downloadPdfAfter) {
        await exportCertificatePdf(record, updatedSettings);
      }
    } catch (err) {
      console.error(err);
      setError("Could not generate PDF. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Generate Bonafide Certificate
          </h1>
          <p className="text-sm text-slate-600">
            Enter student details on the left to preview and export an official
            A4 PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={fillSampleStudent}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50"
          >
            <Sparkles className="h-3.5 w-3.5 text-indigo-700" />
            Fill Sample Student
          </button>
          <button
            type="button"
            onClick={resetForm}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50"
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            New Entry
          </button>
          <Link
            href="/settings"
            className="inline-flex items-center rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-800 hover:bg-indigo-100"
          >
            Customize Letterhead
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Form Panel */}
        <section className="no-print lg:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-sm font-semibold text-slate-800">
                Student & Academic Details
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600">
                Next Ref: {previewCertNo}
              </span>
            </div>

            {error && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            {savedRecord && (
              <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                <div className="flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Certificate Saved ({savedRecord.certificateNo})
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => exportCertificatePdf(savedRecord, settings)}
                    className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2.5 py-1 font-semibold text-white hover:bg-emerald-800"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download / Share PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-white px-2.5 py-1 font-semibold text-emerald-800 hover:bg-emerald-100"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print
                  </button>
                </div>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveCertificate(true);
              }}
              className="space-y-4"
            >
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Student Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. G DALIARAMS"
                  value={draft.studentName}
                  onChange={(e) => updateField("studentName", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Gender
                  </label>
                  <select
                    value={draft.gender}
                    onChange={(e) =>
                      updateField("gender", e.target.value as GenderOption)
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                  >
                    <option value="Male">Male (S/o, He)</option>
                    <option value="Female">Female (D/o, She)</option>
                    <option value="Unspecified">S/o / D/o</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Title
                  </label>
                  <select
                    value={draft.parentTitle}
                    onChange={(e) => updateField("parentTitle", e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                  >
                    <option value="Sri">Sri</option>
                    <option value="Smt.">Smt.</option>
                    <option value="Late">Late</option>
                    <option value="">(None)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Issue Date
                  </label>
                  <input
                    type="date"
                    value={draft.issueDate}
                    onChange={(e) => updateField("issueDate", e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Father&apos;s / Mother&apos;s / Guardian&apos;s Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. G VENKATESWARLU"
                  value={draft.parentName}
                  onChange={(e) => updateField("parentName", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Hall Ticket / Roll No. *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 24XW1A6619"
                    value={draft.hallTicketNo}
                    onChange={(e) =>
                      updateField("hallTicketNo", e.target.value)
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Academic Year *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2025-26"
                    value={draft.academicYear}
                    onChange={(e) =>
                      updateField("academicYear", e.target.value)
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Course / Program
                  </label>
                  <input
                    list="course-presets"
                    value={draft.course}
                    onChange={(e) => updateField("course", e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                  />
                  <datalist id="course-presets">
                    {COURSE_OPTIONS.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Year / Semester
                  </label>
                  <input
                    list="year-presets"
                    value={draft.yearOfStudy}
                    onChange={(e) => updateField("yearOfStudy", e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                  />
                  <datalist id="year-presets">
                    {YEAR_OPTIONS.map((y) => (
                      <option key={y} value={y} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Branch / Department *
                </label>
                <input
                  list="branch-presets"
                  required
                  placeholder="e.g. COMPUTER SCIENCE AND ENGINEERING (AI&ML)"
                  value={draft.branch}
                  onChange={(e) => updateField("branch", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                />
                <datalist id="branch-presets">
                  {BRANCH_PRESETS.map((b) => (
                    <option key={b} value={b} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Purpose of Certificate *
                </label>
                <input
                  list="purpose-presets"
                  required
                  placeholder="e.g. SCHOLARSHIP"
                  value={draft.purpose}
                  onChange={(e) => updateField("purpose", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                />
                <datalist id="purpose-presets">
                  {PURPOSE_OPTIONS.map((p) => (
                    <option key={p} value={p} />
                  ))}
                </datalist>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {PURPOSE_OPTIONS.slice(0, 5).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => updateField("purpose", p)}
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium transition-colors ${
                        draft.purpose.toUpperCase() === p
                          ? "bg-indigo-900 text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Additional Remarks (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Optional extra sentence appended to body"
                  value={draft.customRemarks ?? ""}
                  onChange={(e) => updateField("customRemarks", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-2.5 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-indigo-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-800 disabled:opacity-60"
                >
                  <Download className="h-4 w-4" />
                  {saving ? "Generating..." : "Save & Export PDF"}
                </button>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveCertificate(false)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  Save Only
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Printer className="h-4 w-4" />
                  Print
                </button>
              </div>
            </form>
          </div>
        </section>

        {/* Right Live Preview Panel */}
        <section className="lg:col-span-7">
          <div className="no-print mb-2 flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Live A4 Official Certificate Preview</span>
            <span>Format: A4 Portrait</span>
          </div>
          <CertificatePreview
            certificate={{ ...draft, certificateNo: previewCertNo }}
            settings={settings}
          />
        </section>
      </div>
    </div>
  );
}
