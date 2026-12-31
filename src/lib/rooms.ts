import { db } from "@/prisma/db";
import {
  AnyGameState,
  GameId,
  GAMES,
  GAME_IDS,
  advanceGame,
  createGame,
  isTerminalPhase,
  viewGame,
} from "@/lib/games";
import {
  BlackjackState,
  actBlackjack,
  canDoubleBlackjack,
  currentBlackjackPlayer,
  placeBlackjackBet,
  startBlackjack,
} from "@/lib/games/blackjack";
import {
  MajorityState,
  placeMajorityBet,
  revealMajority,
} from "@/lib/games/majority";
import { secureRng } from "@/lib/games/rng";
import {
  RouletteState,
  placeRouletteBet,
  resolveRoulette,
} from "@/lib/games/roulette";
import { spinSlots } from "@/lib/games/slots";
import { GameError, rememberAction, wasActionApplied } from "@/lib/games/types";
import { creditPayouts, creditPlayer, debitPlayer } from "@/lib/players";

const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const PARTY_TURN_MS = 30_000;

function newRoomCode(): string {
  let code = "";
  for (let i = 0; i < 5; i += 1) {
    code += ROOM_CODE_ALPHABET[secureRng(ROOM_CODE_ALPHABET.length)];
  }
  return code;
}

function parseState(value: unknown): AnyGameState {
  return value as AnyGameState;
}

type RoundCreateInput = Parameters<typeof db.orm.public.Round.create>[0];
type RoundStateJson = NonNullable<RoundCreateInput["state"]>;

function toStateJson(state: AnyGameState): RoundStateJson {
  return JSON.parse(JSON.stringify(state)) as RoundStateJson;
}

function payoutNote(game: GameId): string {
  switch (game) {
    case "roulette":
      return "ledger.roulettePayout";
    case "blackjack":
      return "ledger.blackjackPayout";
    case "majority":
      return "ledger.majorityPayout";
    case "slots":
      return "ledger.slotsWin";
  }
}

export interface RoomView {
  code: string;
  mode: "PARTY" | "SOLO";
  hostId: number;
  isHost: boolean;
  currentRoundId: number | null;
  members: Array<{ id: number; name: string; chips: number; isHost: boolean }>;
}

export interface RoundView {
  id: number;
  game: GameId;
  version: number;
  phase: string;
  serverNow: number;
  state: ReturnType<typeof viewGame>;
}

export interface RoomResponse {
  me: { id: number; name: string; chips: number };
  room: RoomView;
  round: RoundView | null;
}

export async function createRoom(input: {
  playerId: number;
  mode: "PARTY" | "SOLO";
  game?: GameId;
  now: number;
}): Promise<RoomResponse> {
  const { playerId, mode, game, now } = input;

  if (game) {
    if (!GAME_IDS.includes(game)) throw new GameError("BAD_GAME", "That game does not exist.");
    const meta = GAMES[game];
    if (mode === "SOLO" && !meta.solo) {
      throw new GameError("NOT_SOLO", "Majority Rules needs friends. Start a party room!");
    }
    if (mode === "PARTY" && !meta.party) {
      throw new GameError("NOT_PARTY", "That one is a solo game for now.");
    }
  }

  let createdCode = "";
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const code = newRoomCode();
    const existing = await db.orm.public.Room.where({ code }).first();
    if (!existing) {
      createdCode = code;
      break;
    }
  }
  if (!createdCode) throw new GameError("CODE_BUSY", "Could not find a free room code. Try again.");

  await db.transaction(async (tx) => {
    const room = await tx.orm.public.Room.create({
      code: createdCode,
      mode,
      hostId: playerId,
    });
    await tx.orm.public.RoomMember.create({ roomId: room.id, playerId });
    if (mode === "SOLO" && game) {
      const state = createGame(game, now, null, secureRng);
      const round = await tx.orm.public.Round.create({
        roomId: room.id,
        game,
        state: toStateJson(state),
      });
      await tx.orm.public.Room.where({ id: room.id }).updateFirst({
        currentRoundId: round.id,
      });
    }
  });

  return loadRoomResponse(createdCode, playerId);
}

