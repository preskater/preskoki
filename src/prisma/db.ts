import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from './contract.d.js';
import contractJson from './contract.json' with { type: 'json' };

export const contract = contractFromJson<Contract>(contractJson);

export const db = postgres({
  contract,
  // Vercel's Prisma Postgres integration exposes both a direct URL (used by
  // the CLI for migrations) and a pooled URL for serverless runtimes.
  url: process.env['DATABASE_URL_POOLED'] ?? process.env['DATABASE_URL']!,
});
