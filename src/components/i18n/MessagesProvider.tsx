"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { intlLocale, type Locale, type Messages } from "@/i18n/config";

export interface PluralForms {
  one: string;
  other: string;
  zero?: string;
}

interface I18nContextValue {
  locale: Locale;
  messages: Messages;
  t: (template: string, values?: Record<string, string | number>) => string;
  plural: (count: number, forms: PluralForms) => string;
  formatNumber: (value: number) => string;
  formatDateTime: (
    value: string | number | Date,
    options?: Intl.DateTimeFormatOptions,
  ) => string;
  translateError: (code: string, fallback: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function MessagesProvider({
  locale,
  messages,
  children,
}: {
  locale: Locale;
  messages: Messages;
  children: ReactNode;
}) {
  const value = useMemo<I18nContextValue>(() => {
    const intl = intlLocale[locale];
    const numberFormat = new Intl.NumberFormat(intl);
    const pluralRules = new Intl.PluralRules(intl);

    const t = (template: string, values?: Record<string, string | number>) =>
      template.replace(/\{(\w+)\}/g, (match, key: string) =>
        values && key in values ? String(values[key]) : match,
      );

    const plural = (count: number, forms: PluralForms) => {
      const rule = pluralRules.select(count);
      const template =
        rule === "zero" && forms.zero
          ? forms.zero
          : rule === "one"
            ? forms.one
            : forms.other;
      return t(template, { count: numberFormat.format(count) });
    };

    return {
      locale,
      messages,
      t,
      plural,
      formatNumber: (value: number) => numberFormat.format(value),
      formatDateTime: (value, options) =>
        new Intl.DateTimeFormat(
          intl,
          options ?? {
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
          },
        ).format(new Date(value)),
      translateError: (code: string, fallback: string) => {
        const errors = messages.errors as Record<string, string>;
        return errors[code] ?? fallback;
      },
    };
  }, [locale, messages]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error("useI18n must be used inside MessagesProvider");
  }
  return context;
}
