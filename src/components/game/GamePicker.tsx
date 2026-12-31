"use client";

import type { GameId, GameMeta } from "@/lib/games/types";
import { useI18n } from "@/components/i18n/MessagesProvider";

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
  const { messages } = useI18n();
  const copy = messages.table.gamePicker;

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
            <span className="name">{messages.games[game.id].name}</span>
            <span className="desc">{messages.games[game.id].tagline}</span>
            <span className="pick-cta">
              {busyGame === game.id ? copy.settingUp : copy.pick}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
