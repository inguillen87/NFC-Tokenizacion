"use client";

import dynamic from "next/dynamic";
import type { AppLocale } from "@product/config";
import { usePathname } from "next/navigation";

const HelpBot = dynamic(() => import("./contextual-helpbot-content"), { ssr: true });

export function ContextualHelpBot({ locale }: { locale: AppLocale }) {
  const pathname = usePathname() || "";

  if (
    pathname === "/offline" ||
    pathname.startsWith("/offline/") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/sun") ||
    pathname.startsWith("/me") ||
    pathname.startsWith("/web3") ||
    pathname.startsWith("/demo-lab") ||
    pathname.startsWith("/docs") ||
    pathname.startsWith("/sdk") ||
    pathname.startsWith("/pricing") ||
    pathname === "/privacy" ||
    pathname === "/data-deletion" ||
    pathname.startsWith("/r") ||
    pathname.startsWith("/e/") ||
    pathname.startsWith("/historia/")
  ) {
    return null;
  }

  return <HelpBot locale={locale} mode="sales" />;
}
