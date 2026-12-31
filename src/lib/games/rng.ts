import { randomInt } from "node:crypto";
import type { Rng } from "./types";

/** Server-side cryptographic randomness. Never use Math.random for outcomes. */
export const secureRng: Rng = (maxExclusive) => randomInt(maxExclusive);
