import { describe, it, expect, beforeEach } from "vitest";
import { stealthCard } from "../src/engine/stealth.ts";
import { applyBleed, maxDurability } from "../src/engine/bleed.ts";
import {
  discardUnflippedChips,
  releaseDeferredChips,
} from "../src/engine/timeline.ts";
import { leavePlay, reclaimOneCardToDeck } from "../src/engine/piles.ts";
import { locationStatTotal } from "../src/engine/location-totals.ts";
import { getCard } from "../src/engine/cards.ts";
import { placeAt } from "../src/engine/slots.ts";
import type { CardInstance, GameState } from "../src/engine/types.ts";
import { resetEngine, registerCreatureDef, makeSingleLocationState, spawn } from "./helpers.ts";

beforeEach(resetEngine);

function inPlay(state: GameState, defKey: string, pos = "r0c0"): CardInstance {
  const c = getCard(state.cards, spawn(state, defKey));
  placeAt(state, "player", "L0", "creature", [pos], c, false);
  c.revealed = true;
  return c;
}

describe("stealth — flips an in-play card face-down", () => {
  it("flips it face-down and defers its next flip to the next phase", () => {
    registerCreatureDef("c");
    const state = makeSingleLocationState();
    const c = inPlay(state, "c");
    expect(stealthCard(state, c)).toBe(true);
    expect(c.revealed).toBe(false);
    const enc = state.currentEncounter!;
    expect(enc.flipQueues.startOfPhase).toHaveLength(0); // not this flip
    expect(enc.flipQueues.nextPhase.map((ch) => ch.cardInstId)).toEqual([c.instId]);
    expect(enc.flipQueues.nextPhase[0]!.posKey).toBe("r0c0");
  });

  it("the deferred chip joins the next phase's flip", () => {
    registerCreatureDef("c");
    const state = makeSingleLocationState();
    const c = inPlay(state, "c");
    stealthCard(state, c);
    expect(releaseDeferredChips(state)).toBe(1);
    const enc = state.currentEncounter!;
    expect(enc.flipQueues.startOfPhase.map((ch) => ch.cardInstId)).toEqual([c.instId]);
    expect(enc.flipQueues.nextPhase).toHaveLength(0);
  });

  it("a stealthed creature stops counting toward stats here (not in play)", () => {
    registerCreatureDef("c", { force: 2 });
    const state = makeSingleLocationState();
    const c = inPlay(state, "c");
    expect(locationStatTotal(state, "player", "L0", "force")).toBe(2);
    stealthCard(state, c);
    expect(locationStatTotal(state, "player", "L0", "force")).toBe(0);
  });

  it("fizzles on a card that's already face-down", () => {
    registerCreatureDef("c");
    const state = makeSingleLocationState();
    const c = inPlay(state, "c");
    c.revealed = false;
    expect(stealthCard(state, c)).toBe(false);
    expect(state.currentEncounter!.flipQueues.nextPhase).toHaveLength(0);
  });

  it("unflipped chips are dropped at encounter end", () => {
    registerCreatureDef("c");
    const state = makeSingleLocationState();
    const c = inPlay(state, "c");
    stealthCard(state, c);
    discardUnflippedChips(state);
    expect(state.timeline.filter((ch) => ch.state === "future")).toHaveLength(0);
    expect(state.currentEncounter!.flipQueues.nextPhase).toHaveLength(0);
  });
});

describe("bleed — each stack lowers max Durability", () => {
  it("clamps a healthy creature down to its new max", () => {
    registerCreatureDef("c", { durability: 3 });
    const state = makeSingleLocationState();
    const c = inPlay(state, "c");
    expect(applyBleed(state, c, "player", "L0")).toBe(false);
    expect(maxDurability(c)).toBe(2);
    expect(c.durability).toBe(2);
  });

  it("leaves a damaged creature's current Durability alone if it's under the new max", () => {
    registerCreatureDef("c", { durability: 3 });
    const state = makeSingleLocationState();
    const c = inPlay(state, "c");
    c.durability = 1;
    applyBleed(state, c, "player", "L0");
    expect(c.durability).toBe(1);
    expect(maxDurability(c)).toBe(2);
  });

  it("stacks, and the creature dies when max Durability reaches 0", () => {
    registerCreatureDef("c", { durability: 2 });
    const state = makeSingleLocationState();
    const c = inPlay(state, "c");
    expect(applyBleed(state, c, "player", "L0")).toBe(false);
    expect(applyBleed(state, c, "player", "L0")).toBe(true);
    expect(c.durability).toBe(0);
    expect(c.pendingLeavePile).toBe("graveyard");
  });

  it("can't be applied to an Inert creature", () => {
    registerCreatureDef("rock", { inert: true, durability: 5 });
    const state = makeSingleLocationState();
    const rock = inPlay(state, "rock");
    expect(applyBleed(state, rock, "player", "L0")).toBe(false);
    expect(rock.bleed).toBeUndefined();
    expect(maxDurability(rock)).toBe(5);
  });
});

describe("leaving play resets damage and bleed", () => {
  it("leavePlay restores printed Durability and clears bleed", () => {
    registerCreatureDef("c", { durability: 3 });
    const state = makeSingleLocationState();
    const c = inPlay(state, "c");
    applyBleed(state, c, "player", "L0");
    c.durability = 1;
    leavePlay(state, c, "player", "L0", "creatureDied");
    expect(c.durability).toBe(3);
    expect(c.bleed).toBeUndefined();
  });

  it("the encounter-end reclaim restores Durability too", () => {
    registerCreatureDef("c", { durability: 3 });
    const state = makeSingleLocationState();
    const c = inPlay(state, "c");
    c.durability = 1;
    reclaimOneCardToDeck(state, "player", c.instId);
    expect(c.durability).toBe(3);
  });
});
