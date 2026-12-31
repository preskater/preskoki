import {
  BaseState,
  GameError,
  Rng,
  validateBet,
} from "./types";

export const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"] as const;
export const SUITS = ["♠", "♥", "♦", "♣"] as const;

export type Rank = (typeof RANKS)[number];
export type Suit = (typeof SUITS)[number];

export interface Card {
  rank: Rank;
  suit: Suit;
}

export type BlackjackStatus = "waiting" | "playing" | "stood" | "bust" | "blackjack" | "done";
export type BlackjackOutcome = "win" | "lose" | "push" | "blackjack";

export interface BlackjackPlayer {
  playerId: number;
  name: string;
  bet: number;
  cards: Card[];
  status: BlackjackStatus;
  doubled: boolean;
  outcome: BlackjackOutcome | null;
  payout: number | null;
}

export interface BlackjackState extends BaseState {
  game: "blackjack";
  phase: "betting" | "playing" | "result" | "cancelled";
  deck: Card[];
  dealer: Card[];
  players: BlackjackPlayer[];
  currentPlayerId: number | null;
}

export const MAX_SEATS = 6;

export function cardValue(rank: Rank): number {
  if (rank === "A") return 11;
  if (rank === "J" || rank === "Q" || rank === "K") return 10;
  return Number(rank);
}

export function handTotal(cards: Card[]): { total: number; soft: boolean } {
  let total = 0;
  let aces = 0;
  for (const card of cards) {
    total += cardValue(card.rank);
    if (card.rank === "A") aces += 1;
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return { total, soft: aces > 0 };
}

export function isNatural(cards: Card[]): boolean {
  return cards.length === 2 && handTotal(cards).total === 21;
}

function buildDeck(decks: number, rng: Rng): Card[] {
  const cards: Card[] = [];
  for (let d = 0; d < decks; d += 1) {
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        cards.push({ rank, suit });
      }
    }
  }
  for (let i = cards.length - 1; i > 0; i -= 1) {
    const j = rng(i + 1);
    const temp = cards[i];
    cards[i] = cards[j];
    cards[j] = temp;
  }
  return cards;
}

function draw(deck: Card[]): { card: Card; deck: Card[] } {
  if (deck.length === 0) {
    throw new GameError("DECK_EMPTY", "The shoe ran dry. Start a fresh round.");
  }
  const [card, ...rest] = deck;
  return { card, deck: rest };
}

export function createBlackjack(now: number, turnMs: number | null): BlackjackState {
  return {
    game: "blackjack",
    phase: "betting",
    endsAt: turnMs === null ? null : now + turnMs,
    turnMs,
    payouts: {},
    actionIds: [],
    deck: [],
    dealer: [],
    players: [],
    currentPlayerId: null,
  };
}

export function placeBlackjackBet(
  state: BlackjackState,
  player: { id: number; name: string },
  amount: number,
): BlackjackState {
  if (state.phase !== "betting") {
    throw new GameError("ROUND_CLOSED", "Betting is closed for this hand.");
  }
  validateBet(amount);
  if (state.players.some((seat) => seat.playerId === player.id)) {
    throw new GameError("ALREADY_BET", "Your bet is already on the table.");
  }
  if (state.players.length >= MAX_SEATS) {
    throw new GameError("TABLE_FULL", "This table is full for the next hand.");
  }
  return {
    ...state,
    players: [
      ...state.players,
      {
        playerId: player.id,
        name: player.name,
        bet: amount,
        cards: [],
        status: "waiting",
        doubled: false,
        outcome: null,
        payout: null,
      },
    ],
  };
}

export function startBlackjack(
  state: BlackjackState,
  now: number,
  rng: Rng,
): BlackjackState {
  if (state.phase !== "betting") return state;
  if (state.players.length === 0) {
    throw new GameError("NO_BETS", "Someone needs to place a bet first.");
  }

  let deck = buildDeck(2, rng);
  const players: BlackjackPlayer[] = state.players.map((player) => {
    const first = draw(deck);
    deck = first.deck;
    const second = draw(deck);
    deck = second.deck;
    const cards = [first.card, second.card];
    return {
      ...player,
      cards,
      status: isNatural(cards) ? "blackjack" : "playing",
      outcome: null,
      payout: null,
    };
  });

  const dealer: Card[] = [];
  for (let i = 0; i < 2; i += 1) {
    const next = draw(deck);
    dealer.push(next.card);
    deck = next.deck;
  }

  const next: BlackjackState = {
    ...state,
    phase: "playing",
    deck,
    dealer,
    players,
    currentPlayerId: null,
    endsAt: null,
  };

  if (isNatural(dealer) || !players.some((player) => player.status === "playing")) {
    return resolveBlackjack(next);
  }

  const first = players.find((player) => player.status === "playing");
  return {
    ...next,
    currentPlayerId: first?.playerId ?? null,
    endsAt: state.turnMs === null ? null : now + state.turnMs,
  };
}

function nextSeat(
  state: BlackjackState,
  now: number,
): BlackjackState {
  const currentIndex = state.players.findIndex((p) => p.playerId === state.currentPlayerId);
  const nextPlayer = state.players
    .slice(currentIndex + 1)
    .find((player) => player.status === "playing");

  if (!nextPlayer) {
    return resolveBlackjack(state);
  }
  return {
    ...state,
    currentPlayerId: nextPlayer.playerId,
    endsAt: state.turnMs === null ? null : now + state.turnMs,
  };
}

