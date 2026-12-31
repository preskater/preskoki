"use client";

import * as m from "motion/react-m";
import { CHIP_DENOMS } from "@/lib/games/types";
import { springPop } from "@/lib/motion-tokens";

export function ChipPicker({
  value,
  onChange,
  balance,
  disabled = false,
  label = "Chip size",
}: {
  value: number;
  onChange: (value: number) => void;
  balance: number;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <div className="chip-row" role="group" aria-label={label}>
      <span className="chip-label">{label}</span>
      {CHIP_DENOMS.map((chip) => {
        const selected = value === chip;
        const unavailable = disabled || chip > balance;
        return (
          <m.button
            key={chip}
            type="button"
            className="chip-btn"
            data-selected={selected}
            onClick={() => onChange(chip)}
            disabled={unavailable}
            aria-pressed={selected}
            animate={{
              scale: selected ? 1.07 : 1,
              rotate: selected ? -3 : 0,
              y: selected ? -2 : 0,
            }}
            whileHover={unavailable ? undefined : { y: -3 }}
            whileTap={unavailable ? undefined : { scale: 0.92 }}
            transition={springPop}
          >
            {chip}
          </m.button>
        );
      })}
    </div>
  );
}
