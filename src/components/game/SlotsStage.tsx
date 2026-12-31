"use client";

import { useState } from "react";
import * as m from "motion/react-m";
import type { SlotsView } from "@/lib/games";
import { SLOT_INFO, SLOT_SYMBOLS } from "@/lib/games/slots";
import { Button } from "@ui-sdk/react/button";
import { springBouncy, springPop } from "@/lib/motion-tokens";
import { ChipPicker } from "@/components/game/ChipPicker";
import { useI18n } from "@/components/i18n/MessagesProvider";
import type { StageBaseProps } from "@/components/game/shared";

export function SlotsStage({
  state,
  me,
  act,
  busy,
}: StageBaseProps & { state: SlotsView }) {
  const { messages, t, plural, formatNumber } = useI18n();
  const copy = messages.slots;
  const [chip, setChip] = useState(20);
  const spin = state.lastSpin;
  const reels = spin?.reels ?? ["cherry", "bell", "seven"];
  const win = Boolean(spin && spin.multiplier > 0);
  const canSpin = !busy && chip <= me.chips;

  return (
    <section className="panel stage">
      <div className="stage-head">
        <div>
          <h2 className="stage-title">
            <span className="emoji" aria-hidden="true">
              🍒
            </span>
            {messages.games.slots.name}
          </h2>
          <p className="stage-sub">{copy.subtitle}</p>
        </div>
        <span className="pill pill-sun">{plural(state.spins, copy.spins)}</span>
      </div>

      <div className="slots-layout">
        <div className="slots-machine">
          <div className="machine-top">
            <span>{copy.machine}</span>
            <span>
              {spin
                ? t(copy.lastBet, { amount: formatNumber(spin.bet) })
                : copy.ready}
            </span>
          </div>
          <div className="reels" key={`reels-${spin?.at ?? "idle"}`}>
            {reels.map((symbol, index) => (
              <m.div
                key={`${symbol}-${index}`}
                className={`reel${win && !busy ? " win" : ""}`}
                initial={
                  busy
                    ? false
                    : { opacity: 0, y: 12, scale: 0.94, rotate: index % 2 === 0 ? -2 : 2 }
                }
                animate={
                  busy
                    ? {
                        opacity: 1,
                        y: [0, -6, 0],
                        scaleY: [1, 1.05, 1],
                        rotate: 0,
                      }
                    : { opacity: 1, y: 0, scale: 1, scaleY: 1, rotate: 0 }
                }
                transition={
                  busy
                    ? {
                        duration: 0.3,
                        repeat: Infinity,
                        ease: "easeInOut",
                        delay: index * 0.04,
                      }
                    : { ...springBouncy, delay: index * 0.07 }
                }
              >
                {spin ? SLOT_INFO[symbol].emoji : ["🍒", "🔔", "7️⃣"][index]}
              </m.div>
            ))}
          </div>
          <m.div
            key={busy ? "message-spinning" : `message-${spin?.at ?? "idle"}`}
            className={`slot-message${win && !busy ? " win" : ""}`}
            aria-live="polite"
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={springPop}
          >
            {busy
              ? copy.busy
              : spin
                ? win
                  ? t(copy.win, {
                      multiplier: spin.multiplier,
                      payout: formatNumber(spin.payout),
                    })
                  : copy.lose
                : copy.idle}
          </m.div>
        </div>

        <div>
          <div className="panel-flat" style={{ padding: 16 }}>
            <ChipPicker
              value={chip}
              onChange={setChip}
              balance={me.chips}
              disabled={busy}
              label={copy.spinCost}
            />
            <Button
              className="btn btn-primary btn-lg btn-block"
              onClick={() => act({ type: "spin", amount: chip })}
              disabled={!canSpin}
            >
              {busy ? copy.spinning : t(copy.spin, { amount: formatNumber(chip) })}
            </Button>
            <p className="form-hint" style={{ marginTop: 10 }}>
              {copy.hint}
            </p>
          </div>

          <div className="paytable" style={{ marginTop: 14 }}>
            <div className="eyebrow" style={{ marginBottom: 2 }}>
              {copy.paytable}
            </div>
            {SLOT_SYMBOLS.slice()
              .reverse()
              .map((symbol) => (
                <div className="paytable-row" key={symbol}>
                  <span>
                    {SLOT_INFO[symbol].emoji} {SLOT_INFO[symbol].emoji}{" "}
                    {SLOT_INFO[symbol].emoji} {copy.symbols[symbol]}
                  </span>
                  <span className="mult">{SLOT_INFO[symbol].threeKind}×</span>
                </div>
              ))}
            <div className="paytable-row">
              <span>{copy.anyTwo}</span>
              <span className="mult">2×</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
