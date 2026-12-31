import { describe, expect, it } from "vitest";
import {
  BlackjackState,
  actBlackjack,
  advanceBlackjack,
  canDoubleBlackjack,
  handTotal,
  placeBlackjackBet,
  resolveBlackjack,
  startBlackjack,
} from "./blackjack";
import { viewGame } from "./index";
import {
  advanceMajority,
  createMajority,
  placeMajorityBet,
  revealMajority,
} from "./majority";
import {
  advanceRoulette,
  createRoulette,
  placeRouletteBet,
  resolveRoulette,
  rouletteColor,
} from "./roulette";
import { createSlots, slotsMultiplier, spinSlots } from "./slots";
import { GameError, Rng, validateBet } from "./types";

function seeded(seed: number): Rng {
  let value = seed >>> 0;
  return (max) => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value % max;
  };
}

describe("roulette", () => {
  it("pays colour bets even money and zero 35:1", () => {
    const state = placeRouletteBet(
      placeRouletteBet(
        createRoulette(0, 30_000),
        { id: 1, name: "Ada" },
        "red",
        20,
      ),
      { id: 2, name: "Bo" },
      "green",
      10,
    );
    const red = resolveRoulette(state, 1_000, () => 1);
    expect(red.result?.number).toBe(1);
    expect(red.result?.color).toBe("red");
    expect(red.payouts).toEqual({ "1": 40, "2": 0 });

    const zero = resolveRoulette(state, 1_000, () => 0);
    expect(zero.result?.color).toBe("green");
    expect(zero.payouts).toEqual({ "1": 0, "2": 360 });
  });

  it("classifies colours correctly", () => {
    expect(rouletteColor(0)).toBe("green");
    expect(rouletteColor(32)).toBe("red");
    expect(rouletteColor(2)).toBe("black");
  });

  it("resolves when its timer runs out and cancels an empty table", () => {
    const withBet = placeRouletteBet(
      createRoulette(0, 30_000),
      { id: 1, name: "Ada" },
      "black",
      10,
    );
    const spun = advanceRoulette(withBet, 30_001, () => 0);
    expect(spun.phase).toBe("result");
    expect(spun.payouts).toEqual({ "1": 0 });

    const empty = advanceRoulette(createRoulette(0, 30_000), 30_001, () => 0);
    expect(empty.phase).toBe("cancelled");
  });

  it("rejects double bets and bad amounts", () => {
    const already = placeRouletteBet(
      createRoulette(0, null),
      { id: 1, name: "Ada" },
      "red",
      10,
    );
    expect(() =>
      placeRouletteBet(already, { id: 1, name: "Ada" }, "black", 10),
    ).toThrow(GameError);
    expect(() => validateBet(0)).toThrow(GameError);
    expect(() => validateBet(501)).toThrow(GameError);
  });
});

