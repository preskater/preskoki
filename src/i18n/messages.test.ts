import { describe, expect, it } from "vitest";
import en from "./messages/en.json";
import fr from "./messages/fr.json";
import { MAJORITY_PROMPTS } from "../lib/games/majority";

function keyPaths(value: unknown, prefix = ""): string[] {
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => keyPaths(item, `${prefix}[${index}]`));
  }
  if (value && typeof value === "object") {
    return Object.keys(value as Record<string, unknown>)
      .sort()
      .flatMap((key) =>
        keyPaths(
          (value as Record<string, unknown>)[key],
          prefix ? `${prefix}.${key}` : key,
        ),
      );
  }
  return [prefix];
}

describe("translations", () => {
  const languages = { en, fr };

  it("keeps English and French dictionaries structurally identical", () => {
    expect(keyPaths(fr)).toEqual(keyPaths(en));
  });

  it("translates every Majority Rules prompt in both languages", () => {
    for (const messages of Object.values(languages)) {
      const prompts = messages.majority.prompts as Record<
        string,
        { question: string; optionA: string; optionB: string }
      >;
      for (const prompt of MAJORITY_PROMPTS) {
        const translated = prompts[prompt.id];
        expect(translated, prompt.id).toBeTruthy();
        expect(translated.question.length).toBeGreaterThan(3);
        expect(translated.optionA.length).toBeGreaterThan(1);
        expect(translated.optionB.length).toBeGreaterThan(1);
      }
    }
  });

  it("covers every API error code in both languages", () => {
    const codes = [
      "AUTH",
      "ERROR",
      "SERVER_ERROR",
      "NO_SESSION",
      "BAD_JSON",
      "BAD_REQUEST",
      "BAD_NAME",
      "BAD_CODE",
      "BAD_BET",
      "BAD_OPTION",
      "BAD_ACTION",
      "BAD_GAME",
      "ALREADY_BET",
      "INSUFFICIENT_CHIPS",
      "NOT_LOW",
      "NO_PLAYER",
      "NO_ROOM",
      "NO_ROUND",
      "NOT_IN_ROOM",
      "SOLO_ROOM",
      "HOST_ONLY",
      "ROUND_ACTIVE",
      "ROUND_CLOSED",
      "CONFLICT",
      "NO_BETS",
      "NOT_YOUR_TURN",
      "NOT_SEATED",
      "CANNOT_DOUBLE",
      "DECK_EMPTY",
      "TABLE_FULL",
      "NOT_PARTY",
      "NOT_SOLO",
      "CODE_BUSY",
    ];
    for (const messages of Object.values(languages)) {
      const errors = messages.errors as Record<string, string>;
      for (const code of codes) {
        expect(errors[code], code).toBeTruthy();
      }
    }
  });
});
