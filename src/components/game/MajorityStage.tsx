"use client";

import { useState } from "react";
import * as m from "motion/react-m";
import type { MajorityView } from "@/lib/games";
import { Button } from "@ui-sdk/react/button";
import { springBouncy, springPop } from "@/lib/motion-tokens";
import { Countdown } from "@/components/Countdown";
import { ChipPicker } from "@/components/game/ChipPicker";
import type { StageBaseProps } from "@/components/game/shared";

type Side = "A" | "B";

export function MajorityStage({
  state,
  me,
  isHost,
  act,
  busy,
}: StageBaseProps & { state: MajorityView }) {
  const [chip, setChip] = useState(20);
  const [selectedSide, setSelectedSide] = useState<Side | null>(null);
  const myEntry = state.entries.find((entry) => entry.playerId === me.id);
  const betting = state.phase === "betting";
  const result = state.result;
  const total = state.entries.length;

  const selectedOption = (side: Side) =>
    side === "A" ? state.prompt.optionA : state.prompt.optionB;

  const canLock =
    betting &&
    !myEntry &&
    selectedSide !== null &&
    chip <= me.chips &&
    !busy;

  return (
    <section className="panel stage">
      <div className="stage-head">
        <div>
          <h2 className="stage-title">
            <span className="emoji" aria-hidden="true">
              🗳️
            </span>
            Majority Rules
          </h2>
          <p className="stage-sub">
            {betting
              ? "Lock in a side. The option more of you pick is the winning side."
              : "The room has spoken — loudly."}
          </p>
        </div>
        {betting && state.endsAt !== null ? (
          <Countdown endsAt={state.endsAt} />
        ) : null}
      </div>

      <div className="poll-layout">
        <div>
          <div className="poll-question">
            <span className="eyebrow">Silly question of the round</span>
            <h3>{state.prompt.question}</h3>
            <div className="side-grid">
              {(["A", "B"] as const).map((side) => {
                const selected = result
                  ? result.winner === side
                  : (selectedSide ?? state.mySide) === side;
                return (
                  <m.button
                    key={side}
                    type="button"
                    className={`side-card${result ? " result" : ""}`}
                    data-selected={selected}
                    disabled={!betting || Boolean(myEntry) || busy}
                    onClick={() => setSelectedSide(side)}
                    aria-pressed={selected}
                    animate={{ scale: selected ? 1.025 : 1, rotate: selected ? -1 : 0 }}
                    whileHover={
                      betting && !myEntry && !busy
                        ? { y: -3, rotate: -0.8 }
                        : undefined
                    }
                    whileTap={
                      betting && !myEntry && !busy ? { scale: 0.975 } : undefined
                    }
                    transition={springPop}
                  >
                    <span className="side-label">Option {side}</span>
                    <strong>{selectedOption(side)}</strong>
                  </m.button>
                );
              })}
            </div>
          </div>

          {betting ? (
            myEntry ? (
              <div className="locked-card" style={{ marginTop: 14 }}>
                <strong>
                  You&apos;re on “{selectedOption(myEntry.side ?? state.mySide ?? "A")}”
                  for {myEntry.amount} Preskoins
                </strong>
                <p>
                  Locked in. Other votes stay secret until the reveal — no
                  peeking, no copying.
                </p>
              </div>
            ) : (
              <div className="poll-controls">
                <ChipPicker
                  value={chip}
                  onChange={setChip}
                  balance={me.chips}
                  disabled={busy}
                  label="Bet size"
                />
                <Button
                  className="btn btn-primary btn-lg btn-block"
                  onClick={() => {
                    if (!selectedSide) return;
                    return act({
                      type: "bet",
                      side: selectedSide,
                      amount: chip,
                    });
                  }}
                  disabled={!canLock}
                >
                  {!selectedSide
                    ? "Pick a side first ☝️"
                    : `Lock in “${selectedOption(selectedSide)}” for ${chip}`}
                </Button>
                <p className="poll-note">
                  Your vote counts toward the majority. Pick with the herd, or
                  be a chaotic lone wolf.
                </p>
              </div>
            )
          ) : null}

          {betting && isHost ? (
            <div className="game-controls">
              <p>
                {total === 0
                  ? "Wait for at least one locked-in vote."
                  : `${total} of ${total} ${total === 1 ? "player has" : "players have"} locked in.`}
              </p>
              <Button
                className="btn btn-secondary"
                onClick={() => act({ type: "reveal" })}
                disabled={busy || total === 0}
              >
                {busy ? "Revealing…" : "Reveal the room 🗳️"}
              </Button>
            </div>
          ) : null}

          {state.phase === "cancelled" ? (
            <div className="round-banner neutral" style={{ marginTop: 14 }}>
              <p>Nobody locked in a vote before time ran out. No Preskoins spent.</p>
            </div>
          ) : null}
        </div>

        <div className="panel-flat" style={{ padding: 16 }}>
          <div className="eyebrow">The room</div>
          {!result ? (
            <>
              <p className="poll-note" style={{ marginTop: 6 }}>
                {total === 0
                  ? "Nobody has locked in yet. Be brave."
                  : `${total} ${total === 1 ? "vote" : "votes"} locked in. Sides stay hidden until the reveal.`}
              </p>
              <div className="vote-list">
                {state.entries.map((entry) => (
                  <div className="vote-row" key={entry.playerId}>
                    <span>{entry.playerId === me.id ? "You" : entry.name}</span>
                    <span className="vote-side">
                      {entry.playerId === me.id ? "🔒" : "🔒 locked"} · {entry.amount} 🪙
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : result ? (
            <>
              <div className="tally">
                {(["A", "B"] as const).map((side) => {
                  const count = result.counts[side];
                  const percent = total === 0 ? 0 : Math.round((count / total) * 100);
                  return (
                    <div className="tally-row" key={side}>
                      <div className="tally-head">
                        <span>
                          {selectedOption(side)}{" "}
                          {result.winner === side ? "🏆" : ""}
                        </span>
                        <span>
                          {count} vote{count === 1 ? "" : "s"}
                        </span>
                      </div>
                      <div className="tally-bar">
                        <m.div
                          className={`tally-fill side-${side}`}
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: percent / 100 }}
                          transition={{
                            ...springBouncy,
                            delay: side === "A" ? 0.08 : 0.2,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <m.div
                className={`winner-banner${result.tie ? " tie" : ""}`}
                initial={{ opacity: 0, y: 10, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ ...springPop, delay: 0.18 }}
              >
                {result.tie
                  ? "It's a tie! Every stake goes straight back."
                  : `“${selectedOption(result.winner ?? "A")}” wins with ${result.counts[result.winner ?? "A"]} of ${total} votes.`}
              </m.div>

              <div className="vote-list">
                {state.entries.map((entry) => {
                  const payout = state.payouts[String(entry.playerId)] ?? 0;
                  const won = result.tie || entry.side === result.winner;
                  return (
                    <div className="vote-row" key={entry.playerId}>
                      <span>{entry.playerId === me.id ? "You" : entry.name}</span>
                      <span className={`vote-side side-${entry.side ?? "A"}`}>
                        {selectedOption(entry.side ?? "A")}
                      </span>
                      <span className={`payout-badge${won ? "" : " loss"}`}>
                        {won ? `+${payout}` : "0"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </section>
  );
}
