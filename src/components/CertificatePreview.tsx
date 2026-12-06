"use client";

import {
  buildCertificateBodyRuns,
  formatDisplayDate,
} from "@/lib/certificate-utils";
import type { CertificateInput, CollegeSettingsData } from "@/lib/types";

interface CertificatePreviewProps {
  certificate: CertificateInput & { certificateNo?: string };
  settings: CollegeSettingsData;
  className?: string;
}

function DefaultCrestSvg() {
  return (
    <svg
      viewBox="0 0 80 80"
      className="h-14 w-14 text-slate-700"
      aria-label="College Crest Placeholder"
    >
      <circle
        cx="40"
        cy="34"
        r="24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
      />
      <circle
        cx="40"
        cy="34"
        r="18"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeDasharray="2 2"
      />
      <path
        d="M40 20 L48 28 L44 42 L36 42 L32 28 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <circle cx="40" cy="33" r="3" fill="currentColor" />
      <rect
        x="18"
        y="61"
        width="44"
        height="9"
        rx="2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <line
        x1="23"
        y1="65.5"
        x2="57"
        y2="65.5"
        stroke="currentColor"
        strokeWidth="1.2"
      />
    </svg>
  );
}

export default function CertificatePreview({
  certificate,
  settings,
  className = "",
}: CertificatePreviewProps) {
  const bodyRuns = buildCertificateBodyRuns(
    certificate,
    settings.collegeShortName || settings.collegeName
  );

  return (
    <div
      className={`print-certificate-host mx-auto w-full max-w-[780px] border border-slate-300 bg-white text-slate-950 shadow-md ${className}`}
      style={{
        fontFamily: '"Times New Roman", Times, Georgia, serif',
      }}
    >
      <div className="flex min-h-[680px] flex-col justify-between px-5 py-7 sm:min-h-[1040px] sm:px-14 sm:py-12">
        <div>
          {/* Top 3-column Letterhead Bar */}
          <div className="grid grid-cols-3 items-start gap-2 text-[11px] leading-snug sm:text-xs">
            <div className="space-y-0.5 font-semibold">
              {settings.website && <div>Web: {settings.website}</div>}
              {settings.email && (
                <div>
                  Email:{" "}
                  <span className="font-normal underline">
                    {settings.email}
                  </span>
                </div>
              )}
            </div>

            <div className="flex justify-center">
              {settings.logoDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={settings.logoDataUrl}
                  alt="College Logo"
                  className="h-14 w-14 object-contain"
                />
              ) : (
                <DefaultCrestSvg />
              )}
            </div>

            <div className="text-right font-semibold">
              {settings.mobile && <div>Mobile No: {settings.mobile}</div>}
            </div>
          </div>

          {/* Centered University / College Header */}
          <div className="mt-2.5 text-center">
            {settings.universityName && (
              <div className="text-[14px] font-bold uppercase tracking-wide sm:text-[15px]">
                {settings.universityName}
              </div>
            )}
            {settings.collegeName && (
              <div className="text-[14px] font-bold uppercase tracking-wide sm:text-[15px]">
                {settings.collegeName}
              </div>
            )}
            {settings.address && (
              <div className="mt-0.5 text-[11px] font-semibold sm:text-xs">
                {settings.address}
              </div>
            )}
          </div>

          <hr className="my-2.5 border-t-[1.5px] border-slate-900" />

          {/* Principal Header Block */}
          <div className="space-y-0.5 text-[12px] leading-tight sm:text-[13px]">
            {settings.principalName && (
              <div className="font-bold">{settings.principalName}</div>
            )}
            {settings.principalDesignation && (
              <div className="font-semibold">
                {settings.principalDesignation}
              </div>
            )}
            {settings.principalTitle && (
              <div className="font-bold uppercase">
                {settings.principalTitle}
              </div>
            )}
          </div>

          {/* Ref No & Date Row */}
          <div className="mt-3 flex items-center justify-between text-[12px] font-bold sm:text-[13px]">
            <div>
              {settings.showRefNo && certificate.certificateNo ? (
                <span>Ref. No : {certificate.certificateNo}</span>
              ) : (
                <span />
              )}
            </div>
            <div>Date : {formatDisplayDate(certificate.issueDate)}</div>
          </div>

          {/* Title */}
          <div className="mt-6 text-center">
            <h2 className="inline-block border-b-[1.5px] border-slate-900 pb-0.5 text-[15px] font-bold uppercase tracking-wide sm:text-[16px]">
              BONAFIDE CERTIFICATE
            </h2>
          </div>

          {/* Body Paragraph */}
          <p className="mt-8 indent-10 text-justify text-[14px] leading-[2.1] sm:text-[15px]">
            {bodyRuns.map((run, idx) => {
              const classes = [
                run.bold ? "font-bold" : "",
                run.underline ? "underline decoration-1 underline-offset-4" : "",
              ]
                .filter(Boolean)
                .join(" ");

              return classes ? (
                <span key={idx} className={classes}>
                  {run.text}
                </span>
              ) : (
                <span key={idx}>{run.text}</span>
              );
            })}
          </p>
        </div>

        {/* Bottom Signature & Official Seal Area */}
        <div className="mt-16 flex items-end justify-between pb-4">
          <div className="relative flex items-end gap-6">
            <div>
              {settings.signatureDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={settings.signatureDataUrl}
                  alt="Authorized Signature"
                  className="mb-1 h-14 max-w-[140px] object-contain"
                />
              ) : (
                <div className="mb-1 h-12 w-28" />
              )}
              <div className="text-[14px] font-bold uppercase tracking-wide">
                {settings.principalTitle || "PRINCIPAL"}
              </div>
            </div>

            {settings.sealDataUrl && (
              <div className="-mb-3 ml-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={settings.sealDataUrl}
                  alt="College Official Seal"
                  className="h-28 w-28 object-contain"
                />
              </div>
            )}
          </div>

          {certificate.certificateNo && (
            <div className="text-right font-mono text-[10px] text-slate-400">
              ID: {certificate.certificateNo}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
