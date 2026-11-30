import { describe, it, expect, beforeEach } from "vitest";
import { registerGreenContent, _resetGreenContentFlag, runAimedShot } from "../src/data/green-content.ts";
import { gatherSwings } from "../src/engine/combat-order.ts";
import { combatEligible } from "../src/engine/combat-eligibility.ts";
import { effectiveStat } from "../src/engine/stats.ts";
import { locationStatTotal } from "../src/engine/location-totals.ts";
import { applyBuff } from "../src/engine/buffs.ts";
import { attachEquipment, canHostEquipment } from "../src/engine/equipment.ts";
import { freshSideState } from "../src/engine/state.ts";
import { getCard } from "../src/engine/cards.ts";
import { placeAt } from "../src/engine/slots.ts";
import type { CardInstance, GameState, Side } from "../src/engine/types.ts";
import { resetEngine, registerCreatureDef, makeSingleLocationState, spawn } from "./helpers.ts";

// Default profile: 2x2 creature grid; r0 is the front row, r1 the back row.
const FRONT = "r0c0";
const BACK = "r1c0";

beforeEach(() => {
  resetEngine();
  _resetGreenContentFlag();
  registerGreenContent();
  registerCreatureDef("brute", { force: 2, durability: 3 });
  registerCreatureDef("foe", { force: 1, durability: 3 });
});

function put(state: GameState, defKey: string, side: Side, pos: string): CardInstance {
  const c = getCard(state.cards, spawn(state, defKey, side === "player" ? "playerDeck" : "aiDeck"));
  placeAt(state, side, "L0", "creature", [pos], c, false);
  c.revealed = true;
  return c;
}

function bow(state: GameState, host: CardInstance): CardInstance {
  const b = getCard(state.cards, spawn(state, "g15"));
  b.revealed = true;
  attachEquipment(state, b, host);
  return b;
}

function setAmmo(state: GameState, side: Side, n: number): void {
  state.world.nodeState["L0"]!.ammo[side] = n;
}

describe("per-pattern eligibility — melee from the front row, ranged from any row, a bow off the front row", () => {
  it("a Slinger shoots from the front row", () => {
    const state = makeSingleLocationState();
    setAmmo(state, "player", 1);
    const slinger = put(state, "g4", "player", FRONT);
    const swings = gatherSwings(state).filter((s) => s.attacker.instId === slinger.instId);
    expect(swings.map((s) => s.pattern.kind)).toEqual(["ranged"]);
    expect(locationStatTotal(state, "player", "L0", "force")).toBe(1);
  });

  // Unconfirmed with the user: what a creature with a printed ranged attack does while holding a
  // Shortbow in the front row. Built as "the bow is in use only off the front row".
  it("a Slinger holding a Shortbow in the front row shoots once, as printed", () => {
    const state = makeSingleLocationState();
    setAmmo(state, "player", 5);
    const slinger = put(state, "g4", "player", FRONT);
    bow(state, slinger);
    const swings = gatherSwings(state).filter((s) => s.attacker.instId === slinger.instId);
    expect(swings.map((s) => s.pattern.setDamage)).toEqual([undefined]);
  });

  it("Shortbow on a melee creature: front row swings melee only", () => {
    const state = makeSingleLocationState();
    setAmmo(state, "player", 3);
    const brute = put(state, "brute", "player", FRONT);
    bow(state, brute);
    const swings = gatherSwings(state).filter((s) => s.attacker.instId === brute.instId);
    expect(swings.map((s) => s.pattern.kind)).toEqual(["default"]);
  });

  it("back row with ammo shoots only; back row without ammo can't attack", () => {
    const state = makeSingleLocationState();
    const brute = put(state, "brute", "player", BACK);
    bow(state, brute);
    expect(combatEligible(state, brute, "player", "L0")).toBe(false);
    setAmmo(state, "player", 1);
    const swings = gatherSwings(state).filter((s) => s.attacker.instId === brute.instId);
    expect(swings.map((s) => s.pattern.kind)).toEqual(["ranged"]);
  });

  it("Ranged doesn't stack: a Slinger holding a Shortbow shoots once", () => {
    const state = makeSingleLocationState();
    setAmmo(state, "player", 5);
    const slinger = put(state, "g4", "player", BACK);
    bow(state, slinger);
    const swings = gatherSwings(state).filter((s) => s.attacker.instId === slinger.instId);
    expect(swings).toHaveLength(1);
  });

  it("the bow sets Force off the front row: a 2F creature in back has 1F; in front, 2F", () => {
    const state = makeSingleLocationState();
    setAmmo(state, "player", 3);
    const back = put(state, "brute", "player", BACK);
    bow(state, back);
    expect(effectiveStat(state, back, "player", "L0", "force")).toBe(1);
    expect(locationStatTotal(state, "player", "L0", "force")).toBe(1);
    const front = put(state, "brute", "player", "r0c1");
    bow(state, front);
    expect(effectiveStat(state, front, "player", "L0", "force")).toBe(2);
    expect(locationStatTotal(state, "player", "L0", "force")).toBe(3);
  });

  it("Force buffs don't raise the bow's shot", () => {
    const state = makeSingleLocationState();
    setAmmo(state, "player", 1);
    const brute = put(state, "brute", "player", BACK);
    bow(state, brute);
    applyBuff(state, brute, { stat: "force", amount: 2, scope: "turn" });
    expect(effectiveStat(state, brute, "player", "L0", "force")).toBe(1);
  });

  it("a 0-Force creature with a bow in back shoots for 1", () => {
    registerCreatureDef("meek", { force: 0, durability: 2 });
    const state = makeSingleLocationState();
    setAmmo(state, "player", 1);
    const meek = put(state, "meek", "player", BACK);
    bow(state, meek);
    expect(combatEligible(state, meek, "player", "L0")).toBe(true);
    expect(effectiveStat(state, meek, "player", "L0", "force")).toBe(1);
  });

  it("the bow overrides a printed ranged attack (Slinger shoots with the bow)", () => {
    const state = makeSingleLocationState();
    setAmmo(state, "player", 5);
    const slinger = put(state, "g4", "player", BACK);
    bow(state, slinger);
    const swings = gatherSwings(state).filter((s) => s.attacker.instId === slinger.instId);
    expect(swings.map((s) => s.pattern.setDamage)).toEqual([1]);
  });

  it("Beasts can't hold a Shortbow", () => {
    const state = makeSingleLocationState();
    const wolf = put(state, "g9", "player", BACK);
    expect(canHostEquipment(wolf)).toBe(false);
  });
});

