"use client";

import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { sanitizeInsightsEvent } from "@/lib/insights";

export function VercelInsights() {
  return (
    <>
      <Analytics beforeSend={sanitizeInsightsEvent} />
      <SpeedInsights beforeSend={sanitizeInsightsEvent} />
    </>
  );
}
