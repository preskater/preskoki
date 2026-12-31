"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/i18n/MessagesProvider";

export function Countdown({
  endsAt,
  totalMs = 30_000,
  label,
}: {
  endsAt: number | null;
  totalMs?: number;
  label: string;
}) {
  const { t, messages } = useI18n();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, []);

  if (endsAt === null) return null;

  const remaining = Math.max(0, endsAt - now);
  const seconds = Math.ceil(remaining / 1000);
  const percent = Math.max(0, Math.min(100, (remaining / totalMs) * 100));

  return (
    <div className="countdown" aria-live="polite">
      <span>{label}</span>
      <strong>
        {seconds > 0
          ? t(messages.common.seconds, { seconds })
          : messages.common.timeUp}
      </strong>
      <div className="countdown-bar" aria-hidden="true">
        <span style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
