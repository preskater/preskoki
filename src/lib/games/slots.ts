import { BaseState, Rng, validateBet } from "./types";

export const SLOT_SYMBOLS = ["cherry", "lemon", "bell", "diamond", "seven"] as const;
export type SlotSymbol = (typeof SLOT_SYMBOLS)[number];

export const SLOT_INFO: Record<
  SlotSymbol,
  { emoji: string; label: string; weight: number; threeKind: number }
> = {
  cherry: { emoji: "🍒", label: "Cherry", weight: 30, threeKind: 8 },
  lemon: { emoji: "🍋", label: "Lemon", weight: 25, threeKind: 5 },
  bell: { emoji: "🔔", label: "Bell", weight: 20, threeKind: 10 },
  diamond: { emoji: "💎", label: "Diamond", weight: 15, threeKind: 50 },
  seven: { emoji: "7️⃣", label: "Seven", weight: 10, threeKind: 25 },
};

export interface SlotsSpin {
  playerId: number;
  reels: [SlotSymbol, SlotSymbol, SlotSymbol];
  bet: number;
  multiplier: number;
  payout: number;
  at: number;
}

export interface SlotsState extends BaseState {
  game: "slots";
  phase: "betting" | "result";
  spins: number;
  lastSpin: SlotsSpin | null;
}

function pickSymbol(rng: Rng): SlotSymbol {
  const total = SLOT_SYMBOLS.reduce((sum, symbol) => sum + SLOT_INFO[symbol].weight, 0);
  let roll = rng(total);
  for (const symbol of SLOT_SYMBOLS) {
    roll -= SLOT_INFO[symbol].weight;
    if (roll < 0) return symbol;
  }
  return "cherry";
}

export function slotsMultiplier(reels: SlotSymbol[]): number {
  const [a, b, c] = reels;
  if (a === b && b === c) return SLOT_INFO[a].threeKind;
  const cherries = reels.filter((symbol) => symbol === "cherry").length;
  if (cherries === 2) return 2;
  return 0;
}

export function createSlots(): SlotsState {
  return {
    game: "slots",
    phase: "betting",
    endsAt: null,
    turnMs: null,
    payouts: {},
    actionIds: [],
    spins: 0,
    lastSpin: null,
  };
}

export function spinSlots(
  state: SlotsState,
  playerId: number,
  bet: number,
  now: number,
  rng: Rng,
): SlotsState {
  validateBet(bet);
  const reels: [SlotSymbol, SlotSymbol, SlotSymbol] = [
    pickSymbol(rng),
    pickSymbol(rng),
    pickSymbol(rng),
  ];
  const multiplier = slotsMultiplier(reels);
  const payout = bet * multiplier;
  const lastSpin: SlotsSpin = {
    playerId,
    reels,
    bet,
    multiplier,
    payout,
    at: now,
  };
  return {
    ...state,
    phase: "result",
    spins: state.spins + 1,
    lastSpin,
    payouts: { [String(playerId)]: payout },
  };
}
