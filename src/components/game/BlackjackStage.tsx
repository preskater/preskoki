"use client";

import { useState } from "react";
import type { BlackjackView } from "@/lib/games";
import { handTotal } from "@/lib/games/blackjack";
import * as m from "motion/react-m";
import { Button } from "@ui-sdk/react/button";
import { Countdown } from "@/components/Countdown";
import { ChipPicker } from "@/components/game/ChipPicker";
import { PlayingCard } from "@/components/game/PlayingCard";
import { springBouncy } from "@/lib/motion-tokens";
import type { StageBaseProps } from "@/components/game/shared";

const OUTCOME_LABEL = {
  win: "Win!",
  lose: "Lost",
  push: "Push",
  blackjack: "Blackjack!",
} as const;

export function BlackjackStage({
  state,
  me,
  isHost,
  act,
  busy,
}: StageBaseProps & { state: BlackjackView }) {
  const [chip, setChip] = useState(20);
  const mySeat = state.players.find((player) => player.playerId === me.id);
  const current = state.players.find(
    (player) => player.playerId === state.currentPlayerId,
  );
  const betting = state.phase === "betting";
  const playing = state.phase === "playing";
  const result = state.phase === "result";
  const dealerTotal = state.dealer.length > 0 ? handTotal(state.dealer).total : null;
  const canDouble =
    Boolean(mySeat) &&
    current?.playerId === me.id &&
    mySeat?.cards.length === 2 &&
    !mySeat.doubled &&
    me.chips >= (mySeat?.bet ?? 0);

  return (
    <section className="panel stage">
      <div className="stage-head">
        <div>
          <h2 className="stage-title">
            <span className="emoji" aria-hidden="true">
              🃏
            </span>
            Blackjack
          </h2>
          <p className="stage-sub">
            {betting
              ? "Put in a bet. Closest to 21 without going over wins."
              : playing
                ? current
                  ? `${current.playerId === me.id ? "Your" : `${current.name}'s`} turn — hit or stand.`
                  : "Dealing…"
                : result
                  ? "Dealer has played. Count the damage."
                  : "No bets this hand — the cards stay in the shoe."}
          </p>
        </div>
        {betting || (playing && state.turnMs !== null) ? (
          <Countdown
            endsAt={state.endsAt}
            label={playing ? "Turn ends in" : "Dealing in"}
          />
        ) : null}
      </div>

      <div className="blackjack-layout">
        <div className="dealer-zone">
          <div className="zone-label">
            <span>Dealer</span>
            {result && dealerTotal !== null ? (
              <span>{dealerTotal > 21 ? "BUST!" : `${dealerTotal}`}</span>
            ) : null}
          </div>
          {state.dealer.length > 0 ? (
            <div className="hand">
              {state.dealer.map((card, index) =>
                state.holeHidden && index === 1 ? (
                  <PlayingCard key="hidden" hidden index={index} />
                ) : (
                  <PlayingCard
                    key={`${card.rank}${card.suit}-${index}`}
                    card={card}
                    index={index}
                  />
                ),
              )}
              {state.holeHidden ? <PlayingCard hidden index={1} /> : null}
            </div>
          ) : (
            <div className="hand">
              <span style={{ opacity: 0.7, fontWeight: 700 }}>
                Dealer waits for bets…
              </span>
            </div>
          )}
          <div className="dealer-total">
            {dealerTotal === null
              ? "No cards yet"
              : state.holeHidden
                ? `Showing ${dealerTotal}`
                : dealerTotal > 21
                  ? `Bust with ${dealerTotal}`
                  : `Total ${dealerTotal}`}
          </div>
        </div>

        <div>
          {betting ? (
            <div className="poll-controls" style={{ marginTop: 0 }}>
              {!mySeat ? (
                <>
                  <ChipPicker
                    value={chip}
                    onChange={setChip}
                    balance={me.chips}
                    disabled={busy}
                    label="Your bet"
                  />
                  <Button
                    className="btn btn-primary"
                    onClick={() => act({ type: "bet", amount: chip })}
                    disabled={busy || chip > me.chips}
                  >
                    Place {chip} Preskoins
                  </Button>
                </>
              ) : (
                <div className="locked-card">
                  <strong>You&apos;re in for {mySeat.bet} Preskoins</strong>
                  <p>Bet locked. Wait for the deal — no changing your mind now.</p>
                </div>
              )}

              {isHost ? (
                <div className="game-controls" style={{ marginTop: 4 }}>
                  <p>
                    {state.players.length === 0
                      ? "The dealer needs at least one bet."
                      : `${state.players.length} seat${state.players.length === 1 ? "" : "s"} ready.`}
                  </p>
                  <Button
                    className="btn btn-mint"
                    onClick={() => act({ type: "deal" })}
                    disabled={busy || state.players.length === 0}
                  >
                    {busy ? "Dealing…" : "Deal the cards 🃏"}
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="seat-grid" style={{ marginTop: state.players.length > 0 ? 12 : 0 }}>
            {state.players.map((seat) => {
              const total = seat.cards.length > 0 ? handTotal(seat.cards).total : null;
              const active = playing && state.currentPlayerId === seat.playerId;
              return (
                <div
                  key={seat.playerId}
                  className={`seat${active ? " active" : ""}${
                    seat.status === "bust" ? " bust" : ""
                  }${seat.outcome === "win" || seat.outcome === "blackjack" ? " win" : ""}`}
                >
                  <div className="seat-head">
                    <span className="seat-name">
                      {seat.playerId === me.id ? "You" : seat.name}
                    </span>
                    {seat.doubled ? <span className="pill">Doubled</span> : null}
                    {!betting ? (
                      <span className="seat-total">
                        {total !== null ? `${total} points` : ""}
                      </span>
                    ) : null}
                    <span className="seat-bet">{seat.bet} 🪙</span>
                  </div>

                  {!betting && seat.cards.length > 0 ? (
                    <div className="hand">
                      {seat.cards.map((card, index) => (
                        <PlayingCard
                          key={`${card.rank}${card.suit}-${index}`}
                          card={card}
                          small
                          index={index}
                        />
                      ))}
                    </div>
                  ) : null}

                  <div className="seat-foot">
                    {betting ? (
                      <span className="seat-hint">Bet is down</span>
                    ) : seat.outcome ? (
                      <m.span
                        className={`outcome ${seat.outcome}`}
                        initial={{ opacity: 0, scale: 0.7, rotate: -4 }}
                        animate={{ opacity: 1, scale: 1, rotate: 0 }}
                        transition={springBouncy}
                      >
                        {OUTCOME_LABEL[seat.outcome]}
                        {seat.outcome === "win" || seat.outcome === "blackjack"
                          ? ` +${seat.payout ?? 0}`
                          : seat.outcome === "push"
                            ? ` · ${seat.payout ?? 0} back`
                            : ""}
                      </m.span>
                    ) : active ? (
                      <span className="seat-hint">Playing now…</span>
                    ) : seat.status === "bust" ? (
                      <span className="seat-hint">Bust</span>
                    ) : seat.status === "stood" ? (
                      <span className="seat-hint">Standing</span>
                    ) : seat.status === "blackjack" ? (
                      <span className="seat-hint">Natural 21!</span>
                    ) : (
                      <span className="seat-hint">Waiting for the turn</span>
                    )}
                  </div>

                  {active && seat.playerId === me.id ? (
                    <div className="action-row">
                      <Button
                        className="btn btn-primary btn-sm"
                        onClick={() => act({ type: "hit" })}
                        disabled={busy}
                      >
                        Hit
                      </Button>
                      <Button
                        className="btn btn-secondary btn-sm"
                        onClick={() => act({ type: "stand" })}
                        disabled={busy}
                      >
                        Stand
                      </Button>
                      <Button
                        className="btn btn-mint btn-sm"
                        onClick={() => act({ type: "double" })}
                        disabled={busy || !canDouble}
                      >
                        Double
                      </Button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          {state.phase === "cancelled" ? (
            <div className="round-banner neutral" style={{ marginTop: 14 }}>
              <p>Nobody bet before the dealer&apos;s patience ran out.</p>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
