import {
  BlackjackState,
  advanceBlackjack,
  createBlackjack,
} from "./blackjack";
import {
  MajorityResult,
  MajoritySide,
  MajorityState,
  advanceMajority,
  createMajority,
} from "./majority";
import {
  RouletteState,
  advanceRoulette,
  createRoulette,
} from "./roulette";
import { SlotsState, createSlots } from "./slots";
import { BaseState, GameId, Rng } from "./types";

export type AnyGameState = RouletteState | BlackjackState | MajorityState | SlotsState;

export function createGame(
  game: GameId,
  now: number,
  turnMs: number | null,
  rng: Rng,
): AnyGameState {
  switch (game) {
    case "roulette":
      return createRoulette(now, turnMs);
    case "blackjack":
      return createBlackjack(now, turnMs);
    case "majority":
      return createMajority(now, turnMs, rng);
    case "slots":
      return createSlots();
  }
}

export function advanceGame(state: AnyGameState, now: number, rng: Rng): AnyGameState {
  switch (state.game) {
    case "roulette":
      return advanceRoulette(state, now, rng);
    case "blackjack":
      return advanceBlackjack(state, now, rng);
    case "majority":
      return advanceMajority(state, now);
    case "slots":
      return state;
  }
}

export type RouletteView = Omit<RouletteState, "actionIds">;

export interface BlackjackView extends Omit<BlackjackState, "deck" | "dealer" | "actionIds"> {
  dealer: BlackjackState["dealer"];
  holeHidden: boolean;
}

export interface MajorityEntryView {
  playerId: number;
  name: string;
  amount: number;
  side?: MajoritySide;
}

export interface MajorityView
  extends Omit<MajorityState, "entries" | "actionIds" | "result"> {
  entries: MajorityEntryView[];
  mySide: MajoritySide | null;
  result: MajorityResult | null;
}

export type SlotsView = Omit<SlotsState, "actionIds">;

export type GameViewState = RouletteView | BlackjackView | MajorityView | SlotsView;

function without<T extends object, K extends keyof T>(
  value: T,
  ...keys: K[]
): Omit<T, K> {
  const copy = { ...value };
  for (const key of keys) delete copy[key];
  return copy;
}

export function viewGame(state: AnyGameState, viewerId: number): GameViewState {
  switch (state.game) {
    case "roulette":
      return without(state, "actionIds");
    case "blackjack": {
      const { dealer, ...view } = state;
      const holeHidden = state.phase === "playing";
      return {
        ...without(view, "actionIds", "deck"),
        dealer: holeHidden ? dealer.slice(0, 1) : dealer,
        holeHidden,
      };
    }
    case "majority": {
      const mine = state.entries.find((entry) => entry.playerId === viewerId) ?? null;
      const revealed = state.phase === "result";
      return {
        ...without(state, "actionIds", "entries"),
        entries: state.entries.map((entry) => ({
          playerId: entry.playerId,
          name: entry.name,
          amount: entry.amount,
          ...(revealed || entry.playerId === viewerId ? { side: entry.side } : {}),
        })),
        mySide: mine?.side ?? null,
      };
    }
    case "slots":
      return without(state, "actionIds");
  }
}

export function isTerminalPhase(state: BaseState): boolean {
  return state.phase === "result" || state.phase === "cancelled";
}

export { GAME_IDS, GAMES, GAME_LIST } from "./types";
export type { GameId, GameMeta, GamePhase } from "./types";
