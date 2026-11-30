import { describe, it, expect, beforeAll } from "vitest";
import { registerRedContent, _resetRedContentFlag } from "../src/data/red-content.ts";
import { registerGreenContent, _resetGreenContentFlag } from "../src/data/green-content.ts";
import { registerSliceContent } from "../src/data/slice-content.ts";
import {
  ENEMY_RUN_DECK,
  STARTER_DECKS,
  getStarterDeck,
  playableDefKeys,
} from "../src/data/starter-decks.ts";
import { getCardDef } from "../src/engine/cards.ts";
import { resetEngine } from "./helpers.ts";

beforeAll(() => {
  resetEngine();
  _resetRedContentFlag();
  _resetGreenContentFlag();
  registerRedContent();
  registerGreenContent();
  registerSliceContent();
});

describe("starter decks", () => {
  it("has a Red, Green and Blue starter", () => {
    expect(STARTER_DECKS.map((d) => d.id)).toEqual(["red", "green", "blue"]);
  });

  it.each(STARTER_DECKS.map((d) => [d.id, d] as const))(
    "%s: 12–16 designed cards",
    (_id, deck) => {
      expect(deck.cards.length).toBeGreaterThanOrEqual(12);
      expect(deck.cards.length).toBeLessThanOrEqual(16);
    },
  );

  it.each(STARTER_DECKS.map((d) => [d.id, d] as const))(
    "%s: built entries are registered cards, singletons",
    (_id, deck) => {
      const keys = playableDefKeys(deck);
      for (const k of keys) expect(() => getCardDef(k)).not.toThrow();
      expect(new Set(keys).size).toBe(keys.length);
    },
  );

  it.each(STARTER_DECKS.map((d) => [d.id, d] as const))(
    "%s: every entry is either built or says what blocks it",
    (_id, deck) => {
      for (const c of deck.cards) expect(c.defKey != null || c.blocker != null).toBe(true);
    },
  );

  it("built entries' names match their card defs", () => {
    for (const deck of STARTER_DECKS) {
      for (const c of deck.cards) {
        if (c.defKey) expect(getCardDef(c.defKey).name).toBe(c.name);
      }
    }
  });

  it("getStarterDeck finds each deck and rejects unknown ids", () => {
    expect(getStarterDeck("green").name).toBe("Green");
    expect(() => getStarterDeck("purple" as never)).toThrow();
  });

  it("the enemy deck's cards are all registered", () => {
    for (const k of ENEMY_RUN_DECK) expect(() => getCardDef(k)).not.toThrow();
  });
});
