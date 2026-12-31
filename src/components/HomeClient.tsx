"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
import { GAME_LIST, type GameId } from "@/lib/games/types";
import { ApiError, ensureGuest, postJson } from "@/lib/client";
import {
  fadeUp,
  scaleIn,
  springBouncy,
  springGentle,
  staggerChildren,
} from "@/lib/motion-tokens";
import { LocaleSwitcher } from "@/components/i18n/LocaleSwitcher";
import { useI18n } from "@/components/i18n/MessagesProvider";

interface MeResponse {
  me: { id: number; name: string; chips: number } | null;
}

type BusyKey = string | null;

export function HomeClient() {
  const router = useRouter();
  const { locale, messages, formatNumber, translateError } = useI18n();
  const copy = messages.home;
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [me, setMe] = useState<MeResponse["me"]>(null);
  const [busy, setBusy] = useState<BusyKey>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    fetch("/api/me")
      .then((response) => response.json())
      .then((payload: MeResponse) => {
        if (!alive) return;
        if (payload.me) {
          setMe(payload.me);
          setName((current) => current || payload.me?.name || "");
        }
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  function validName(): string | null {
    const clean = name.trim();
    if (clean.length < 2) {
      setError(copy.errors.name);
      return null;
    }
    return clean;
  }

  function errorText(caught: unknown): string {
    const code = caught instanceof ApiError ? caught.code : "ERROR";
    return translateError(
      code,
      caught instanceof Error ? caught.message : messages.common.genericError,
    );
  }

  async function run(key: string, work: () => Promise<void>) {
    setBusy(key);
    setError("");
    try {
      await work();
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setBusy(null);
    }
  }

  async function startParty() {
    const clean = validName();
    if (!clean) return;
    await run("party", async () => {
      await ensureGuest(clean);
      const response = await postJson<{ room: { code: string } }>("/api/rooms", {
        mode: "PARTY",
        name: clean,
      });
      router.push(`/${locale}/table/${response.room.code}`);
    });
  }

  async function joinParty() {
    const clean = validName();
    if (!clean) return;
    const roomCode = code.trim().toUpperCase();
    if (roomCode.length < 4) {
      setError(copy.errors.code);
      return;
    }
    await run("join", async () => {
      await ensureGuest(clean);
      const response = await postJson<{ room: { code: string } }>("/api/rooms/join", {
        code: roomCode,
        name: clean,
      });
      router.push(`/${locale}/table/${response.room.code}`);
    });
  }

  async function playSolo(game: GameId) {
    const clean = validName();
    if (!clean) return;
    await run(`solo-${game}`, async () => {
      await ensureGuest(clean);
      const response = await postJson<{ room: { code: string } }>("/api/rooms", {
        mode: "SOLO",
        game,
        name: clean,
      });
      router.push(`/${locale}/table/${response.room.code}`);
    });
  }

  return (
    <div className="app-shell home">
      <header className="site-header">
        <Link href={`/${locale}`} className="brand" aria-label={messages.common.homeAria}>
          <span className="brand-mark">P</span>
          <span className="brand-word">
            Presk<span>Oki</span>
          </span>
        </Link>
        <div className="header-actions">
          <LocaleSwitcher />
          {me ? (
            <span className="pill pill-mint">
              <span aria-hidden="true">🪙</span> {formatNumber(me.chips)}{" "}
              {messages.common.preskoins}
            </span>
          ) : null}
          <Dialog>
            <DialogTrigger className="btn btn-ghost btn-sm">
              {messages.common.howItWorks}
            </DialogTrigger>
            <DialogBackdrop className="dialog-backdrop" />
            <DialogContent className="dialog-panel">
              <div className="dialog-head">
                <div>
                  <DialogTitle>{copy.rules.title}</DialogTitle>
                  <DialogDescription>{copy.rules.description}</DialogDescription>
                </div>
                <DialogClose className="dialog-x" aria-label={messages.common.close}>
                  ×
                </DialogClose>
              </div>
              <ul className="rules-list">
                {copy.rules.steps.map((step, index) => (
                  <li key={step.title}>
                    <span className="rules-num">{index + 1}</span>
                    <span>
                      <strong>{step.title}</strong>
                      {step.body}
                    </span>
                  </li>
                ))}
              </ul>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      <main>
        <section className="hero">
          <m.div
            className="hero-copy"
            variants={staggerChildren}
            initial="hidden"
            animate="show"
          >
            <m.div variants={fadeUp}>
              <span className="eyebrow">
                <span aria-hidden="true">🎉</span> {copy.hero.eyebrow}
              </span>
            </m.div>
            <m.h1 className="hero-title" variants={fadeUp}>
              {copy.hero.line1}
              <br />
              {copy.hero.line2a} <span className="marker">{copy.hero.marker1}</span>
              <br />
              {copy.hero.line3a} <span className="marker marker-pink">{copy.hero.marker2}</span>
              {copy.hero.line3b}
            </m.h1>
            <m.p className="hero-lead" variants={fadeUp}>
              {copy.hero.lead}
            </m.p>
            <m.div className="hero-badges" variants={fadeUp}>
              {copy.hero.badges.map((badge, index) => (
                <span
                  className={`pill${index === 0 ? " pill-sun" : index === 2 ? " pill-mint" : ""}`}
                  key={badge}
                >
                  {badge}
                </span>
              ))}
            </m.div>
          </m.div>

          <m.div
            className="hero-art"
            aria-hidden="true"
            variants={scaleIn}
            initial="hidden"
            animate="show"
          >
            <m.span
              className="art-bubble art-bubble-a"
              initial={{ opacity: 0, scale: 0.5, rotate: -12 }}
              animate={{ opacity: 1, scale: 1, rotate: 6 }}
              transition={{ ...springBouncy, delay: 0.35 }}
            >
              {copy.art.bubbleA}
            </m.span>
            <div className="art-table">
              <div className="art-table-head">
                <span>{copy.art.table}</span>
                <span>● {copy.art.live}</span>
              </div>
              <div className="art-cards">
                <div className="card red">
                  <span className="card-corner">A♥</span>
                  <span className="card-suit-big">♥</span>
                  <span className="card-suit-small">A♥</span>
                </div>
                <div className="card">
                  <span className="card-corner">K♠</span>
                  <span className="card-suit-big">♠</span>
                  <span className="card-suit-small">K♠</span>
                </div>
                <div className="card red">
                  <span className="card-corner">7♦</span>
                  <span className="card-suit-big">♦</span>
                  <span className="card-suit-small">7♦</span>
                </div>
              </div>
              <div className="art-foot">
                <span>{copy.art.invited}</span>
                <span>{copy.art.noMoney}</span>
              </div>
            </div>
            <m.span
              className="art-bubble art-bubble-b"
              initial={{ opacity: 0, scale: 0.5, rotate: 12 }}
              animate={{ opacity: 1, scale: 1, rotate: -5 }}
              transition={{ ...springBouncy, delay: 0.48 }}
            >
              {copy.art.bubbleB}
            </m.span>
          </m.div>
        </section>

        <m.section
          className="panel entry-panel"
          aria-labelledby="entry-title"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springGentle, delay: 0.18 }}
        >
          <div className="entry-head">
            <div>
              <h2 id="entry-title">{copy.entry.title}</h2>
              <p>{copy.entry.subtitle}</p>
            </div>
            <span className="pill pill-grape">{copy.entry.roundsPill}</span>
          </div>

          <div className="entry-grid">
            <div className="entry-box">
              <h3>{copy.entry.partyTitle}</h3>
              <label className="field-label" htmlFor="party-name">
                {copy.entry.nameLabel}
              </label>
              <input
                id="party-name"
                className="text-input"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={copy.entry.namePlaceholder}
                maxLength={18}
                autoComplete="nickname"
              />
              <Button
                className="btn btn-primary btn-lg btn-block"
                onClick={startParty}
                disabled={busy !== null}
              >
                {busy === "party" ? copy.entry.starting : copy.entry.start}
              </Button>
              <p className="form-hint">{copy.entry.partyHint}</p>
            </div>

            <div className="entry-box">
              <h3>{copy.entry.joinTitle}</h3>
              <div className="entry-row">
                <div className="grow">
                  <label className="field-label" htmlFor="room-code">
                    {copy.entry.codeLabel}
                  </label>
                  <input
                    id="room-code"
                    className="text-input code-input"
                    value={code}
                    onChange={(event) => setCode(event.target.value.toUpperCase())}
                    placeholder={copy.entry.codePlaceholder}
                    maxLength={6}
                    autoCapitalize="characters"
                    autoCorrect="off"
                    spellCheck={false}
                  />
                </div>
                <Button
                  className="btn btn-secondary btn-lg"
                  onClick={joinParty}
                  disabled={busy !== null}
                >
                  {busy === "join" ? copy.entry.joining : copy.entry.join}
                </Button>
              </div>
              <p className="form-hint">{copy.entry.joinHint}</p>
            </div>
          </div>

          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}
        </m.section>

        <section className="solo-section" aria-labelledby="solo-title">
          <div className="section-heading">
            <div>
              <span className="eyebrow">{copy.solo.eyebrow}</span>
              <h2 id="solo-title">{copy.solo.title}</h2>
            </div>
            <p>{copy.solo.description}</p>
          </div>

          <div className="game-grid-home">
            {GAME_LIST.map((game, index) => (
              <m.article
                className="game-card-home"
                data-accent={game.accent}
                key={game.id}
                initial={{ opacity: 0, y: 18, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                whileHover={{ y: -4, rotate: -0.8 }}
                whileTap={{ scale: 0.985 }}
                transition={{ ...springBouncy, delay: 0.3 + index * 0.06 }}
              >
                <span className="game-emoji" aria-hidden="true">
                  {game.emoji}
                </span>
                <div>
                  <div className="game-card-tag">
                    {game.solo ? copy.solo.soloOrParty : copy.solo.partyOnly}
                  </div>
                  <h3 className="game-card-title">{messages.games[game.id].name}</h3>
                </div>
                <p className="game-card-copy">{messages.games[game.id].description}</p>
                <Button
                  className={
                    game.solo ? "btn btn-mint btn-sm btn-block" : "btn btn-sm btn-block"
                  }
                  onClick={() => playSolo(game.id)}
                  disabled={!game.solo || busy !== null}
                >
                  {game.solo
                    ? busy === `solo-${game.id}`
                      ? copy.solo.dealingIn
                      : copy.solo.playSolo
                    : copy.solo.bringFriends}
                </Button>
              </m.article>
            ))}
          </div>
        </section>
      </main>

      <footer className="home-footer">
        <span>{copy.footer[0]}</span>
        <span>{copy.footer[1]}</span>
      </footer>
    </div>
  );
}
