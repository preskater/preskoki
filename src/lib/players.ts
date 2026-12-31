import { auth } from "@/lib/auth";
import { db } from "@/prisma/db";
import {
  STARTING_CHIPS,
  TOP_UP_AMOUNT,
  TOP_UP_THRESHOLD,
  GameError,
} from "@/lib/games/types";

export type DbTx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export function cleanName(input: string | null | undefined): string {
  const cleaned = (input ?? "").replace(/\s+/g, " ").trim().slice(0, 18);
  return cleaned.length >= 2 ? cleaned : "Party Pal";
}

export async function ensurePlayer(userId: string, name?: string | null) {
  const existing = await db.orm.public.Player.where({ userId }).first();
  if (existing) {
    if (name && cleanName(name) !== existing.name) {
      const renamed = await db.orm.public.Player.where({ id: existing.id }).updateFirst({
        name: cleanName(name),
      });
      return renamed ?? existing;
    }
    return existing;
  }

  const displayName = cleanName(name);
  try {
    return await db.transaction(async (tx) => {
      const player = await tx.orm.public.Player.create({
        userId,
        name: displayName,
        chips: STARTING_CHIPS,
      });
      await tx.orm.public.LedgerEntry.create({
        playerId: player.id,
        amount: STARTING_CHIPS,
        kind: "welcome",
        note: "ledger.welcome",
      });
      return player;
    });
  } catch (error) {
    const raced = await db.orm.public.Player.where({ userId }).first();
    if (raced) return raced;
    throw error;
  }
}

export async function getViewer(request: Request, name?: string | null) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return null;
  const player = await ensurePlayer(session.user.id, name);
  return { session, player };
}

export async function requireViewer(request: Request, name?: string | null) {
  const viewer = await getViewer(request, name);
  if (!viewer) throw new GameError("NO_SESSION", "Your session has wandered off. Refresh and try again.");
  return viewer;
}

export async function debitPlayer(
  tx: DbTx,
  playerId: number,
  amount: number,
  kind: string,
  roundId: number,
  note: string,
) {
  const player = await tx.orm.public.Player.where({ id: playerId }).forUpdate().first();
  if (!player) throw new GameError("NO_PLAYER", "That player could not be found.");
  if (player.chips < amount) {
    throw new GameError("INSUFFICIENT_CHIPS", "Not enough Preskoins for that. Grab a free top-up!");
  }
  const updated = await tx.orm.public.Player.where({ id: playerId }).updateFirst({
    chips: player.chips - amount,
  });
  if (!updated) throw new GameError("NO_PLAYER", "That player could not be found.");
  await tx.orm.public.LedgerEntry.create({
    playerId,
    amount: -amount,
    kind,
    note,
    roundId,
  });
  return updated;
}

export async function creditPlayer(
  tx: DbTx,
  playerId: number,
  amount: number,
  kind: string,
  roundId: number | null,
  note: string,
) {
  if (amount <= 0) return null;
  const player = await tx.orm.public.Player.where({ id: playerId }).forUpdate().first();
  if (!player) throw new GameError("NO_PLAYER", "That player could not be found.");
  const updated = await tx.orm.public.Player.where({ id: playerId }).updateFirst({
    chips: player.chips + amount,
  });
  if (!updated) throw new GameError("NO_PLAYER", "That player could not be found.");
  await tx.orm.public.LedgerEntry.create({
    playerId,
    amount,
    kind,
    note,
    roundId,
  });
  return updated;
}

export async function creditPayouts(
  tx: DbTx,
  payouts: Record<string, number>,
  roundId: number,
  note: string,
) {
  const entries = Object.entries(payouts)
    .map(([id, amount]) => ({ id: Number(id), amount }))
    .filter((entry) => Number.isFinite(entry.id) && entry.amount > 0)
    .sort((a, b) => a.id - b.id);

  for (const entry of entries) {
    await creditPlayer(tx, entry.id, entry.amount, "payout", roundId, note);
  }
}

export async function topUpPlayer(playerId: number) {
  return db.transaction(async (tx) => {
    const player = await tx.orm.public.Player.where({ id: playerId }).forUpdate().first();
    if (!player) throw new GameError("NO_PLAYER", "That player could not be found.");
    if (player.chips >= TOP_UP_THRESHOLD) {
      throw new GameError("NOT_LOW", `You only need a top-up under ${TOP_UP_THRESHOLD} Preskoins.`);
    }
    const updated = await tx.orm.public.Player.where({ id: playerId }).updateFirst({
      chips: player.chips + TOP_UP_AMOUNT,
    });
    if (!updated) throw new GameError("NO_PLAYER", "That player could not be found.");
    await tx.orm.public.LedgerEntry.create({
      playerId,
      amount: TOP_UP_AMOUNT,
      kind: "topup",
      note: "ledger.topup",
    });
    return updated;
  });
}
