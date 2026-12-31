"use client";

import { useState } from "react";
import * as m from "motion/react-m";
import type { RouletteView } from "@/lib/games";
import {
  ROULETTE_OPTIONS,
  rouletteOptionLabel,
} from "@/lib/games/roulette";
import { Button } from "@ui-sdk/react/button";
import {
  EASE_OUT,
  springBouncy,
  springGentle,
  springPop,
} from "@/lib/motion-tokens";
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
          <m.div
            key={result?.spinAt ?? "idle"}
            className="wheel"
            data-color={result?.color ?? "idle"}
            initial={
              result
                ? { rotate: -540, scale: 0.9, opacity: 0.65 }
                : { rotate: 0, scale: 0.94, opacity: 0 }
            }
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            transition={
              result
                ? {
                    rotate: { duration: 1.05, ease: EASE_OUT },
                    scale: springBouncy,
                    opacity: { duration: 0.2 },
                  }
                : springGentle
            }
          >
            <div className="wheel-inner">
              <m.span
                key={result?.spinAt ?? "idle-number"}
                className="wheel-number"
                initial={{ opacity: 0, scale: 0.3 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{
                  ...springBouncy,
                  delay: result ? 0.9 : 0,
                }}
              >
                {result ? result.number : "?"}
              </m.span>
            </div>
          </m.div>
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
                      <m.button
                        key={option.id}
                        type="button"
                        className="option-btn"
                        disabled={!canBet || !canAfford}
                        onClick={() =>
                          act({ type: "bet", option: option.id, amount: chip })
                        }
                        whileHover={
                          canBet && canAfford ? { y: -3, rotate: -0.6 } : undefined
                        }
                        whileTap={
                          canBet && canAfford ? { scale: 0.97 } : undefined
                        }
                        transition={springPop}
                      >
                        <span className="option-emoji" aria-hidden="true">
                          {option.emoji}
                        </span>
                        <span className="option-text">
                          <strong>{option.label}</strong>
                          <small>pays {option.pays}</small>
                        </span>
                      </m.button>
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
              {state.bets.map((bet, index) => {
                const payout = state.payouts[String(bet.playerId)];
                const isResult = state.phase === "result";
                return (
                  <m.div
                    key={bet.playerId}
                    className={`bet-row${bet.playerId === me.id ? " mine" : ""}`}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      ...springGentle,
                      delay: Math.min(index * 0.05, 0.15),
                    }}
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
                  </m.div>
                );
              })}
            </div>
          ) : null}

          {result ? (
            <m.div
              key={result.spinAt}
              className={`round-banner ${
                myBet ? (myPayout && myPayout > 0 ? "win" : "lose") : "neutral"
              }`}
              style={{ marginTop: 14 }}
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={springPop}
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
            </m.div>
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