export async function joinRoom(input: {
  code: string;
  playerId: number;
}): Promise<RoomResponse> {
  const code = input.code.trim().toUpperCase();
  const room = await db.orm.public.Room.where({ code }).first();
  if (!room) throw new GameError("NO_ROOM", "No room with that code. Double-check the letters!");
  if (room.mode !== "PARTY") throw new GameError("SOLO_ROOM", "That room is for solo play.");

  const existing = await db.orm.public.RoomMember.where({
    roomId: room.id,
    playerId: input.playerId,
  }).first();
  if (!existing) {
    try {
      await db.orm.public.RoomMember.create({
        roomId: room.id,
        playerId: input.playerId,
      });
    } catch (error) {
      const raced = await db.orm.public.RoomMember.where({
        roomId: room.id,
        playerId: input.playerId,
      }).first();
      if (!raced) throw error;
    }
  }
  return loadRoomResponse(code, input.playerId);
}

export async function ensureRoundAdvanced(roundId: number, now: number) {
  const round = await db.orm.public.Round.where({ id: roundId }).first();
  if (!round) return null;
  const state = parseState(round.state);
  const predicted = advanceGame(state, now, secureRng);
  if (predicted === state) return round;

  return db.transaction(async (tx) => {
    const fresh = await tx.orm.public.Round.where({ id: roundId }).forUpdate().first();
    if (!fresh) return null;
    const freshState = parseState(fresh.state);
    const next = advanceGame(freshState, now, secureRng);
    if (next === freshState) return fresh;

    if (
      next.game !== "slots" &&
      next.phase === "result" &&
      freshState.phase !== "result"
    ) {
      await creditPayouts(tx, next.payouts, fresh.id, payoutNote(next.game));
    }

    const updated = await tx.orm.public.Round.where({
      id: fresh.id,
      version: fresh.version,
    }).updateFirst({
      state: toStateJson(next),
      version: fresh.version + 1,
    });
    if (!updated) throw new GameError("CONFLICT", "The table moved on. Try again.");
    return updated;
  });
}

export async function loadRoomResponse(
  code: string,
  viewerId: number,
  now = Date.now(),
): Promise<RoomResponse> {
  const room = await db.orm.public.Room.where({ code }).first();
  if (!room) throw new GameError("NO_ROOM", "That room has vanished.");

  const membership = await db.orm.public.RoomMember.where({
    roomId: room.id,
    playerId: viewerId,
  }).first();
  if (!membership) throw new GameError("NOT_IN_ROOM", "Join the room first!");

  if (room.currentRoundId) {
    await ensureRoundAdvanced(room.currentRoundId, now);
  }

  const freshRoom = await db.orm.public.Room.where({ id: room.id }).firstOrThrow();
  const memberships = await db.orm.public.RoomMember.where({ roomId: room.id })
    .include("player")
    .orderBy((member) => member.joinedAt.asc())
    .all();

  const members = memberships
    .map((membership) => membership.player)
    .filter((player): player is NonNullable<typeof player> => Boolean(player))
    .map((player) => ({
      id: player.id,
      name: player.name,
      chips: player.chips,
      isHost: player.id === freshRoom.hostId,
    }));

  const me = members.find((member) => member.id === viewerId);
  if (!me) throw new GameError("NOT_IN_ROOM", "Join the room first!");

  let round: RoundView | null = null;
  if (freshRoom.currentRoundId) {
    const roundRow = await db.orm.public.Round.where({ id: freshRoom.currentRoundId }).first();
    if (roundRow) {
      const state = parseState(roundRow.state);
      round = {
        id: roundRow.id,
        game: roundRow.game as GameId,
        version: roundRow.version,
        phase: state.phase,
        serverNow: now,
        state: viewGame(state, viewerId),
      };
    }
  }

  return {
    me: { id: me.id, name: me.name, chips: me.chips },
    room: {
      code: freshRoom.code,
      mode: freshRoom.mode as "PARTY" | "SOLO",
      hostId: freshRoom.hostId,
      isHost: freshRoom.hostId === viewerId,
      currentRoundId: freshRoom.currentRoundId,
      members,
    },
    round,
  };
}

export interface RoundActionInput {
  type:
    | "bet"
    | "spin"
    | "deal"
    | "hit"
    | "stand"
    | "double"
    | "reveal";
  amount?: number;
  option?: string;
  side?: string;
  actionId?: string;
}

