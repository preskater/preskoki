import type { Card } from "@/lib/games/blackjack";

export function PlayingCard({
  card,
  hidden = false,
  small = false,
}: {
  card?: Card | null;
  hidden?: boolean;
  small?: boolean;
}) {
  const className = `card${small ? " small" : ""}${hidden ? " back" : ""}`;

  if (hidden) {
    return <div className={className} role="img" aria-label="Face-down card" />;
  }

  if (!card) return null;

  const red = card.suit === "♥" || card.suit === "♦";

  return (
    <div
      className={`${className}${red ? " red" : ""}`}
      role="img"
      aria-label={`${card.rank} of ${card.suit}`}
    >
      <span className="card-corner">
        {card.rank}
        {card.suit}
      </span>
      <span className="card-suit-big" aria-hidden="true">
        {card.suit}
      </span>
      <span className="card-suit-small" aria-hidden="true">
        {card.rank}
        {card.suit}
      </span>
    </div>
  );
}
