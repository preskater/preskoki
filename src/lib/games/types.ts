export const GAME_IDS = ["roulette", "blackjack", "slots", "majority"] as const;

export type GameId = (typeof GAME_IDS)[number];

export type GamePhase = "betting" | "playing" | "result" | "cancelled";

export interface GameMeta {
  id: GameId;
  emoji: string;
  party: boolean;
  solo: boolean;
  accent: string;
}

export const GAMES: Record<GameId, GameMeta> = {
  majority: {
    id: "majority",
    emoji: "🗳️",
    party: true,
    solo: false,
    accent: "grape",
  },
  roulette: {
    id: "roulette",
    emoji: "🎡",
    party: true,
    solo: true,
    accent: "tomato",
  },
  blackjack: {
    id: "blackjack",
    emoji: "🃏",
    party: true,
    solo: true,
    accent: "mint",
  },
  slots: {
    id: "slots",
    emoji: "🍒",
    party: false,
    solo: true,
    accent: "sun",
  },
};

export const GAME_LIST = Object.values(GAMES);

export const CHIP_DENOMS = [10, 20, 50, 100] as const;
export const MIN_BET = 10;
export const MAX_BET = 500;
export const STARTING_CHIPS = 1000;
export const TOP_UP_THRESHOLD = 200;
export const TOP_UP_AMOUNT = 500;

export type Rng = (maxExclusive: number) => number;

export class GameError extends Error {
  code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "GameError";
    this.code = code;
  }
}

export interface BaseState {
  game: GameId;
  phase: GamePhase;
  /** Unix milliseconds when the current phase closes. Null means no timer. */
  endsAt: number | null;
  /** Durations for party-mode timers. Null for solo games that wait for the player. */
  turnMs: number | null;
  /** Payouts credited when the round resolves, keyed by player id. */
  payouts: Record<string, number>;
  /** Recent client action ids for idempotent retries. */
  actionIds: string[];
}

export function nowMs(): number {
  return Date.now();
}

export function rememberAction<T extends BaseState>(state: T, actionId?: string): T {
  if (!actionId) return state;
  if (state.actionIds.includes(actionId)) return state;
  return {
    ...state,
    actionIds: [...state.actionIds, actionId].slice(-30),
  };
}

export function wasActionApplied(state: BaseState, actionId?: string): boolean {
  return Boolean(actionId && state.actionIds.includes(actionId));
}

export function validateBet(amount: number): void {
  if (!Number.isInteger(amount) || amount < MIN_BET || amount > MAX_BET) {
    throw new GameError("BAD_BET", `Bets must be between ${MIN_BET} and ${MAX_BET} Preskoins.`);
  }
}

export function money(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}