export async function performRoundAction(input: {
  code: string;
  playerId: number;
  action: RoundActionInput;
  now: number;
}): Promise<void> {
  const { code, playerId, action, now } = input;

  await db.transaction(async (tx) => {
    const room = await tx.orm.public.Room.where({ code }).forUpdate().first();
    if (!room) throw new GameError("NO_ROOM", "That room has vanished.");

    const membership = await tx.orm.public.RoomMember.where({
      roomId: room.id,
      playerId,
    }).first();
    if (!membership) throw new GameError("NOT_IN_ROOM", "Join the room first!");
    if (!room.currentRoundId) throw new GameError("NO_ROUND", "No game is running yet.");

    const round = await tx.orm.public.Round.where({ id: room.currentRoundId })
      .forUpdate()
      .first();
    if (!round) throw new GameError("NO_ROUND", "No game is running yet.");

    const player = await tx.orm.public.Player.where({ id: playerId }).first();
    if (!player) throw new GameError("NO_PLAYER", "That player could not be found.");

    const original = parseState(round.state);
    const duplicate = wasActionApplied(original, action.actionId);
    let next = advanceGame(original, now, secureRng);

    if (!duplicate) {
      const isHost = room.hostId === playerId;

      if (action.type === "bet") {
        if (next.game === "roulette") {
          next = placeRouletteBet(
            next as RouletteState,
            { id: player.id, name: player.name },
            action.option ?? "",
            action.amount ?? 0,
          );
          await debitPlayer(tx, playerId, action.amount ?? 0, "bet", round.id, "ledger.rouletteBet");
        } else if (next.game === "blackjack") {
          next = placeBlackjackBet(
            next as BlackjackState,
            { id: player.id, name: player.name },
            action.amount ?? 0,
          );
          await debitPlayer(tx, playerId, action.amount ?? 0, "bet", round.id, "ledger.blackjackBet");
        } else if (next.game === "majority") {
          next = placeMajorityBet(
            next as MajorityState,
            { id: player.id, name: player.name },
            action.side ?? "",
            action.amount ?? 0,
          );
          await debitPlayer(tx, playerId, action.amount ?? 0, "bet", round.id, "ledger.majorityBet");
        } else {
          throw new GameError("BAD_ACTION", "That game does not take bets.");
        }
      } else if (action.type === "spin") {
        if (next.game === "roulette") {
          if (!isHost) throw new GameError("HOST_ONLY", "Only the host can spin the wheel.");
          if (next.phase !== "betting") throw new GameError("ROUND_CLOSED", "This round is over.");
          if (next.bets.length === 0) throw new GameError("NO_BETS", "Somebody has to bet first!");
          next = resolveRoulette(next, now, secureRng);
        } else if (next.game === "slots") {
          if (next.phase !== "betting" && next.phase !== "result") {
            throw new GameError("ROUND_CLOSED", "Those reels are taking a nap.");
          }
          const amount = action.amount ?? 0;
          const spun = spinSlots(next, playerId, amount, now, secureRng);
          await debitPlayer(tx, playerId, amount, "slot_bet", round.id, "ledger.slotsBet");
          await creditPlayer(
            tx,
            playerId,
            spun.lastSpin?.payout ?? 0,
            "slot_win",
            round.id,
            "ledger.slotsWin",
          );
          next = spun;
        } else {
          throw new GameError("BAD_ACTION", "That game does not spin.");
        }
      } else if (action.type === "deal") {
        if (next.game !== "blackjack") throw new GameError("BAD_ACTION", "Nothing to deal here.");
        if (!isHost) throw new GameError("HOST_ONLY", "Only the host can deal the cards.");
        if (next.phase !== "betting") throw new GameError("ROUND_CLOSED", "The cards are already out.");
        next = startBlackjack(next, now, secureRng);
      } else if (action.type === "reveal") {
        if (next.game !== "majority") throw new GameError("BAD_ACTION", "Nothing to reveal here.");
        if (!isHost) throw new GameError("HOST_ONLY", "Only the host can reveal the vote.");
        if (next.phase !== "betting") throw new GameError("ROUND_CLOSED", "The votes are already in.");
        next = revealMajority(next);
      } else if (
        action.type === "hit" ||
        action.type === "stand" ||
        action.type === "double"
      ) {
        if (next.game !== "blackjack") throw new GameError("BAD_ACTION", "No cards to play here.");
        if (next.phase !== "playing") throw new GameError("ROUND_CLOSED", "This hand is already over.");
        if (next.currentPlayerId !== playerId) {
          throw new GameError("NOT_YOUR_TURN", "Hold your horses — it is not your turn.");
        }
        let extraBet = 0;
        if (action.type === "double") {
          const seat = currentBlackjackPlayer(next);
          if (!seat || !canDoubleBlackjack(next, playerId)) {
            throw new GameError("CANNOT_DOUBLE", "Doubling is only available on your first two cards.");
          }
          extraBet = seat.bet;
        }
        next = actBlackjack(next, playerId, action.type, now);
        if (extraBet > 0) {
          await debitPlayer(tx, playerId, extraBet, "double", round.id, "ledger.blackjackDouble");
        }
      } else {
        throw new GameError("BAD_ACTION", "Unknown table action.");
      }

      next = rememberAction(next, action.actionId);
    }

    if (
      next.game !== "slots" &&
      next.phase === "result" &&
      original.phase !== "result"
    ) {
      await creditPayouts(tx, next.payouts, round.id, payoutNote(next.game));
    }

    if (next !== original) {
      const updated = await tx.orm.public.Round.where({
        id: round.id,
        version: round.version,
      }).updateFirst({
        state: toStateJson(next),
        version: round.version + 1,
      });
      if (!updated) throw new GameError("CONFLICT", "The table moved on. Try again.");
    }
  });
}

