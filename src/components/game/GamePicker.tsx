"use client";

import type { GameId, GameMeta } from "@/lib/games/types";

export function GamePicker({
  games,
  onPick,
  busyGame,
  disabled = false,
  title,
  subtitle,
}: {
  games: GameMeta[];
  onPick: (game: GameId) => void;
  busyGame?: GameId | null;
  disabled?: boolean;
  title: string;
  subtitle: string;
}) {
  return (
    <section className="panel game-picker">
      <h2>{title}</h2>
      <p>{subtitle}</p>
      <div className="game-pick-grid">
        {games.map((game) => (
          <button
            key={game.id}
            type="button"
            className="game-pick-card"
            data-accent={game.accent}
            onClick={() => onPick(game.id)}
            disabled={disabled || Boolean(busyGame)}
          >
            <span className="emoji" aria-hidden="true">
              {game.emoji}
            </span>
            <span className="name">{game.name}</span>
            <span className="desc">{game.tagline}</span>
            <span className="pick-cta">
              {busyGame === game.id ? "Setting up…" : "Pick this one →"}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
