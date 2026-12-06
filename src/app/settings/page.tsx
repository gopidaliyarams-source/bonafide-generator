"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ImagePlus,
  RotateCcw,
  Save,
  Trash2,
} from "lucide-react";
import CertificatePreview from "@/components/CertificatePreview";
import { DEFAULT_COLLEGE_SETTINGS } from "@/lib/certificate-utils";
import { loadSettings, saveSettings } from "@/lib/client-store";
import type { CertificateInput, CollegeSettingsData } from "@/lib/types";

const SAMPLE_PREVIEW_CERT: CertificateInput & { certificateNo: string } = {
  certificateNo: "UCEW/BON/2024/0001",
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
  issueDate: "2024-12-19",
};

/**
 * Normalizes any uploaded image (PNG, JPG, WebP, SVG) to a crisp, bounded PNG
 * data URL so pdf-lib embeds it reliably without format errors.
 */
async function normalizeImageToPng(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not load image file."));
      el.src = objectUrl;
    });

    const maxDim = 500;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable.");
    ctx.drawImage(img, 0, 0, width, height);

    return canvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<CollegeSettingsData>(
    DEFAULT_COLLEGE_SETTINGS
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.resolve().then(() => {
      setSettings(loadSettings());
      setLoading(false);
    });
  }, []);

  function update<K extends keyof CollegeSettingsData>(
    key: K,
    value: CollegeSettingsData[K]
  ) {
    setSavedNotice(false);
    setError(null);
    setSettings((prev) => ({ ...prev, [key]: value }));
  }

  async function handleImageUpload(
    key: "logoDataUrl" | "sealDataUrl" | "signatureDataUrl",
    file: File | null
  ) {
    if (!file) return;
    setError(null);
    try {
      const pngDataUrl = await normalizeImageToPng(file);
      update(key, pngDataUrl);
    } catch {
      setError("Failed to read uploaded image. Please choose a PNG or JPG.");
    }
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedNotice(false);
    try {
      const updated = saveSettings(settings);
      setSettings(updated);
      setSavedNotice(true);
    } catch {
      setError("Failed to save settings.");
    } finally {
      setSaving(false);
    }
  }

  function resetToDefaults() {
    setSavedNotice(false);
    setSettings((prev) => ({
      ...DEFAULT_COLLEGE_SETTINGS,
      nextSerial: prev.nextSerial,
    }));
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 text-center text-sm text-slate-500">
        Loading college letterhead settings...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            College Letterhead, Seal & Signature
          </h1>
          <p className="text-sm text-slate-600">
            Configure your institution header, principal details, reference
            numbering, and official stamp/signature images.
          </p>
        </div>

        <button
          type="button"
          onClick={resetToDefaults}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Text to Default Template
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Settings Form */}
        <form
          onSubmit={handleSave}
          className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5"
        >
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          {savedNotice && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Settings saved! All future certificates & PDFs will use this
              letterhead.
            </div>
          )}

          <div className="space-y-3">
            <h2 className="border-b border-slate-100 pb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              Institution Header
            </h2>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                University / Trust Name
              </label>
              <input
                type="text"
                value={settings.universityName}
                onChange={(e) => update("universityName", e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                College Name
              </label>
              <input
                type="text"
                value={settings.collegeName}
                onChange={(e) => update("collegeName", e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                College Name Used Inside Certificate Body
              </label>
              <input
                type="text"
                value={settings.collegeShortName}
                onChange={(e) => update("collegeShortName", e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Address Line
              </label>
              <input
                type="text"
                value={settings.address}
                onChange={(e) => update("address", e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Website
                </label>
                <input
                  type="text"
                  value={settings.website}
                  onChange={(e) => update("website", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Email
                </label>
                <input
                  type="text"
                  value={settings.email}
                  onChange={(e) => update("email", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Mobile No.
                </label>
                <input
                  type="text"
                  value={settings.mobile}
                  onChange={(e) => update("mobile", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="border-b border-slate-100 pb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              Signatory & Reference Numbering
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Principal / Head Name
                </label>
                <input
                  type="text"
                  value={settings.principalName}
                  onChange={(e) => update("principalName", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Title (Bottom Label)
                </label>
                <input
                  type="text"
                  value={settings.principalTitle}
                  onChange={(e) => update("principalTitle", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Designation / Department Line
              </label>
              <input
                type="text"
                value={settings.principalDesignation}
                onChange={(e) => update("principalDesignation", e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Ref. No. Prefix
                </label>
                <input
                  type="text"
                  value={settings.refPrefix}
                  onChange={(e) => update("refPrefix", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-indigo-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Next Serial Number
                </label>
                <input
                  type="number"
                  min={1}
                  value={settings.nextSerial}
                  onChange={(e) =>
                    update("nextSerial", Math.max(1, Number(e.target.value)))
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={settings.showRefNo}
                  onChange={(e) => update("showRefNo", e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-700"
                />
                Show Ref. No. on certificate
              </label>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="border-b border-slate-100 pb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              Official Logo, Seal & Signature Images
            </h2>

            {(
              [
                {
                  key: "logoDataUrl",
                  label: "College Crest / Logo",
                },
                {
                  key: "sealDataUrl",
                  label: "Official College Seal / Stamp (PNG w/ transparent bg)",
                },
                {
                  key: "signatureDataUrl",
                  label: "Principal Signature (PNG w/ transparent bg)",
                },
              ] as const
            ).map((item) => {
              const current = settings[item.key];
              return (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5"
                >
                  <div className="flex items-center gap-3">
                    {current ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={current}
                        alt={item.label}
                        className="h-10 w-10 rounded border border-slate-200 bg-white object-contain p-0.5"
                      />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded border border-dashed border-slate-300 bg-white text-slate-400">
                        <ImagePlus className="h-4 w-4" />
                      </div>
                    )}
                    <div className="text-xs font-medium text-slate-700">
                      {item.label}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <label className="cursor-pointer rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                      Upload
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleImageUpload(
                            item.key,
                            e.target.files?.[0] ?? null
                          )
                        }
                      />
                    </label>
                    {current && (
                      <button
                        type="button"
                        onClick={() => update(item.key, null)}
                        title="Remove image"
                        className="rounded-md border border-red-200 bg-white p-1.5 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-800 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving Settings..." : "Save Letterhead Settings"}
          </button>
        </form>

        {/* Live Letterhead Preview */}
        <section className="lg:col-span-7">
          <div className="mb-2 text-xs font-medium text-slate-500">
            Live Letterhead Preview
          </div>
          <CertificatePreview
            certificate={SAMPLE_PREVIEW_CERT}
            settings={settings}
          />
        </section>
      </div>
    </div>
  );
}
