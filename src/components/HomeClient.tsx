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
import { ensureGuest, postJson } from "@/lib/client";
import {
  fadeUp,
  scaleIn,
  springBouncy,
  springGentle,
  staggerChildren,
} from "@/lib/motion-tokens";

interface MeResponse {
  me: { id: number; name: string; chips: number } | null;
}

type BusyKey = string | null;

export function HomeClient() {
  const router = useRouter();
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
      setError("Pick a party name first — two characters or more.");
      return null;
    }
    return clean;
  }

  async function run(key: string, work: () => Promise<void>) {
    setBusy(key);
    setError("");
    try {
      await work();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went sideways. Try again.");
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
      router.push(`/table/${response.room.code}`);
    });
  }

  async function joinParty() {
    const clean = validName();
    if (!clean) return;
    const roomCode = code.trim().toUpperCase();
    if (roomCode.length < 4) {
      setError("Enter the room code a friend shared with you.");
      return;
    }
    await run("join", async () => {
      await ensureGuest(clean);
      const response = await postJson<{ room: { code: string } }>("/api/rooms/join", {
        code: roomCode,
        name: clean,
      });
      router.push(`/table/${response.room.code}`);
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
      router.push(`/table/${response.room.code}`);
    });
  }

  return (
    <div className="app-shell home">
      <header className="site-header">
        <Link href="/" className="brand" aria-label="PreskOki home">
          <span className="brand-mark">P</span>
          <span className="brand-word">
            Presk<span>Oki</span>
          </span>
        </Link>
        <div className="header-actions">
          {me ? (
            <span className="pill pill-mint">
              <span aria-hidden="true">🪙</span> {me.chips.toLocaleString("en-US")} Preskoins
            </span>
          ) : null}
          <Dialog>
            <DialogTrigger className="btn btn-ghost btn-sm">How it works</DialogTrigger>
            <DialogBackdrop className="dialog-backdrop" />
            <DialogContent className="dialog-panel">
              <div className="dialog-head">
                <div>
                  <DialogTitle>How PreskOki works</DialogTitle>
                  <DialogDescription>
                    A tiny party casino with zero real-money nonsense.
                  </DialogDescription>
                </div>
                <DialogClose className="dialog-x" aria-label="Close">
                  ×
                </DialogClose>
              </div>
              <ul className="rules-list">
                <li>
                  <span className="rules-num">1</span>
                  <span>
                    <strong>Pick a name, open a room.</strong>
                    Share the link or code. Friends hop in without signing up.
                  </span>
                </li>
                <li>
                  <span className="rules-num">2</span>
                  <span>
                    <strong>Pick a game each round.</strong>
                    The host chooses what the group plays next: Majority Rules,
                    Red or Black, or Blackjack.
                  </span>
                </li>
                <li>
                  <span className="rules-num">3</span>
                  <span>
                    <strong>Bet silly Preskoins.</strong>
                    Everyone starts with 1,000. Lose them and grab a free top-up
                    whenever you are under 200.
                  </span>
                </li>
                <li>
                  <span className="rules-num">4</span>
                  <span>
                    <strong>No cash, no cash-out.</strong>
                    Preskoins are pretend party chips. They are worth exactly zero
                    real money — the fun is the whole payout.
                  </span>
                </li>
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
                <span aria-hidden="true">🎉</span> Play-money party casino
              </span>
            </m.div>
            <m.h1 className="hero-title" variants={fadeUp}>
              Bring the party.
              <br />
              Bet the <span className="marker">Preskoins</span>
              <br />
              not the <span className="marker marker-pink">rent</span>.
            </m.h1>
            <m.p className="hero-lead" variants={fadeUp}>
              Quick, silly casino-style rounds for you and your friends. Share a
              link, pick a game, and let the tiny wheel ruin someone&apos;s
              evening — safely, with pretend chips.
            </m.p>
            <m.div className="hero-badges" variants={fadeUp}>
              <span className="pill pill-sun">No signup to join</span>
              <span className="pill">Phone-first</span>
              <span className="pill pill-mint">Zero cash value</span>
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
              ROOM: PARTY 🎈
            </m.span>
            <div className="art-table">
              <div className="art-table-head">
                <span>Presko table</span>
                <span>● live-ish</span>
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
                <span>everyone&apos;s invited</span>
                <span>0 real money</span>
              </div>
            </div>
            <m.span
              className="art-bubble art-bubble-b"
              initial={{ opacity: 0, scale: 0.5, rotate: 12 }}
              animate={{ opacity: 1, scale: 1, rotate: -5 }}
              transition={{ ...springBouncy, delay: 0.48 }}
            >
              +420 Preskoins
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
              <h2 id="entry-title">Start the chaos</h2>
              <p>One name, then either open a room or crash someone else&apos;s.</p>
            </div>
            <span className="pill pill-grape">5–10 min rounds</span>
          </div>

          <div className="entry-grid">
            <div className="entry-box">
              <h3>Open a party room</h3>
              <label className="field-label" htmlFor="party-name">
                Your party name
              </label>
              <input
                id="party-name"
                className="text-input"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. DJ Presko"
                maxLength={18}
                autoComplete="nickname"
              />
              <Button
                className="btn btn-primary btn-lg btn-block"
                onClick={startParty}
                disabled={busy !== null}
              >
                {busy === "party" ? "Opening room…" : "Start a party room 🎈"}
              </Button>
              <p className="form-hint">
                You&apos;ll get a code and link to share. New players start with
                1,000 Preskoins.
              </p>
            </div>

            <div className="entry-box">
              <h3>Join with a code</h3>
              <div className="entry-row">
                <div className="grow">
                  <label className="field-label" htmlFor="room-code">
                    Room code
                  </label>
                  <input
                    id="room-code"
                    className="text-input code-input"
                    value={code}
                    onChange={(event) => setCode(event.target.value.toUpperCase())}
                    placeholder="ABCDE"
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
                  {busy === "join" ? "Joining…" : "Join room"}
                </Button>
              </div>
              <p className="form-hint">
                Got a link? Open it and you&apos;ll land right in the room.
              </p>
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
              <span className="eyebrow">No friends online?</span>
              <h2 id="solo-title">Grab a quick solo round</h2>
            </div>
            <p>
              Same Preskoins, same fast rules. Solo tables are yours alone —
              whenever you want them.
            </p>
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
                    {game.solo ? "Solo or party" : "Party only"}
                  </div>
                  <h3 className="game-card-title">{game.name}</h3>
                </div>
                <p className="game-card-copy">{game.description}</p>
                <Button
                  className={
                    game.solo
                      ? "btn btn-mint btn-sm btn-block"
                      : "btn btn-sm btn-block"
                  }
                  onClick={() => playSolo(game.id)}
                  disabled={!game.solo || busy !== null}
                >
                  {game.solo
                    ? busy === `solo-${game.id}`
                      ? "Dealing you in…"
                      : "Play solo"
                    : "Bring friends 👯"}
                </Button>
              </m.article>
            ))}
          </div>
        </section>
      </main>

      <footer className="home-footer">
        <span>PreskOki is play-money only. Preskoins have no cash value.</span>
        <span>Made for loud group chats and questionable decisions.</span>
      </footer>
    </div>
  );
}
