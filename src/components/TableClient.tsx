"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { Button } from "@ui-sdk/react/button";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react/dialog";
import {
  GAME_LIST,
  TOP_UP_AMOUNT,
  TOP_UP_THRESHOLD,
  type GameId,
  type GameMeta,
} from "@/lib/games/types";
import type { RoomResponse, RoundActionInput } from "@/lib/rooms";
import { ApiError, ensureGuest, newActionId, postJson } from "@/lib/client";
import { springGentle, springPop } from "@/lib/motion-tokens";
import { BlackjackStage } from "@/components/game/BlackjackStage";
import { GamePicker } from "@/components/game/GamePicker";
import { MajorityStage } from "@/components/game/MajorityStage";
import { RouletteStage } from "@/components/game/RouletteStage";
import { SlotsStage } from "@/components/game/SlotsStage";
import { WalletPanel } from "@/components/WalletPanel";
import { LocaleSwitcher } from "@/components/i18n/LocaleSwitcher";
import { useI18n } from "@/components/i18n/MessagesProvider";

type ViewPhase = "loading" | "ready" | "join" | "missing";

function isTerminal(round: RoomResponse["round"]): boolean {
  return Boolean(round && (round.phase === "result" || round.phase === "cancelled"));
}

export function TableClient({ code }: { code: string }) {
  const { locale, messages, t, formatNumber, translateError } = useI18n();
  const copy = messages.table;
  const gate = messages.gate;
  const [data, setData] = useState<RoomResponse | null>(null);
  const [viewPhase, setViewPhase] = useState<ViewPhase>("loading");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [busyGame, setBusyGame] = useState<GameId | null>(null);
  const [topUpBusy, setTopUpBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");
  const [walletRefresh, setWalletRefresh] = useState(0);
  const [joinName, setJoinName] = useState("");
  const [joinBusy, setJoinBusy] = useState(false);
  const [joinError, setJoinError] = useState("");

  function errorText(caught: unknown, fallback: string): string {
    const code = caught instanceof ApiError ? caught.code : "ERROR";
    return translateError(
      code,
      caught instanceof Error ? caught.message : fallback,
    );
  }

  const applyData = useCallback((payload: RoomResponse) => {
    setData((previous) => {
      if (!previous) return payload;
      if (previous.room.currentRoundId !== payload.room.currentRoundId) return payload;
      if (
        previous.round &&
        payload.round &&
        previous.round.id === payload.round.id &&
        payload.round.version < previous.round.version
      ) {
        return previous;
      }
      return payload;
    });
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setOrigin(window.location.origin), 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function tick() {
      try {
        const response = await fetch(`/api/rooms/${code}`, { cache: "no-store" });
        const payload = await response.json().catch(() => null);
        if (cancelled) return;
        if (response.ok) {
          applyData(payload as RoomResponse);
          setViewPhase("ready");
          return;
        }
        const errorCode = payload?.error?.code as string | undefined;
        if (errorCode === "NO_ROOM") {
          setViewPhase("missing");
        } else if (errorCode === "NOT_IN_ROOM" || errorCode === "NO_SESSION") {
          setViewPhase("join");
        } else if (errorCode !== "CONFLICT") {
          setError(
            translateError(
              errorCode ?? "ERROR",
              payload?.error?.message ?? copy.retryError,
            ),
          );
        }
      } catch {
        if (!cancelled) setError(copy.connectionError);
      }
    }

    void tick();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void tick();
    }, 1000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [code, applyData, copy.connectionError, copy.retryError, translateError]);

  useEffect(() => {
    if (!error) return;
    const timer = window.setTimeout(() => setError(""), 5000);
    return () => window.clearTimeout(timer);
  }, [error]);

  useEffect(() => {
    if (viewPhase !== "join") return;
    let alive = true;
    fetch("/api/me")
      .then((response) => response.json())
      .then((payload: { me: { name: string } | null }) => {
        if (alive && payload.me) {
          setJoinName((current) => current || payload.me?.name || "");
        }
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [viewPhase]);

  async function refreshRoom() {
    const response = await fetch(`/api/rooms/${code}`, { cache: "no-store" });
    if (response.ok) {
      applyData((await response.json()) as RoomResponse);
    }
  }

  async function act(action: Omit<RoundActionInput, "actionId">) {
    setBusy(true);
    setError("");
    try {
      const response = await postJson<RoomResponse>(`/api/rooms/${code}/action`, {
        ...action,
        actionId: newActionId(),
      });
      applyData(response);
    } catch (caught) {
      setError(errorText(caught, copy.actionError));
      if (caught instanceof ApiError && caught.code === "NOT_IN_ROOM") {
        setViewPhase("join");
      }
    } finally {
      setBusy(false);
    }
  }

  async function startGame(game: GameId) {
    setBusyGame(game);
    setError("");
    try {
      const response = await postJson<RoomResponse>(`/api/rooms/${code}/games`, { game });
      applyData(response);
    } catch (caught) {
      setError(errorText(caught, copy.startGameError));
    } finally {
      setBusyGame(null);
    }
  }

  async function topUp() {
    setTopUpBusy(true);
    setError("");
    try {
      await postJson("/api/me/topup", {});
      await refreshRoom();
      setWalletRefresh((value) => value + 1);
    } catch (caught) {
      setError(errorText(caught, copy.topupError));
    } finally {
      setTopUpBusy(false);
    }
  }

  async function copyInvite() {
    const link = `${origin || window.location.origin}/${locale}/table/${code}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError(copy.copyError);
    }
  }

  async function joinRoom(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const clean = joinName.trim();
    if (clean.length < 2) {
      setJoinError(gate.nameError);
      return;
    }
    setJoinBusy(true);
    setJoinError("");
    try {
      await ensureGuest(clean);
      const response = await postJson<RoomResponse>("/api/rooms/join", {
        code,
        name: clean,
      });
      applyData(response);
      setViewPhase("ready");
    } catch (caught) {
      setJoinError(errorText(caught, gate.genericError));
    } finally {
      setJoinBusy(false);
    }
  }

  const partyGames = useMemo(() => GAME_LIST.filter((game) => game.party), []);
  const soloGames = useMemo(() => GAME_LIST.filter((game) => game.solo), []);

  if (viewPhase === "loading" && !data) {
    return (
      <div className="app-shell">
        <HeaderBrand code={code} />
        <div className="loading-screen">
          <div className="spinner" />
          <p>{messages.common.loadingTable}</p>
        </div>
      </div>
    );
  }

  if (viewPhase === "missing") {
    return (
      <div className="app-shell">
        <HeaderBrand code={code} />
        <div className="gate-page">
          <div className="panel gate-card">
            <span className="game-emoji" aria-hidden="true">
              🫥
            </span>
            <h1 style={{ marginTop: 12 }}>{gate.missingTitle}</h1>
            <p>{t(gate.missingBody, { code })}</p>
            <div className="next-actions">
              <Link href={`/${locale}`} className="btn btn-primary">
                {messages.common.backToParty}
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (viewPhase === "join" && !data) {
    return (
      <div className="app-shell">
        <HeaderBrand code={code} />
        <div className="gate-page">
          <div className="panel gate-card">
            <span className="pill pill-grape">{t(gate.roomPill, { code })}</span>
            <h1 style={{ marginTop: 12 }}>{gate.invitedTitle}</h1>
            <p>{gate.invitedBody}</p>
            <form onSubmit={joinRoom}>
              <div>
                <label className="field-label" htmlFor="join-name">
                  {gate.nameLabel}
                </label>
                <input
                  id="join-name"
                  className="text-input"
                  value={joinName}
                  onChange={(event) => setJoinName(event.target.value)}
                  placeholder={gate.namePlaceholder}
                  maxLength={18}
                  autoComplete="nickname"
                />
              </div>
              <Button
                className="btn btn-primary btn-lg btn-block"
                type="submit"
                disabled={joinBusy}
              >
                {joinBusy ? gate.joining : gate.join}
              </Button>
              {joinError ? (
                <p className="form-error" role="alert">
                  {joinError}
                </p>
              ) : null}
            </form>
            <p className="form-hint">{gate.hint}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const { room, round, me } = data;
  const isParty = room.mode === "PARTY";
  const host = room.members.find((member) => member.isHost);
  const terminal = isTerminal(round);
  const shareUrl = `${origin || "…"}/${locale}/table/${code}`;
  const soloShowPicker = !isParty && Boolean(round) && (terminal || round?.game === "slots");

  return (
    <div className="app-shell table-page">
      <header className="table-header">
        <Link href={`/${locale}`} className="brand" aria-label={messages.common.homeAria}>
          <span className="brand-mark">P</span>
          <span className="brand-word">
            Presk<span>Oki</span>
          </span>
        </Link>

        <div className="table-header-right">
          <LocaleSwitcher path={`/table/${code}`} />
          {isParty ? (
            <button
              type="button"
              className="room-code-chip"
              onClick={copyInvite}
              title={copy.copyInviteTitle}
            >
              <small>{messages.common.room}</small> {code} {copied ? "✓" : "⧉"}
            </button>
          ) : (
            <span className="pill pill-grape">{messages.common.soloArcade}</span>
          )}

          <Dialog>
            <DialogTrigger className="btn btn-sm balance-btn">
              <span className="coin" aria-hidden="true">
                🪙
              </span>
              {formatNumber(me.chips)}
            </DialogTrigger>
            <DialogBackdrop className="dialog-backdrop" />
            <DialogContent className="dialog-panel">
              <div className="dialog-head">
                <div>
                  <DialogTitle>{copy.wallet.title}</DialogTitle>
                  <DialogDescription>{copy.wallet.description}</DialogDescription>
                </div>
                <DialogClose className="dialog-x" aria-label={messages.common.close}>
                  ×
                </DialogClose>
              </div>
              <WalletPanel refreshKey={walletRefresh} onChanged={refreshRoom} />
            </DialogContent>
          </Dialog>
        </div>
      </header>

      <AnimatePresence initial={false}>
        {me.chips < TOP_UP_THRESHOLD ? (
          <m.div
            key="topup"
            className="topup-banner"
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={springPop}
          >
            <p>
              {t(copy.topup.message, {
                chips: formatNumber(me.chips),
                amount: formatNumber(TOP_UP_AMOUNT),
              })}
            </p>
            <Button
              className="btn btn-primary btn-sm"
              onClick={topUp}
              disabled={topUpBusy}
            >
              {topUpBusy
                ? copy.topup.busy
                : t(copy.topup.button, { amount: formatNumber(TOP_UP_AMOUNT) })}
            </Button>
          </m.div>
        ) : null}
      </AnimatePresence>

      <main>
        <AnimatePresence mode="wait" initial={false}>
          <m.div
            key={round ? `round-${round.id}` : "lobby"}
            className="table-layout"
            initial={{ opacity: 0, y: 14, scale: 0.995 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.995 }}
            transition={springGentle}
          >
        {!round ? (
          <PartyLobby
            data={data}
            partyGames={partyGames}
            busyGame={busyGame}
            onStartGame={startGame}
            onCopy={copyInvite}
            copied={copied}
            shareUrl={shareUrl}
            hostName={host?.name ?? messages.common.host}
          />
        ) : (
          <>
            {round.state.game === "roulette" ? (
              <RouletteStage
                state={round.state}
                me={me}
                isHost={room.isHost}
                mode={room.mode}
                act={act}
                busy={busy}
                serverNow={round.serverNow}
              />
            ) : null}
            {round.state.game === "blackjack" ? (
              <BlackjackStage
                state={round.state}
                me={me}
                isHost={room.isHost}
                mode={room.mode}
                act={act}
                busy={busy}
                serverNow={round.serverNow}
              />
            ) : null}
            {round.state.game === "majority" ? (
              <MajorityStage
                state={round.state}
                me={me}
                isHost={room.isHost}
                mode={room.mode}
                act={act}
                busy={busy}
                serverNow={round.serverNow}
              />
            ) : null}
            {round.state.game === "slots" ? (
              <SlotsStage
                state={round.state}
                me={me}
                isHost={room.isHost}
                mode={room.mode}
                act={act}
                busy={busy}
                serverNow={round.serverNow}
              />
            ) : null}

            {isParty && terminal ? (
              room.isHost ? (
                <GamePicker
                  games={partyGames}
                  onPick={startGame}
                  busyGame={busyGame}
                  disabled={busy}
                  title={copy.next.pickTitle}
                  subtitle={copy.next.pickSubtitle}
                />
              ) : (
                <div className="panel result-panel">
                  <h2>{copy.next.niceRound}</h2>
                  <p>
                    {t(copy.next.waitingHost, {
                      name: host?.name ?? messages.common.host,
                    })}
                  </p>
                </div>
              )
            ) : null}

            {soloShowPicker ? (
              <GamePicker
                games={soloGames}
                onPick={startGame}
                busyGame={busyGame}
                disabled={busy}
                title={
                  round.state.game === "slots"
                    ? copy.next.soloSwitchTitle
                    : copy.next.soloAgainTitle
                }
                subtitle={
                  round.state.game === "slots"
                    ? copy.next.soloSwitchSubtitle
                    : copy.next.soloAgainSubtitle
                }
              />
            ) : null}
          </>
        )}
          </m.div>
        </AnimatePresence>
      </main>

      <AnimatePresence>
        {error ? (
          <m.div
            key="toast"
            className="toast"
            role="alert"
            initial={{ opacity: 0, y: 18, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={springPop}
          >
            {error}
          </m.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function HeaderBrand({ code }: { code: string }) {
  const { locale, messages } = useI18n();

  return (
    <header className="table-header">
      <Link href={`/${locale}`} className="brand" aria-label={messages.common.homeAria}>
        <span className="brand-mark">P</span>
        <span className="brand-word">
          Presk<span>Oki</span>
        </span>
      </Link>
      <div className="table-header-right">
        <LocaleSwitcher path={`/table/${code}`} />
      </div>
    </header>
  );
}

function PartyLobby({
  data,
  partyGames,
  busyGame,
  onStartGame,
  onCopy,
  copied,
  shareUrl,
  hostName,
}: {
  data: RoomResponse;
  partyGames: GameMeta[];
  busyGame: GameId | null;
  onStartGame: (game: GameId) => Promise<void>;
  onCopy: () => Promise<void>;
  copied: boolean;
  shareUrl: string;
  hostName: string;
}) {
  const { room } = data;
  const { messages, plural, formatNumber } = useI18n();
  const copy = messages.lobby;

  return (
    <div className="lobby-grid">
      <section className="panel invite-card">
        <span className="pill pill-sun">{copy.pill}</span>
        <h1>{copy.title}</h1>
        <p>{copy.subtitle}</p>
        <div
          className="room-code-big"
          aria-label={messages.lobby.roomCodeAria.replace("{code}", room.code)}
        >
          {room.code}
        </div>
        <label className="field-label" htmlFor="share-link" style={{ color: "rgba(255,255,255,0.8)" }}>
          {copy.inviteLabel}
        </label>
        <input
          id="share-link"
          className="text-input"
          readOnly
          value={shareUrl}
          onFocus={(event) => event.currentTarget.select()}
        />
        <div className="invite-actions" style={{ marginTop: 12 }}>
          <Button className="btn btn-secondary btn-sm" onClick={onCopy}>
            {copied ? copy.copied : copy.copy}
          </Button>
          <span className="pill">{plural(room.members.length, copy.inRoom)}</span>
        </div>

        <div className="member-list">
          {room.members.map((member) => (
            <div className="member-row" key={member.id}>
              <span className="avatar-dot" aria-hidden="true">
                {member.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="member-name">
                {member.name}
                {member.id === data.me.id ? (
                  <span className="member-you">{messages.common.youSuffix}</span>
                ) : null}
                {member.isHost ? (
                  <span className="host-badge">{messages.common.host}</span>
                ) : null}
              </span>
              <span className="member-chips">
                {formatNumber(member.chips)} 🪙
              </span>
            </div>
          ))}
        </div>
      </section>

      {room.isHost ? (
        <GamePicker
          games={partyGames}
          onPick={onStartGame}
          busyGame={busyGame}
          title={copy.hostPickerTitle}
          subtitle={copy.hostPickerSubtitle}
        />
      ) : (
        <section className="panel game-picker">
          <h2>{copy.waitingTitle.replace("{name}", hostName)}</h2>
          <p>{copy.waitingBody}</p>
          <div className="lobby-waiting">{copy.waitingHint}</div>
        </section>
      )}
    </div>
  );
}
