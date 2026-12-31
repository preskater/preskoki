"use client";

import * as m from "motion/react-m";
import type { Card } from "@/lib/games/blackjack";
import { springBouncy } from "@/lib/motion-tokens";
import { useI18n } from "@/components/i18n/MessagesProvider";

export function PlayingCard({
  card,
  hidden = false,
  small = false,
  index = 0,
}: {
  card?: Card | null;
  hidden?: boolean;
  small?: boolean;
  index?: number;
}) {
  const { messages } = useI18n();
  const className = `card${small ? " small" : ""}${hidden ? " back" : ""}`;
  const fan = index % 2 === 0 ? -2.5 : 2.5;
  const restY = index % 2 === 0 ? 0 : 4;

  const motionProps = {
    initial: { opacity: 0, y: -22, rotate: fan - 4, scale: 0.92 },
    animate: { opacity: 1, y: restY, rotate: fan, scale: 1 },
    whileHover: { y: -8, rotate: 0, scale: 1.05, zIndex: 6 },
    transition: springBouncy,
    style: { zIndex: index },
  };

  if (hidden) {
    return (
      <m.div
        className={className}
        role="img"
        aria-label={messages.cards.faceDown}
        {...motionProps}
      />
    );
  }

  if (!card) return null;

  const red = card.suit === "♥" || card.suit === "♦";

  return (
    <m.div
      className={`${className}${red ? " red" : ""}`}
      role="img"
      aria-label={`${card.rank} ${card.suit}`}
      {...motionProps}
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
    </m.div>
  );
}
