"use client";

import { useState } from "react";
import type { RouletteView } from "@/lib/games";
import {
  ROULETTE_OPTIONS,
  rouletteOptionLabel,
} from "@/lib/games/roulette";
import { Button } from "@ui-sdk/react/button";
import { Countdown } from "@/components/Countdown";
import { ChipPicker } from "@/components/game/ChipPicker";
import type { StageBaseProps } from "@/components/game/shared";

export function RouletteStage({
  state,
  me,
  isHost,
  act,
  busy,
}: StageBaseProps & { state: RouletteView }) {
  const [chip, setChip] = useState(20);
  const myBet = state.bets.find((bet) => bet.playerId === me.id);
  const betting = state.phase === "betting";
  const canBet = betting && !myBet && !busy;
  const canAfford = chip <= me.chips;
  const myPayout = myBet ? state.payouts[String(me.id)] ?? 0 : null;
  const canSpin = betting && isHost && !busy && state.bets.length > 0;
  const result = state.result;

  return (
    <section className="panel stage">
      <div className="stage-head">
        <div>
          <h2 className="stage-title">
            <span className="emoji" aria-hidden="true">
              🎡
            </span>
            Red or Black
          </h2>
          <p className="stage-sub">
            {betting
              ? "Back a spot, then the host lets the wheel decide."
              : result
                ? "The wheel has spoken."
                : "Nobody placed a bet — this spin took a nap."}
          </p>
        </div>
        {betting ? <Countdown endsAt={state.endsAt} /> : null}
      </div>

      <div className="roulette-layout">
        <div className="wheel-wrap">
          <div
            key={result?.spinAt ?? "idle"}
            className="wheel"
            data-color={result?.color ?? "idle"}
            data-spinning={result ? "true" : "false"}
          >
            <div className="wheel-inner">
              <span className="wheel-number">{result ? result.number : "?"}</span>
            </div>
          </div>
          <p className="wheel-caption">
            {result
              ? `${result.color.toUpperCase()} ${result.number} · ${result.winning
                  .map((option) => rouletteOptionLabel(option))
                  .join(" · ")}`
              : "37 pockets. One tiny ball. No real money."}
          </p>
        </div>

        <div>
          {betting ? (
            <>
              {!myBet ? (
                <>
                  <ChipPicker
                    value={chip}
                    onChange={setChip}
                    balance={me.chips}
                    disabled={busy}
                  />
                  <div className="option-grid" style={{ marginTop: 12 }}>
                    {ROULETTE_OPTIONS.map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        className="option-btn"
                        disabled={!canBet || !canAfford}
                        onClick={() =>
                          act({ type: "bet", option: option.id, amount: chip })
                        }
                      >
                        <span className="option-emoji" aria-hidden="true">
                          {option.emoji}
                        </span>
                        <span className="option-text">
                          <strong>{option.label}</strong>
                          <small>pays {option.pays}</small>
                        </span>
                      </button>
                    ))}
                  </div>
                  <p className="form-hint" style={{ marginTop: 10 }}>
                    Tap a spot to put {chip} Preskoins on it. One bet per spin.
                  </p>
                </>
              ) : (
                <div className="locked-card">
                  <strong>
                    You&apos;re on {rouletteOptionLabel(myBet.option)} for{" "}
                    {myBet.amount} Preskoins
                  </strong>
                  <p>Bet locked. Hold tight for the spin — or wiggle your thumbs.</p>
                </div>
              )}
            </>
          ) : null}

          {betting && isHost ? (
            <div className="game-controls">
              <p>
                {state.bets.length === 0
                  ? "The wheel needs at least one brave bet."
                  : `${state.bets.length} bet${state.bets.length === 1 ? "" : "s"} on the mat.`}
              </p>
              <Button
                className="btn btn-primary"
                onClick={() => act({ type: "spin" })}
                disabled={!canSpin}
              >
                {busy ? "Spinning…" : "Spin the wheel 🎡"}
              </Button>
            </div>
          ) : null}

          {state.bets.length > 0 ? (
            <div className="bet-list">
              {state.bets.map((bet) => {
                const payout = state.payouts[String(bet.playerId)];
                const isResult = state.phase === "result";
                return (
                  <div
                    key={bet.playerId}
                    className={`bet-row${bet.playerId === me.id ? " mine" : ""}`}
                  >
                    <span className="bet-name">
                      {bet.playerId === me.id ? "You" : bet.name}
                    </span>
                    <span>
                      {bet.amount} on {rouletteOptionLabel(bet.option)}
                    </span>
                    {isResult ? (
                      <span
                        className={`payout-badge${(payout ?? 0) === 0 ? " loss" : ""}`}
                      >
                        {(payout ?? 0) > 0 ? `+${payout}` : "no luck"}
                      </span>
                    ) : (
                      <span className="bet-amount">{bet.amount}</span>
                    )}
                  </div>
                );
              })}
            </div>
          ) : null}

          {result ? (
            <div
              className={`round-banner ${
                myBet ? (myPayout && myPayout > 0 ? "win" : "lose") : "neutral"
              }`}
              style={{ marginTop: 14 }}
            >
              <p>
                {myBet
                  ? myPayout && myPayout > 0
                    ? `You called it! ${myPayout} Preskoins are headed your way.`
                    : "Oof. The little ball had other plans."
                  : "You watched from the sidelines — no Preskoins risked."}
              </p>
              {myBet && myPayout ? (
                <span className="payout-badge">
                  {myPayout > 0 ? `+${myPayout}` : "0"} Preskoins
                </span>
              ) : null}
            </div>
          ) : null}

          {state.phase === "cancelled" ? (
            <div className="round-banner neutral" style={{ marginTop: 14 }}>
              <p>Nobody bet before the clock ran out. No harm, no Preskoins spent.</p>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
