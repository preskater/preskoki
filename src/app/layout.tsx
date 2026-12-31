import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { MotionProvider } from "@/components/motion/MotionProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "PreskOki — bring the party, bet the Preskoins",
  description:
    "A playful, phone-first party casino for friends. Join by link, bet silly Preskoins on fast rounds, and unlock cosmetics. No real money, ever.",
};

export const viewport: Viewport = {
  themeColor: "#FFD23F",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="bg-confetti" aria-hidden="true">
          <span className="blob blob-a" />
          <span className="blob blob-b" />
          <span className="blob blob-c" />
        </div>
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
