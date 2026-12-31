import {
  BaseState,
  GameError,
  Rng,
  validateBet,
} from "./types";

export const ROULETTE_OPTIONS = [
  { id: "red", label: "Red", emoji: "🔴", pays: "1:1" },
  { id: "black", label: "Black", emoji: "⚫", pays: "1:1" },
  { id: "green", label: "Lucky zero", emoji: "🟢", pays: "35:1" },
  { id: "odd", label: "Odd", emoji: "🎲", pays: "1:1" },
  { id: "even", label: "Even", emoji: "🪞", pays: "1:1" },
  { id: "low", label: "1–18", emoji: "⬇️", pays: "1:1" },
  { id: "high", label: "19–36", emoji: "⬆️", pays: "1:1" },
] as const;

export type RouletteOption = (typeof ROULETTE_OPTIONS)[number]["id"];
export type RouletteColor = "red" | "black" | "green";

const RED_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

export function rouletteColor(number: number): RouletteColor {
  if (number === 0) return "green";
  return RED_NUMBERS.has(number) ? "red" : "black";
}

export function winningOptions(number: number): RouletteOption[] {
  if (number === 0) return ["green"];
  const options: RouletteOption[] = [rouletteColor(number)];
  options.push(number % 2 === 0 ? "even" : "odd");
  options.push(number <= 18 ? "low" : "high");
  return options;
}

export interface RouletteBet {
  playerId: number;
  name: string;
  option: RouletteOption;
  amount: number;
}

export interface RouletteResult {
  number: number;
  color: RouletteColor;
  winning: RouletteOption[];
  spinAt: number;
}

export interface RouletteState extends BaseState {
  game: "roulette";
  phase: "betting" | "result" | "cancelled";
  bets: RouletteBet[];
  result: RouletteResult | null;
}

export function createRoulette(now: number, turnMs: number | null): RouletteState {
  return {
    game: "roulette",
    phase: "betting",
    endsAt: turnMs === null ? null : now + turnMs,
    turnMs,
    payouts: {},
    actionIds: [],
    bets: [],
    result: null,
  };
}

export function isRouletteOption(value: string): value is RouletteOption {
  return ROULETTE_OPTIONS.some((option) => option.id === value);
}

export function placeRouletteBet(
  state: RouletteState,
  player: { id: number; name: string },
  option: string,
  amount: number,
): RouletteState {
  if (state.phase !== "betting") {
    throw new GameError("ROUND_CLOSED", "The table is closed for this round.");
  }
  if (!isRouletteOption(option)) {
    throw new GameError("BAD_OPTION", "Pick a real spot on the mat.");
  }
  validateBet(amount);
  if (state.bets.some((bet) => bet.playerId === player.id)) {
    throw new GameError("ALREADY_BET", "You already have a bet down this round.");
  }
  return {
    ...state,
    bets: [
      ...state.bets,
      { playerId: player.id, name: player.name, option, amount },
    ],
  };
}

export function payoutForRouletteBet(bet: RouletteBet, result: RouletteResult): number {
  if (!result.winning.includes(bet.option)) return 0;
  return bet.option === "green" ? bet.amount * 36 : bet.amount * 2;
}

export function resolveRoulette(state: RouletteState, now: number, rng: Rng): RouletteState {
  if (state.phase !== "betting") return state;
  const number = rng(37);
  const color = rouletteColor(number);
  const result: RouletteResult = {
    number,
    color,
    winning: winningOptions(number),
    spinAt: now,
  };
  const payouts: Record<string, number> = {};
  for (const bet of state.bets) {
    payouts[String(bet.playerId)] = payoutForRouletteBet(bet, result);
  }
  return {
    ...state,
    phase: "result",
    endsAt: null,
    result,
    payouts,
  };
}

export function advanceRoulette(state: RouletteState, now: number, rng: Rng): RouletteState {
  if (state.phase !== "betting") return state;
  if (state.turnMs === null || state.endsAt === null || now < state.endsAt) return state;
  if (state.bets.length === 0) {
    return { ...state, phase: "cancelled", endsAt: null };
  }
  return resolveRoulette(state, now, rng);
}

export function rouletteOptionLabel(option: RouletteOption): string {
  return ROULETTE_OPTIONS.find((item) => item.id === option)?.label ?? option;
}
