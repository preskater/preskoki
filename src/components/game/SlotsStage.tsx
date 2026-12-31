"use client";

import { useState } from "react";
import type { SlotsView } from "@/lib/games";
import { SLOT_INFO, SLOT_SYMBOLS } from "@/lib/games/slots";
import { Button } from "@ui-sdk/react/button";
import { ChipPicker } from "@/components/game/ChipPicker";
import type { StageBaseProps } from "@/components/game/shared";

export function SlotsStage({
  state,
  me,
  act,
  busy,
}: StageBaseProps & { state: SlotsView }) {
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
            Lucky Reels
          </h2>
          <p className="stage-sub">
            Three reels, one button, absolutely no patience required. Solo quick
            spin.
          </p>
        </div>
        <span className="pill pill-sun">{state.spins} spin{state.spins === 1 ? "" : "s"}</span>
      </div>

      <div className="slots-layout">
        <div className="slots-machine">
          <div className="machine-top">
            <span>Lucky Reels 3000</span>
            <span>{spin ? `Last bet ${spin.bet}` : "Ready when you are"}</span>
          </div>
          <div className="reels" key={spin?.at ?? "idle"}>
            {reels.map((symbol, index) => (
              <div
                key={`${symbol}-${index}`}
                className={`reel${busy ? " spinning" : ""}${
                  win && !busy ? " win" : ""
                }`}
              >
                {spin ? SLOT_INFO[symbol].emoji : ["🍒", "🔔", "7️⃣"][index]}
              </div>
            ))}
          </div>
          <div className={`slot-message${win && !busy ? " win" : ""}`} aria-live="polite">
            {busy
              ? "Reels are doing their thing…"
              : spin
                ? win
                  ? `${spin.multiplier}× multiplier — +${spin.payout} Preskoins!`
                  : "No match this spin — the reels are feeling shy."
                : "Pick a chip size and give it a spin."}
          </div>
        </div>

        <div>
          <div className="panel-flat" style={{ padding: 16 }}>
            <ChipPicker
              value={chip}
              onChange={setChip}
              balance={me.chips}
              disabled={busy}
              label="Spin cost"
            />
            <Button
              className="btn btn-primary btn-lg btn-block"
              onClick={() => act({ type: "spin", amount: chip })}
              disabled={!canSpin}
            >
              {busy ? "Spinning…" : `Spin for ${chip} Preskoins 🎰`}
            </Button>
            <p className="form-hint" style={{ marginTop: 10 }}>
              Two cherries pay 2×. Match all three for the big multipliers.
            </p>
          </div>

          <div className="paytable" style={{ marginTop: 14 }}>
            <div className="eyebrow" style={{ marginBottom: 2 }}>
              Paytable
            </div>
            {SLOT_SYMBOLS.slice()
              .reverse()
              .map((symbol) => (
                <div className="paytable-row" key={symbol}>
                  <span>
                    {SLOT_INFO[symbol].emoji} {SLOT_INFO[symbol].emoji}{" "}
                    {SLOT_INFO[symbol].emoji} {SLOT_INFO[symbol].label}s
                  </span>
                  <span className="mult">{SLOT_INFO[symbol].threeKind}×</span>
                </div>
              ))}
            <div className="paytable-row">
              <span>🍒 any two cherries</span>
              <span className="mult">2×</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
