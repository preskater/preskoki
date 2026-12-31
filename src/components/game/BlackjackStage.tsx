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
import { useI18n } from "@/components/i18n/MessagesProvider";
import type { StageBaseProps } from "@/components/game/shared";

export function BlackjackStage({
  state,
  me,
  isHost,
  act,
  busy,
}: StageBaseProps & { state: BlackjackView }) {
  const { messages, t, plural, formatNumber } = useI18n();
  const copy = messages.blackjack;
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
            {messages.games.blackjack.name}
          </h2>
          <p className="stage-sub">
            {betting
              ? copy.subtitleBetting
              : playing
                ? current
                  ? current.playerId === me.id
                    ? copy.subtitleYourTurn
                    : t(copy.subtitleTheirTurn, { name: current.name })
                  : copy.subtitleDealing
                : result
                  ? copy.subtitleResult
                  : copy.subtitleCancelled}
          </p>
        </div>
        {betting || (playing && state.turnMs !== null) ? (
          <Countdown
            endsAt={state.endsAt}
            label={playing ? copy.turnEnds : copy.dealingIn}
          />
        ) : null}
      </div>

      <div className="blackjack-layout">
        <div className="dealer-zone">
          <div className="zone-label">
            <span>{copy.dealer}</span>
            {result && dealerTotal !== null ? (
              <span>{dealerTotal > 21 ? copy.bust : `${dealerTotal}`}</span>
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
                {copy.dealerWaits}
              </span>
            </div>
          )}
          <div className="dealer-total">
            {dealerTotal === null
              ? copy.noCards
              : state.holeHidden
                ? t(copy.showing, { total: formatNumber(dealerTotal) })
                : dealerTotal > 21
                  ? t(copy.bustWith, { total: formatNumber(dealerTotal) })
                  : t(copy.total, { total: formatNumber(dealerTotal) })}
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
                    label={copy.yourBet}
                  />
                  <Button
                    className="btn btn-primary"
                    onClick={() => act({ type: "bet", amount: chip })}
                    disabled={busy || chip > me.chips}
                  >
                    {t(copy.placeBet, { amount: formatNumber(chip) })}
                  </Button>
                </>
              ) : (
                <div className="locked-card">
                  <strong>
                    {t(copy.locked, { amount: formatNumber(mySeat.bet) })}
                  </strong>
                  <p>{copy.lockedHint}</p>
                </div>
              )}

              {isHost ? (
                <div className="game-controls" style={{ marginTop: 4 }}>
                  <p>
                    {state.players.length === 0
                      ? copy.noBets
                      : plural(state.players.length, copy.seatsReady)}
                  </p>
                  <Button
                    className="btn btn-mint"
                    onClick={() => act({ type: "deal" })}
                    disabled={busy || state.players.length === 0}
                  >
                    {busy ? copy.dealing : copy.deal}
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
                      {seat.playerId === me.id ? messages.common.you : seat.name}
                    </span>
                    {seat.doubled ? <span className="pill">{copy.doubled}</span> : null}
                    {!betting ? (
                      <span className="seat-total">
                        {total !== null
                          ? t(copy.points, { total: formatNumber(total) })
                          : ""}
                      </span>
                    ) : null}
                    <span className="seat-bet">{formatNumber(seat.bet)} 🪙</span>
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
                      <span className="seat-hint">{copy.betDown}</span>
                    ) : seat.outcome ? (
                      <m.span
                        className={`outcome ${seat.outcome}`}
                        initial={{ opacity: 0, scale: 0.7, rotate: -4 }}
                        animate={{ opacity: 1, scale: 1, rotate: 0 }}
                        transition={springBouncy}
                      >
                        {copy.outcomes[seat.outcome]}
                        {seat.outcome === "win" || seat.outcome === "blackjack"
                          ? ` +${formatNumber(seat.payout ?? 0)}`
                          : seat.outcome === "push"
                            ? ` · ${t(copy.pushBack, {
                                amount: formatNumber(seat.payout ?? 0),
                              })}`
                            : ""}
                      </m.span>
                    ) : active ? (
                      <span className="seat-hint">{copy.playingNow}</span>
                    ) : seat.status === "bust" ? (
                      <span className="seat-hint">{copy.bustStatus}</span>
                    ) : seat.status === "stood" ? (
                      <span className="seat-hint">{copy.standing}</span>
                    ) : seat.status === "blackjack" ? (
                      <span className="seat-hint">{copy.natural}</span>
                    ) : (
                      <span className="seat-hint">{copy.waitingTurn}</span>
                    )}
                  </div>

                  {active && seat.playerId === me.id ? (
                    <div className="action-row">
                      <Button
                        className="btn btn-primary btn-sm"
                        onClick={() => act({ type: "hit" })}
                        disabled={busy}
                      >
                        {copy.hit}
                      </Button>
                      <Button
                        className="btn btn-secondary btn-sm"
                        onClick={() => act({ type: "stand" })}
                        disabled={busy}
                      >
                        {copy.stand}
                      </Button>
                      <Button
                        className="btn btn-mint btn-sm"
                        onClick={() => act({ type: "double" })}
                        disabled={busy || !canDouble}
                      >
                        {copy.double}
                      </Button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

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
