"use client";

import Link from "next/link";
import { locales } from "@/i18n/config";
import { useI18n } from "@/components/i18n/MessagesProvider";

export function LocaleSwitcher({ path = "" }: { path?: string }) {
  const { locale, messages } = useI18n();

  return (
    <nav className="lang-switch" aria-label={messages.common.language}>
      {locales.map((code) => (
        <Link
          key={code}
          href={`/${code}${path}`}
          className="lang-option"
          data-active={code === locale}
          aria-current={code === locale ? "page" : undefined}
          aria-label={
            code === "en"
              ? messages.common.switchToEnglish
              : messages.common.switchToFrench
          }
        >
          {code.toUpperCase()}
        </Link>
      ))}
    </nav>
  );
}
