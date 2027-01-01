import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { MessagesProvider } from "@/components/i18n/MessagesProvider";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { VercelInsights } from "@/components/VercelInsights";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale, locales } from "@/i18n/config";
import "../globals.css";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const messages = await getDictionary(lang);
  return {
    title: messages.meta.title,
    description: messages.meta.description,
  };
}

export const viewport: Viewport = {
  themeColor: "#FFD23F",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const messages = await getDictionary(lang);

  return (
    <html lang={lang}>
      <body>
        <div className="bg-confetti" aria-hidden="true">
          <span className="blob blob-a" />
          <span className="blob blob-b" />
          <span className="blob blob-c" />
        </div>
        <MessagesProvider locale={lang} messages={messages}>
          <MotionProvider>{children}</MotionProvider>
        </MessagesProvider>
        <VercelInsights />
      </body>
    </html>
  );
}
