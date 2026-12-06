import type { Metadata } from "next";
import AppNav from "@/components/AppNav";
import "./globals.css";

export const metadata: Metadata = {
  title: "BonafideDesk — College Bonafide Certificate Generator",
  description:
    "Automatic official college bonafide certificate generator with live preview, PDF export, CSV bulk generation, and issued register.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        <AppNav />
        <main className="flex-1">{children}</main>
      </body>
    </html>
  );
}
