import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import { runtimeDatabaseUrl } from '../lib/database-url';
import type { Contract } from './contract.d.js';
import contractJson from './contract.json' with { type: 'json' };

export const contract = contractFromJson<Contract>(contractJson);

export const db = postgres({
  contract,
  // Prefer the pooled URL that Vercel's Prisma Postgres integration provides.
  url: runtimeDatabaseUrl()!,
});
