"use client";

import { useState } from "react";
import * as m from "motion/react-m";
import type { MajorityView } from "@/lib/games";
import { Button } from "@ui-sdk/react/button";
import { springBouncy, springPop } from "@/lib/motion-tokens";
import { Countdown } from "@/components/Countdown";
import { ChipPicker } from "@/components/game/ChipPicker";
import { useI18n } from "@/components/i18n/MessagesProvider";
import type { StageBaseProps } from "@/components/game/shared";

type Side = "A" | "B";

export function MajorityStage({
  state,
  me,
  isHost,
  act,
  busy,
}: StageBaseProps & { state: MajorityView }) {
  const { messages, t, plural, formatNumber } = useI18n();
  const copy = messages.majority;
  const promptCopy =
    (copy.prompts as Record<string, { question: string; optionA: string; optionB: string }>)[
      state.prompt.id
    ] ?? {
      question: state.prompt.question,
      optionA: state.prompt.optionA,
      optionB: state.prompt.optionB,
    };
  const [chip, setChip] = useState(20);
  const [selectedSide, setSelectedSide] = useState<Side | null>(null);
  const myEntry = state.entries.find((entry) => entry.playerId === me.id);
  const betting = state.phase === "betting";
  const result = state.result;
  const total = state.entries.length;

  const selectedOption = (side: Side) =>
    side === "A" ? promptCopy.optionA : promptCopy.optionB;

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
            {messages.games.majority.name}
          </h2>
          <p className="stage-sub">
            {betting ? copy.subtitleBetting : copy.subtitleResult}
          </p>
        </div>
        {betting && state.endsAt !== null ? (
          <Countdown endsAt={state.endsAt} label={copy.closingIn} />
        ) : null}
      </div>

      <div className="poll-layout">
        <div>
          <div className="poll-question">
            <span className="eyebrow">{copy.eyebrow}</span>
            <h3>{promptCopy.question}</h3>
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
                    <span className="side-label">
                      {side === "A" ? copy.optionA : copy.optionB}
                    </span>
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
                  {t(copy.locked, {
                    option: selectedOption(myEntry.side ?? state.mySide ?? "A"),
                    amount: formatNumber(myEntry.amount),
                  })}
                </strong>
                <p>{copy.lockedHint}</p>
              </div>
            ) : (
              <div className="poll-controls">
                <ChipPicker
                  value={chip}
                  onChange={setChip}
                  balance={me.chips}
                  disabled={busy}
                  label={copy.betSize}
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
                    ? copy.pickSide
                    : t(copy.lockIn, {
                        option: selectedOption(selectedSide),
                        amount: formatNumber(chip),
                      })}
                </Button>
                <p className="poll-note">{copy.note}</p>
              </div>
            )
          ) : null}

          {betting && isHost ? (
            <div className="game-controls">
              <p>
                {total === 0
                  ? copy.waitVotes
                  : plural(total, copy.votesIn)}
              </p>
              <Button
                className="btn btn-secondary"
                onClick={() => act({ type: "reveal" })}
                disabled={busy || total === 0}
              >
                {busy ? copy.revealing : copy.reveal}
              </Button>
            </div>
          ) : null}

          {state.phase === "cancelled" ? (
            <div className="round-banner neutral" style={{ marginTop: 14 }}>
              <p>{copy.cancelled}</p>
            </div>
          ) : null}
        </div>

        <div className="panel-flat" style={{ padding: 16 }}>
          <div className="eyebrow">{copy.room}</div>
          {!result ? (
            <>
              <p className="poll-note" style={{ marginTop: 6 }}>
                {total === 0 ? copy.noVotes : plural(total, copy.lockedVotes)}
              </p>
              <div className="vote-list">
                {state.entries.map((entry) => (
                  <div className="vote-row" key={entry.playerId}>
                    <span>{entry.playerId === me.id ? messages.common.you : entry.name}</span>
                    <span className="vote-side">
                      {entry.playerId === me.id
                        ? `🔒 ${formatNumber(entry.amount)} 🪙`
                        : `🔒 ${copy.lockedShort} · ${formatNumber(entry.amount)} 🪙`}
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
                        <span>{plural(count, copy.votes)}</span>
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
                  ? copy.tieBanner
                  : t(copy.winnerBanner, {
                      option: selectedOption(result.winner ?? "A"),
                      count: formatNumber(result.counts[result.winner ?? "A"]),
                      total: formatNumber(total),
                    })}
              </m.div>

              <div className="vote-list">
                {state.entries.map((entry) => {
                  const payout = state.payouts[String(entry.playerId)] ?? 0;
                  const won = result.tie || entry.side === result.winner;
                  return (
                    <div className="vote-row" key={entry.playerId}>
                      <span>{entry.playerId === me.id ? messages.common.you : entry.name}</span>
                      <span className={`vote-side side-${entry.side ?? "A"}`}>
                        {selectedOption(entry.side ?? "A")}
                      </span>
                      <span className={`payout-badge${won ? "" : " loss"}`}>
                        {won ? `+${formatNumber(payout)}` : "0"}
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
