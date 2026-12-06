"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Download,
  Eye,
  FileCheck2,
  FolderArchive,
  Printer,
  Search,
  Trash2,
  X,
} from "lucide-react";
import CertificatePreview from "@/components/CertificatePreview";
import {
  DEFAULT_COLLEGE_SETTINGS,
  PURPOSE_OPTIONS,
  formatDisplayDate,
} from "@/lib/certificate-utils";
import {
  deleteCertificate,
  exportCertificatePdf,
  exportCertificatesZip,
  listCertificates,
  loadSettings,
} from "@/lib/client-store";
import type { CertificateRecord, CollegeSettingsData } from "@/lib/types";

interface RegisterStats {
  totalCount: number;
  todayCount: number;
  bulkCount: number;
}

export default function HistoryPage() {
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [settings, setSettings] = useState<CollegeSettingsData>(
    DEFAULT_COLLEGE_SETTINGS
  );
  const [stats, setStats] = useState<RegisterStats>({
    totalCount: 0,
    todayCount: 0,
    bulkCount: 0,
  });
  const [query, setQuery] = useState("");
  const [purposeFilter, setPurposeFilter] = useState("ALL");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [zipLoading, setZipLoading] = useState(false);
  const [previewCert, setPreviewCert] = useState<CertificateRecord | null>(
    null
  );

  const refreshList = useCallback((q: string, purpose: string) => {
    const result = listCertificates(q, purpose);
    setCertificates(result.certificates);
    setStats(result.stats);
    setLoading(false);
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => {
      setSettings(loadSettings());
      refreshList(query, purposeFilter);
    });
  }, [query, purposeFilter, refreshList]);

  function toggleSelectAll() {
    if (selectedIds.length === certificates.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(certificates.map((c) => c.id));
    }
  }

  function toggleOne(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleDelete(cert: CertificateRecord) {
    if (
      !window.confirm(
        `Delete certificate ${cert.certificateNo} (${cert.studentName})?`
      )
    ) {
      return;
    }

    deleteCertificate(cert.id);
    setSelectedIds((prev) => prev.filter((id) => id !== cert.id));
    refreshList(query, purposeFilter);
  }

  async function downloadSelectedZip() {
    if (selectedIds.length === 0) return;
    setZipLoading(true);
    try {
      const selectedCerts = certificates.filter((c) =>
        selectedIds.includes(c.id)
      );
      await exportCertificatesZip(
        selectedCerts,
        `bonafide_selected_${selectedCerts.length}.zip`,
        settings
      );
    } finally {
      setZipLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className={previewCert ? "no-print" : ""}>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Issued Bonafide Register
            </h1>
            <p className="text-sm text-slate-600">
              Search, preview, re-export PDFs, or export batches of issued
              certificates.
            </p>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-900 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-800"
          >
            <FileCheck2 className="h-4 w-4" />
            New Certificate
          </Link>
        </div>

        {/* Summary Cards */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Total Certificates Issued
            </div>
            <div className="mt-1 text-2xl font-bold text-slate-900">
              {stats.totalCount}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Issued Today
            </div>
            <div className="mt-1 text-2xl font-bold text-indigo-900">
              {stats.todayCount}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              From Bulk CSV Batches
            </div>
            <div className="mt-1 text-2xl font-bold text-emerald-700">
              {stats.bulkCount}
            </div>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <div className="relative min-w-[240px] flex-1">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by Student Name, H.T. No., Ref No., or Branch..."
                className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
              />
            </div>

            <select
              value={purposeFilter}
              onChange={(e) => setPurposeFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            >
              <option value="ALL">All Purposes</option>
              {PURPOSE_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          {selectedIds.length > 0 && (
            <button
              type="button"
              disabled={zipLoading}
              onClick={downloadSelectedZip}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60"
            >
              <FolderArchive className="h-4 w-4" />
              {zipLoading
                ? "Packaging..."
                : `Export ${selectedIds.length} Selected (.zip)`}
            </button>
          )}
        </div>

        {/* Register Table */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                <tr>
                  <th className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={
                        certificates.length > 0 &&
                        selectedIds.length === certificates.length
                      }
                      onChange={toggleSelectAll}
                      className="h-4 w-4 rounded border-slate-300"
                    />
                  </th>
                  <th className="px-4 py-3 font-semibold">Ref. No.</th>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">H.T. No.</th>
                  <th className="px-4 py-3 font-semibold">Student Name</th>
                  <th className="px-4 py-3 font-semibold">Course & Branch</th>
                  <th className="px-4 py-3 font-semibold">Purpose</th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-10 text-center text-sm text-slate-500"
                    >
                      Loading register...
                    </td>
                  </tr>
                ) : certificates.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-10 text-center text-sm text-slate-500"
                    >
                      No certificates found.{" "}
                      <Link
                        href="/"
                        className="font-semibold text-indigo-800 underline"
                      >
                        Create your first certificate
                      </Link>
                      .
                    </td>
                  </tr>
                ) : (
                  certificates.map((cert) => (
                    <tr key={cert.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(cert.id)}
                          onChange={() => toggleOne(cert.id)}
                          className="h-4 w-4 rounded border-slate-300"
                        />
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-indigo-900">
                        {cert.certificateNo}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {formatDisplayDate(cert.issueDate)}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-medium">
                        {cert.hallTicketNo}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {cert.studentName}
                        {cert.batchName && (
                          <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                            {cert.batchName}
                          </span>
                        )}
                      </td>
                      <td className="max-w-[230px] truncate px-4 py-3 text-xs text-slate-600">
                        {cert.course} {cert.yearOfStudy} • {cert.branch}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-slate-700">
                        {cert.purpose}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewCert(cert)}
                            title="Preview Certificate"
                            className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => exportCertificatePdf(cert, settings)}
                            title="Export PDF"
                            className="rounded-md border border-indigo-200 bg-indigo-50 p-1.5 text-indigo-800 hover:bg-indigo-100"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(cert)}
                            title="Delete"
                            className="rounded-md border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Preview Modal */}
      {previewCert && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-4 sm:p-8 print:static print:bg-white print:p-0">
          <div className="w-full max-w-4xl">
            <div className="no-print mb-3 flex items-center justify-between rounded-xl bg-white px-4 py-3 shadow-lg">
              <div className="text-sm font-bold text-slate-900">
                {previewCert.certificateNo} — {previewCert.studentName}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => exportCertificatePdf(previewCert, settings)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export PDF
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewCert(null)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <CertificatePreview certificate={previewCert} settings={settings} />
          </div>
        </div>
      )}
    </div>
  );
}
