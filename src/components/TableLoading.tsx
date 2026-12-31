"use client";

import Link from "next/link";
import { useI18n } from "@/components/i18n/MessagesProvider";

export function TableLoading() {
  const { locale, messages } = useI18n();

  return (
    <div className="app-shell">
      <header className="table-header">
        <Link href={`/${locale}`} className="brand" aria-label={messages.common.homeAria}>
          <span className="brand-mark">P</span>
          <span className="brand-word">
            Presk<span>Oki</span>
          </span>
        </Link>
      </header>
      <div className="loading-screen">
        <div className="spinner" />
        <p>{messages.common.loadingTable}</p>
      </div>
    </div>
  );
}
