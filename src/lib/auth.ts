import { betterAuth } from "better-auth";
import { anonymous } from "better-auth/plugins/anonymous";
import { Pool } from "pg";

const globalForAuth = globalThis as unknown as {
  preskokiAuthPool?: Pool;
};

const pool =
  globalForAuth.preskokiAuthPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL,
    max: 5,
  });

if (process.env.NODE_ENV !== "production") {
  globalForAuth.preskokiAuthPool = pool;
}

const baseURL =
  process.env.BETTER_AUTH_URL ??
  (process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "http://localhost:3000");

export const auth = betterAuth({
  appName: "PreskOki",
  baseURL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: pool,
  plugins: [anonymous()],
});
