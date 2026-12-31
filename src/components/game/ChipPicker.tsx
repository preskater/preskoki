"use client";

import { CHIP_DENOMS } from "@/lib/games/types";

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
      {CHIP_DENOMS.map((chip) => (
        <button
          key={chip}
          type="button"
          className="chip-btn"
          data-selected={value === chip}
          onClick={() => onChange(chip)}
          disabled={disabled || chip > balance}
          aria-pressed={value === chip}
        >
          {chip}
        </button>
      ))}
    </div>
  );
}