describe("blackjack", () => {
  const card = (rank: string, suit = "♠") =>
    ({ rank, suit }) as BlackjackState["dealer"][number];

  function table(overrides: Partial<BlackjackState>): BlackjackState {
    return {
      game: "blackjack",
      phase: "playing",
      endsAt: null,
      turnMs: null,
      payouts: {},
      actionIds: [],
      deck: [],
      dealer: [card("10"), card("7")],
      players: [
        {
          playerId: 1,
          name: "Ada",
          bet: 20,
          cards: [card("10"), card("9")],
          status: "playing",
          doubled: false,
          outcome: null,
          payout: null,
        },
      ],
      currentPlayerId: 1,
      ...overrides,
    };
  }

  it("counts soft hands", () => {
    expect(handTotal([card("A"), card("9")])).toEqual({ total: 20, soft: true });
    expect(handTotal([card("A"), card("9"), card("5")])).toEqual({
      total: 15,
      soft: false,
    });
  });

  it("pays a winning hand 1:1", () => {
    const state = resolveBlackjack(table({}));
    expect(state.players[0].outcome).toBe("win");
    expect(state.players[0].payout).toBe(40);
    expect(state.payouts).toEqual({ "1": 40 });
  });

  it("dealer draws to 17 and busts", () => {
    const state = actBlackjack(
      table({ deck: [card("10")], dealer: [card("10"), card("6")] }),
      1,
      "stand",
      100,
    );
    expect(handTotal(state.dealer).total).toBe(26);
    expect(state.players[0].outcome).toBe("win");
  });

  it("pushes equal totals and returns the stake", () => {
    const state = resolveBlackjack(
      table({ dealer: [card("10"), card("7")], players: [
        {
          playerId: 1,
          name: "Ada",
          bet: 20,
          cards: [card("10"), card("7")],
          status: "stood",
          doubled: false,
          outcome: null,
          payout: null,
        },
      ] }),
    );
    expect(state.players[0].outcome).toBe("push");
    expect(state.players[0].payout).toBe(20);
  });

  it("pays natural blackjack 3:2 and pushes against dealer natural", () => {
    const natural = table({
      dealer: [card("10"), card("8")],
      players: [
        {
          playerId: 1,
          name: "Ada",
          bet: 20,
          cards: [card("A"), card("K")],
          status: "blackjack",
          doubled: false,
          outcome: null,
          payout: null,
        },
      ],
    });
    const won = resolveBlackjack(natural);
    expect(won.players[0].outcome).toBe("blackjack");
    expect(won.players[0].payout).toBe(30);

    const dealerNatural = resolveBlackjack({
      ...natural,
      dealer: [card("A"), card("Q")],
    });
    expect(dealerNatural.players[0].outcome).toBe("push");
    expect(dealerNatural.players[0].payout).toBe(20);
  });

  it("doubles the stake and draws exactly one card", () => {
    const state = table({
      deck: [card("10"), card("2")],
      dealer: [card("10"), card("7")],
      players: [
        {
          playerId: 1,
          name: "Ada",
          bet: 20,
          cards: [card("5"), card("6")],
          status: "playing",
          doubled: false,
          outcome: null,
          payout: null,
        },
      ],
    });
    expect(canDoubleBlackjack(state, 1)).toBe(true);
    const next = actBlackjack(state, 1, "double", 0);
    expect(next.players[0].bet).toBe(40);
    expect(next.players[0].cards).toHaveLength(3);
    expect(next.players[0].outcome).toBe("win");
    expect(next.payouts).toEqual({ "1": 80 });
  });

  it("deals two cards to every player and the dealer", () => {
    let state: BlackjackState = {
      ...table({ dealer: [], players: [], currentPlayerId: null, phase: "betting", turnMs: 30_000 }),
    };
    state = placeBlackjackBet(state, { id: 1, name: "Ada" }, 10);
    state = placeBlackjackBet(state, { id: 2, name: "Bo" }, 20);
    const dealt = startBlackjack(state, 0, seeded(42));
    expect(dealt.players.every((p) => p.cards.length === 2)).toBe(true);
    expect(dealt.dealer.length).toBeGreaterThanOrEqual(2);
    expect(dealt.deck.length).toBeLessThan(104);
  });

  it("auto-stands a player whose turn timer runs out", () => {
    const twoSeats = table({
      turnMs: 30_000,
      endsAt: 1_000,
      currentPlayerId: 1,
      players: [
        {
          playerId: 1,
          name: "Ada",
          bet: 20,
          cards: [card("10"), card("9")],
          status: "playing",
          doubled: false,
          outcome: null,
          payout: null,
        },
        {
          playerId: 2,
          name: "Bo",
          bet: 20,
          cards: [card("10"), card("8")],
          status: "playing",
          doubled: false,
          outcome: null,
          payout: null,
        },
      ],
    });
    const next = advanceBlackjack(twoSeats, 31_000, seeded(1));
    expect(next.players[0].status).toBe("stood");
    expect(next.currentPlayerId).toBe(2);
    expect(next.endsAt).toBe(61_000);
    expect(next.phase).toBe("playing");

    const finished = advanceBlackjack({ ...next, endsAt: 61_001 }, 62_000, seeded(1));
    expect(finished.phase).toBe("result");
    expect(finished.players[1].status).toBe("stood");
  });

  it("hides the dealer hole card while the player is acting", () => {
    const hidden = viewGame(table({}), 1);
    expect(hidden.game).toBe("blackjack");
    if (hidden.game === "blackjack") {
      expect(hidden.holeHidden).toBe(true);
      expect(hidden.dealer).toHaveLength(1);
      expect("deck" in hidden).toBe(false);
    }
  });
});