export async function startRoomGame(input: {
  code: string;
  playerId: number;
  game: GameId;
  now: number;
}) {
  const { code, playerId, game, now } = input;
  if (!GAME_IDS.includes(game)) throw new GameError("BAD_GAME", "That game does not exist.");

  const roomBefore = await db.orm.public.Room.where({ code }).first();
  if (!roomBefore) throw new GameError("NO_ROOM", "That room has vanished.");
  if (roomBefore.currentRoundId) {
    const current = await ensureRoundAdvanced(roomBefore.currentRoundId, now);
    if (current) {
      const state = parseState(current.state);
      const abandonedSlots =
        roomBefore.mode === "SOLO" && state.game === "slots";
      if (!isTerminalPhase(state) && !abandonedSlots) {
        throw new GameError("ROUND_ACTIVE", "Finish the current round before picking the next game.");
      }
    }
  }

  await db.transaction(async (tx) => {
    const room = await tx.orm.public.Room.where({ code }).forUpdate().first();
    if (!room) throw new GameError("NO_ROOM", "That room has vanished.");
    if (room.hostId !== playerId) throw new GameError("HOST_ONLY", "Only the host picks the next game.");

    const meta = GAMES[game];
    if (room.mode === "PARTY" && !meta.party) {
      throw new GameError("NOT_PARTY", "That game is solo-only for now.");
    }
    if (room.mode === "SOLO" && !meta.solo) {
      throw new GameError("NOT_SOLO", "That game needs a party room.");
    }

    if (room.currentRoundId) {
      const current = await tx.orm.public.Round.where({ id: room.currentRoundId }).first();
      if (current) {
        const state = parseState(current.state);
        const abandonedSlots = room.mode === "SOLO" && state.game === "slots";
        if (!isTerminalPhase(state) && !abandonedSlots) {
          throw new GameError("ROUND_ACTIVE", "Finish the current round before picking the next game.");
        }
      }
    }

    const turnMs = room.mode === "PARTY" ? PARTY_TURN_MS : null;
    const state = createGame(game, now, turnMs, secureRng);
    const round = await tx.orm.public.Round.create({
      roomId: room.id,
      game,
      state: toStateJson(state),
    });
    await tx.orm.public.Room.where({ id: room.id }).updateFirst({
      currentRoundId: round.id,
    });
  });

  return loadRoomResponse(code, playerId, now);
}

export async function ledgerForPlayer(playerId: number) {
  const rows = await db.orm.public.LedgerEntry.where({ playerId })
    .orderBy((entry) => entry.createdAt.desc())
    .orderBy((entry) => entry.id.desc())
    .limit(25)
    .all();
  return rows;
}

export function toActionError(error: unknown): { status: number; code: string; message: string } {
  if (error instanceof GameError) {
    const status =
      error.code === "NO_SESSION"
        ? 401
        : error.code === "HOST_ONLY" || error.code === "NOT_IN_ROOM"
          ? 403
          : error.code === "NO_ROOM" || error.code === "NO_PLAYER"
            ? 404
            : error.code === "CONFLICT" || error.code === "ROUND_ACTIVE"
              ? 409
              : 400;
    return { status, code: error.code, message: error.message };
  }
  console.error(error);
  return { status: 500, code: "SERVER_ERROR", message: "Something went sideways at the table. Try again." };
}
