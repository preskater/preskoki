"use client";

import { useState } from "react";
import * as m from "motion/react-m";
import type { RouletteView } from "@/lib/games";
import { ROULETTE_OPTIONS } from "@/lib/games/roulette";
import { Button } from "@ui-sdk/react/button";
import {
  EASE_OUT,
  springBouncy,
  springGentle,
  springPop,
} from "@/lib/motion-tokens";
import { Countdown } from "@/components/Countdown";
import { ChipPicker } from "@/components/game/ChipPicker";
import { useI18n } from "@/components/i18n/MessagesProvider";
import type { StageBaseProps } from "@/components/game/shared";

export function RouletteStage({
  state,
  me,
  isHost,
  act,
  busy,
}: StageBaseProps & { state: RouletteView }) {
  const { messages, t, plural, formatNumber } = useI18n();
  const copy = messages.roulette;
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
            {messages.games.roulette.name}
          </h2>
          <p className="stage-sub">
            {betting
              ? copy.subtitleBetting
              : result
                ? copy.subtitleResult
                : copy.subtitleCancelled}
          </p>
        </div>
        {betting ? <Countdown endsAt={state.endsAt} label={copy.closingIn} /> : null}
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
              ? `${copy.colors[result.color]} ${result.number} · ${result.winning
                  .map((option) => copy.options[option])
                  .join(" · ")}`
              : copy.captionIdle}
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
                    label={copy.chipLabel}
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
                          <strong>{copy.options[option.id]}</strong>
                          <small>{t(copy.pays, { pays: option.pays })}</small>
                        </span>
                      </m.button>
                    ))}
                  </div>
                  <p className="form-hint" style={{ marginTop: 10 }}>
                    {t(copy.tapSpot, { amount: formatNumber(chip) })}
                  </p>
                </>
              ) : (
                <div className="locked-card">
                  <strong>
                    {t(copy.locked, {
                      option: copy.options[myBet.option],
                      amount: formatNumber(myBet.amount),
                    })}
                  </strong>
                  <p>{copy.lockedHint}</p>
                </div>
              )}
            </>
          ) : null}

          {betting && isHost ? (
            <div className="game-controls">
              <p>
                {state.bets.length === 0
                  ? copy.noBets
                  : plural(state.bets.length, copy.betsOnMat)}
              </p>
              <Button
                className="btn btn-primary"
                onClick={() => act({ type: "spin" })}
                disabled={!canSpin}
              >
                {busy ? copy.spinning : copy.spin}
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
                      {bet.playerId === me.id ? messages.common.you : bet.name}
                    </span>
                    <span>
                      {t(copy.betRow, {
                        amount: formatNumber(bet.amount),
                        option: copy.options[bet.option],
                      })}
                    </span>
                    {isResult ? (
                      <span
                        className={`payout-badge${(payout ?? 0) === 0 ? " loss" : ""}`}
                      >
                        {(payout ?? 0) > 0
                          ? `+${formatNumber(payout ?? 0)}`
                          : copy.noLuck}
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
                    ? t(copy.resultWin, { amount: formatNumber(myPayout) })
                    : copy.resultLose
                  : copy.resultWatcher}
              </p>
              {myBet && myPayout ? (
                <span className="payout-badge">
                  {myPayout > 0 ? `+${formatNumber(myPayout)}` : "0"}{" "}
                  {messages.common.preskoins}
                </span>
              ) : null}
            </m.div>
          ) : null}

          {state.phase === "cancelled" ? (
            <div className="round-banner neutral" style={{ marginTop: 14 }}>
              <p>{copy.cancelled}</p>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