describe("slots", () => {
  it("scores triple and double-cherry hits", () => {
    expect(slotsMultiplier(["seven", "seven", "seven"])).toBe(25);
    expect(slotsMultiplier(["diamond", "diamond", "diamond"])).toBe(50);
    expect(slotsMultiplier(["cherry", "lemon", "cherry"])).toBe(2);
    expect(slotsMultiplier(["cherry", "cherry", "cherry"])).toBe(8);
    expect(slotsMultiplier(["lemon", "bell", "seven"])).toBe(0);
  });

  it("spins three reels and records the payout", () => {
    const state = spinSlots(createSlots(), 1, 20, 500, seeded(3));
    expect(state.lastSpin?.reels).toHaveLength(3);
    expect(state.lastSpin?.payout).toBe((state.lastSpin?.multiplier ?? 0) * 20);
    expect(state.spins).toBe(1);
  });
});

describe("majority rules", () => {
  it("pays the winning side and refunds a tie", () => {
    let state = createMajority(0, 30_000, seeded(5));
    state = placeMajorityBet(state, { id: 1, name: "Ada" }, "A", 10);
    state = placeMajorityBet(state, { id: 2, name: "Bo" }, "A", 20);
    state = placeMajorityBet(state, { id: 3, name: "Cy" }, "B", 30);
    const revealed = revealMajority(state);
    expect(revealed.result).toEqual({
      counts: { A: 2, B: 1 },
      winner: "A",
      tie: false,
    });
    expect(revealed.payouts).toEqual({ "1": 20, "2": 40, "3": 0 });

    let tie = createMajority(0, 30_000, seeded(5));
    tie = placeMajorityBet(tie, { id: 1, name: "Ada" }, "A", 10);
    tie = placeMajorityBet(tie, { id: 2, name: "Bo" }, "B", 20);
    const tied = revealMajority(tie);
    expect(tied.result?.tie).toBe(true);
    expect(tied.payouts).toEqual({ "1": 10, "2": 20 });
  });

  it("reveals at the deadline and cancels without votes", () => {
    let state = createMajority(0, 30_000, seeded(5));
    state = placeMajorityBet(state, { id: 1, name: "Ada" }, "A", 10);
    const revealed = advanceMajority(state, 30_001);
    expect(revealed.phase).toBe("result");
    expect(revealed.payouts).toEqual({ "1": 20 });

    const empty = advanceMajority(createMajority(0, 30_000, seeded(5)), 30_001);
    expect(empty.phase).toBe("cancelled");
  });

  it("keeps other players' votes hidden until the reveal", () => {
    let state = createMajority(0, null, seeded(5));
    state = placeMajorityBet(state, { id: 1, name: "Ada" }, "A", 10);
    state = placeMajorityBet(state, { id: 2, name: "Bo" }, "B", 20);

    const view = viewGame(state, 1);
    expect(view.game).toBe("majority");
    if (view.game === "majority") {
      expect(view.mySide).toBe("A");
      expect(view.entries.find((e) => e.playerId === 1)?.side).toBe("A");
      expect(view.entries.find((e) => e.playerId === 2)?.side).toBeUndefined();
      expect(view.result).toBeNull();
    }
  });
});
