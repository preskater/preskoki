/**
 * Vercel's Prisma Postgres integration exposes both a direct URL (used by the
 * CLI for migrations) and a pooled URL for serverless runtimes. node-postgres
 * warns about the `sslmode=require` spelling that the integration provides, so
 * opt into libpq-compatible semantics explicitly.
 */
export function runtimeDatabaseUrl(): string | undefined {
  const raw = process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL;
  if (!raw) return undefined;

  try {
    const url = new URL(raw);
    if (url.searchParams.get("sslmode") === "require" && !url.searchParams.has("uselibpqcompat")) {
      url.searchParams.set("uselibpqcompat", "true");
    }
    return url.toString();
  } catch {
    return raw;
  }
}
