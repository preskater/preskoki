/**
 * Room codes are invite secrets. Replace them in URLs before sending analytics
 * or performance events to Vercel, while keeping the locale and route visible.
 */
export function sanitizeInsightsUrl(raw: string): string {
  try {
    const url = new URL(raw);
    url.pathname = url.pathname.replace(/(\/table\/)[^/]+/, "$1[code]");
    return url.toString();
  } catch {
    return raw;
  }
}

export function sanitizeInsightsEvent<T extends { url: string }>(event: T): T {
  return { ...event, url: sanitizeInsightsUrl(event.url) };
}
