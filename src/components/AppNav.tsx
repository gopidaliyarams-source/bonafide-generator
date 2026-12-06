"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FileCheck2,
  FileSpreadsheet,
  GraduationCap,
  History,
  Settings,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Single Certificate", icon: FileCheck2 },
  { href: "/bulk", label: "Bulk CSV Upload", icon: FileSpreadsheet },
  { href: "/history", label: "Issued Register", icon: History },
  { href: "/settings", label: "Letterhead & Seal", icon: Settings },
];

export default function AppNav() {
  const pathname = usePathname();

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-900 text-white shadow-sm">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight text-slate-900">
              BonafideDesk
            </div>
            <div className="text-[11px] font-medium text-slate-500">
              College Office Certificate Portal
            </div>
          </div>
        </Link>

        <nav className="flex flex-wrap items-center gap-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-indigo-900 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