function updateSeat(
  state: BlackjackState,
  playerId: number,
  update: (player: BlackjackPlayer) => BlackjackPlayer,
): BlackjackState {
  return {
    ...state,
    players: state.players.map((player) =>
      player.playerId === playerId ? update(player) : player,
    ),
  };
}

export function currentBlackjackPlayer(state: BlackjackState): BlackjackPlayer | null {
  return state.players.find((player) => player.playerId === state.currentPlayerId) ?? null;
}

export function canDoubleBlackjack(state: BlackjackState, playerId: number): boolean {
  if (state.phase !== "playing" || state.currentPlayerId !== playerId) return false;
  const player = state.players.find((seat) => seat.playerId === playerId);
  return Boolean(player && player.cards.length === 2 && !player.doubled);
}

export type BlackjackAction = "hit" | "stand" | "double";

export function actBlackjack(
  state: BlackjackState,
  playerId: number,
  action: BlackjackAction,
  now: number,
): BlackjackState {
  if (state.phase !== "playing") {
    throw new GameError("ROUND_CLOSED", "This hand is already over.");
  }
  if (state.currentPlayerId !== playerId) {
    throw new GameError("NOT_YOUR_TURN", "Hold your horses — it is not your turn.");
  }
  const player = state.players.find((seat) => seat.playerId === playerId);
  if (!player) throw new GameError("NOT_SEATED", "You are not playing this hand.");
  if (action === "double" && !canDoubleBlackjack(state, playerId)) {
    throw new GameError("CANNOT_DOUBLE", "Doubling is only available on your first two cards.");
  }

  if (action === "stand") {
    const stood = updateSeat(state, playerId, (seat) => ({ ...seat, status: "stood" }));
    return nextSeat(stood, now);
  }

  const drawn = draw(state.deck);
  const nextDeck = drawn.deck;
  let nextState = updateSeat(state, playerId, (seat) => {
    const cards = [...seat.cards, drawn.card];
    const total = handTotal(cards).total;
    if (action === "double") {
      return {
        ...seat,
        cards,
        bet: seat.bet * 2,
        doubled: true,
        status: total > 21 ? "bust" : "stood",
      };
    }
    if (total > 21) return { ...seat, cards, status: "bust" };
    if (total === 21) return { ...seat, cards, status: "stood" };
    return { ...seat, cards };
  });

  const updated = nextState.players.find((seat) => seat.playerId === playerId);
  if (action === "hit" && updated?.status === "playing") {
    return {
      ...nextState,
      deck: nextDeck,
      endsAt: state.turnMs === null ? null : now + state.turnMs,
    };
  }

  nextState = { ...nextState, deck: nextDeck };
  return nextSeat(nextState, now);
}

export function resolveBlackjack(state: BlackjackState): BlackjackState {
  let dealer = [...state.dealer];
  let deck = [...state.deck];
  const dealerAlreadyNatural = isNatural(dealer);

  if (!dealerAlreadyNatural) {
    while (handTotal(dealer).total < 17) {
      const next = draw(deck);
      dealer = [...dealer, next.card];
      deck = next.deck;
    }
  }

  const dealerTotal = handTotal(dealer).total;
  const dealerBust = dealerTotal > 21;
  const dealerNatural = dealerAlreadyNatural;
  const payouts: Record<string, number> = {};

  const players = state.players.map((player) => {
    if (player.status === "bust") {
      return { ...player, outcome: "lose" as const, payout: 0 };
    }

    const playerTotal = handTotal(player.cards).total;
    const natural = isNatural(player.cards);

    if (natural) {
      if (dealerNatural) {
        payouts[String(player.playerId)] = player.bet;
        return { ...player, outcome: "push" as const, payout: player.bet };
      }
      const payout = Math.floor((player.bet * 3) / 2);
      payouts[String(player.playerId)] = payout;
      return { ...player, outcome: "blackjack" as const, payout };
    }

    if (dealerNatural) {
      return { ...player, outcome: "lose" as const, payout: 0 };
    }

    if (dealerBust || playerTotal > dealerTotal) {
      payouts[String(player.playerId)] = player.bet * 2;
      return { ...player, outcome: "win" as const, payout: player.bet * 2 };
    }
    if (playerTotal === dealerTotal) {
      payouts[String(player.playerId)] = player.bet;
      return { ...player, outcome: "push" as const, payout: player.bet };
    }
    return { ...player, outcome: "lose" as const, payout: 0 };
  });

  return {
    ...state,
    phase: "result",
    endsAt: null,
    deck,
    dealer,
    players,
    currentPlayerId: null,
    payouts,
  };
}

export function advanceBlackjack(
  state: BlackjackState,
  now: number,
  rng: Rng,
): BlackjackState {
  if (state.phase === "betting") {
    if (state.turnMs === null || state.endsAt === null || now < state.endsAt) return state;
    if (state.players.length === 0) {
      return { ...state, phase: "cancelled", endsAt: null };
    }
    return startBlackjack(state, now, rng);
  }

  if (state.phase !== "playing") return state;
  let current = state;
  let guard = 0;
  while (
    current.phase === "playing" &&
    current.turnMs !== null &&
    current.endsAt !== null &&
    now >= current.endsAt &&
    guard < 12
  ) {
    guard += 1;
    if (current.currentPlayerId === null) break;
    const stood = updateSeat(current, current.currentPlayerId, (seat) => ({
      ...seat,
      status: "stood",
    }));
    current = nextSeat(stood, now);
  }
  return current;
}
