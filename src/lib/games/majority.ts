import { BaseState, GameError, Rng, validateBet } from "./types";

export type MajoritySide = "A" | "B";

export interface MajorityPrompt {
  id: string;
  question: string;
  optionA: string;
  optionB: string;
}

export const MAJORITY_PROMPTS: MajorityPrompt[] = [
  { id: "pizza", question: "Pineapple on pizza?", optionA: "Absolutely", optionB: "Never" },
  { id: "toilet", question: "Toilet paper hangs…", optionA: "Over the top", optionB: "Under, like a goblin" },
  { id: "cereal", question: "Cereal before milk, or milk before cereal?", optionA: "Cereal first", optionB: "Milk first" },
  { id: "time", question: "Wake up early or snooze five more times?", optionA: "Early bird", optionB: "Snooze button" },
  { id: "sandwich", question: "Is a hot dog a sandwich?", optionA: "It counts", optionB: "Not a chance" },
  { id: "movies", question: "Cinema snacks: sweet or salty?", optionA: "Sweet", optionB: "Salty" },
  { id: "shower", question: "Best thinking spot?", optionA: "Shower", optionB: "Bed at 2am" },
  { id: "voice", question: "Which is more embarrassing?", optionA: "Texting the wrong chat", optionB: "Waving at a stranger" },
  { id: "pets", question: "Who would win a staring contest?", optionA: "Cat", optionB: "Dog" },
  { id: "fries", question: "Fries in a milkshake?", optionA: "Surprisingly good", optionB: "Crime against food" },
  { id: "party", question: "Arrive at the party…", optionA: "First and proud", optionB: "Fashionably late" },
  { id: "music", question: "The aux cord goes to…", optionA: "The person with taste", optionB: "Whoever grabs it first" },
  { id: "mornings", question: "Alarm sound of choice?", optionA: "Gentle sunrise", optionB: "Air-raid siren" },
  { id: "gifts", question: "Better gift?", optionA: "Thoughtful and tiny", optionB: "Expensive and random" },
  { id: "holiday", question: "Best holiday vibe?", optionA: "Beach and nothing to do", optionB: "Snow and cocoa" },
  { id: "weather", question: "Rain or wind?", optionA: "Rain, curly hair be darned", optionB: "Wind, hold onto your hat" },
];

export interface MajorityEntry {
  playerId: number;
  name: string;
  side: MajoritySide;
  amount: number;
}

export interface MajorityResult {
  counts: { A: number; B: number };
  winner: MajoritySide | null;
  tie: boolean;
}

export interface MajorityState extends BaseState {
  game: "majority";
  phase: "betting" | "result" | "cancelled";
  prompt: MajorityPrompt;
  entries: MajorityEntry[];
  result: MajorityResult | null;
}

export function createMajority(
  now: number,
  turnMs: number | null,
  rng: Rng,
): MajorityState {
  const prompt = MAJORITY_PROMPTS[rng(MAJORITY_PROMPTS.length)];
  return {
    game: "majority",
    phase: "betting",
    endsAt: turnMs === null ? null : now + turnMs,
    turnMs,
    payouts: {},
    actionIds: [],
    prompt,
    entries: [],
    result: null,
  };
}

export function placeMajorityBet(
  state: MajorityState,
  player: { id: number; name: string },
  side: string,
  amount: number,
): MajorityState {
  if (state.phase !== "betting") {
    throw new GameError("ROUND_CLOSED", "Voting is closed for this question.");
  }
  if (side !== "A" && side !== "B") {
    throw new GameError("BAD_OPTION", "Pick one of the two sides.");
  }
  validateBet(amount);
  if (state.entries.some((entry) => entry.playerId === player.id)) {
    throw new GameError("ALREADY_BET", "You already locked in your answer.");
  }
  return {
    ...state,
    entries: [
      ...state.entries,
      { playerId: player.id, name: player.name, side, amount },
    ],
  };
}

export function revealMajority(state: MajorityState): MajorityState {
  if (state.phase !== "betting") return state;
  const counts = { A: 0, B: 0 };
  for (const entry of state.entries) counts[entry.side] += 1;
  const tie = counts.A === counts.B;
  const winner: MajoritySide | null = tie ? null : counts.A > counts.B ? "A" : "B";
  const payouts: Record<string, number> = {};
  for (const entry of state.entries) {
    if (tie) {
      payouts[String(entry.playerId)] = entry.amount;
    } else if (entry.side === winner) {
      payouts[String(entry.playerId)] = entry.amount * 2;
    } else {
      payouts[String(entry.playerId)] = 0;
    }
  }
  return {
    ...state,
    phase: "result",
    endsAt: null,
    result: { counts, winner, tie },
    payouts,
  };
}

export function advanceMajority(state: MajorityState, now: number): MajorityState {
  if (state.phase !== "betting") return state;
  if (state.turnMs === null || state.endsAt === null || now < state.endsAt) return state;
  if (state.entries.length === 0) {
    return { ...state, phase: "cancelled", endsAt: null };
  }
  return revealMajority(state);
}