describe("g14 Aimed Shot", () => {
  it("a back-row Slinger shoots what's in front: ammo spent, damage, 1 bleed", () => {
    const state = makeSingleLocationState();
    setAmmo(state, "player", 2);
    put(state, "g4", "player", BACK); // Slinger, 1 Force
    const foe = put(state, "foe", "ai", FRONT); // same column, front row
    const shot = runAimedShot(state, "player", "L0");
    expect(shot).not.toBeNull();
    expect(state.world.nodeState["L0"]!.ammo.player).toBe(1);
    expect(foe.durability).toBe(2); // 3 - 1, max now 2
    expect(foe.bleed).toBe(1);
  });

  it("a bowman's Aimed Shot hits for the bow's 1, not its own Force", () => {
    const state = makeSingleLocationState();
    setAmmo(state, "player", 1);
    const brute = put(state, "brute", "player", BACK);
    bow(state, brute);
    const foe = put(state, "foe", "ai", FRONT);
    runAimedShot(state, "player", "L0");
    expect(foe.durability).toBe(2); // 3 - 1 (bow), max now 2
    expect(foe.bleed).toBe(1);
  });

  it("does nothing without a ranged creature that can fire (no ammo, or none)", () => {
    const state = makeSingleLocationState();
    const foe = put(state, "foe", "ai", FRONT);
    expect(runAimedShot(state, "player", "L0")).toBeNull(); // no shooter
    setAmmo(state, "player", 0);
    put(state, "g4", "player", BACK);
    expect(runAimedShot(state, "player", "L0")).toBeNull(); // no ammo
    expect(foe.durability).toBe(3);
  });

  it("a front-row Slinger takes the shot too", () => {
    const state = makeSingleLocationState();
    setAmmo(state, "player", 1);
    put(state, "g4", "player", FRONT);
    const foe = put(state, "foe", "ai", FRONT);
    expect(runAimedShot(state, "player", "L0")).not.toBeNull();
    expect(state.world.nodeState["L0"]!.ammo.player).toBe(0);
    expect(foe.durability).toBe(2);
    expect(foe.bleed).toBe(1);
  });

  it("with nothing in front it falls through to the enemy summoner (no bleed)", () => {
    const state = makeSingleLocationState();
    state.currentEncounter!.aiSide = freshSideState();
    state.currentEncounter!.aiSide!.durability = 10;
    setAmmo(state, "player", 1);
    put(state, "g4", "player", BACK);
    const shot = runAimedShot(state, "player", "L0");
    expect(shot?.result.target.kind).toBe("summoner");
    expect(state.currentEncounter!.aiSide!.durability).toBe(9);
  });

  it("a kill doesn't add bleed", () => {
    registerCreatureDef("frail", { durability: 1 });
    const state = makeSingleLocationState();
    setAmmo(state, "player", 1);
    put(state, "g4", "player", BACK);
    const frail = put(state, "frail", "ai", FRONT);
    runAimedShot(state, "player", "L0");
    expect(frail.pendingLeavePile).not.toBeNull();
    expect(frail.bleed).toBeUndefined();
  });
});
