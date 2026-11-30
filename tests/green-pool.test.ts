import { describe, it, expect, beforeEach } from "vitest";
import {
  registerGreenContent,
  _resetGreenContentFlag,
  runFeignedRetreat,
  runHarrierDisplace,
  runOutriderStealth,
} from "../src/data/green-content.ts";
import { applyDamage } from "../src/engine/damage.ts";
import { applyBuff } from "../src/engine/buffs.ts";
import { canHostEquipment } from "../src/engine/equipment.ts";
import { effectiveStat } from "../src/engine/stats.ts";
import { getCard } from "../src/engine/cards.ts";
import { placeAt } from "../src/engine/slots.ts";
import type { CardInstance, GameState } from "../src/engine/types.ts";
import { resetEngine, registerCreatureDef, makeSingleLocationState, spawn } from "./helpers.ts";

beforeEach(() => {
  resetEngine();
  _resetGreenContentFlag();
  registerGreenContent();
});

function put(
  state: GameState,
  defKey: string,
  side: "player" | "ai",
  pos: string,
): CardInstance {
  const c = getCard(state.cards, spawn(state, defKey, side === "player" ? "playerDeck" : "aiDeck"));
  placeAt(state, side, "L0", "creature", [pos], c, false);
  c.revealed = true;
  return c;
}

describe("g9 Briar Wolf — Beast; combat damage gives bleed", () => {
  it("a creature it damages in melee and survives gets 1 bleed", () => {
    registerCreatureDef("foe", { durability: 4 });
    const state = makeSingleLocationState();
    const wolf = put(state, "g9", "player", "r0c0");
    const foe = put(state, "foe", "ai", "r0c0");
    applyDamage({
      state,
      amount: 1,
      attackerSide: "player",
      attackerInstId: wolf.instId,
      loc: "L0",
      damageKind: "melee",
      candidateCreatureTargets: [foe.instId],
      enemySide: "ai",
    });
    expect(foe.bleed).toBe(1);
    expect(foe.durability).toBe(3); // 4 - 1 damage, max now 3
  });

  it("action damage from the same side doesn't bleed", () => {
    registerCreatureDef("foe", { durability: 4 });
    const state = makeSingleLocationState();
    const wolf = put(state, "g9", "player", "r0c0");
    const foe = put(state, "foe", "ai", "r0c0");
    applyDamage({
      state,
      amount: 1,
      attackerSide: "player",
      attackerInstId: wolf.instId,
      loc: "L0",
      damageKind: "action",
      candidateCreatureTargets: [foe.instId],
      enemySide: "ai",
    });
    expect(foe.bleed).toBeUndefined();
  });

  it("Beast: can't use equipment and can't gain Insight", () => {
    const state = makeSingleLocationState();
    const wolf = put(state, "g9", "player", "r0c0");
    expect(canHostEquipment(wolf)).toBe(false);
    applyBuff(state, wolf, { stat: "insight", amount: 2, scope: "turn" });
    expect(effectiveStat(state, wolf, "player", "L0", "insight")).toBe(0);
    applyBuff(state, wolf, { stat: "force", amount: 1, scope: "turn" });
    expect(effectiveStat(state, wolf, "player", "L0", "force")).toBe(2); // other stats still gain
  });
});

describe("g10 Rebel Harrier — displaces the creature across", () => {
  it("moves the creature across to an empty slot on its side, without using its move", () => {
    registerCreatureDef("foe");
    const state = makeSingleLocationState();
    state.currentEncounter!.phase = "main";
    const harrier = put(state, "g10", "player", "r0c0");
    const foe = put(state, "foe", "ai", "r0c0");
    runHarrierDisplace(state, harrier, "player", "L0");
    expect(foe.slots).toHaveLength(1);
    expect(foe.slots[0]).not.toBe("r0c0");
    expect(state.world.nodeState["L0"]!.sideSlots.ai.creatures["r0c0"]).toBeNull();
    const moved = state.currentEncounter!.locationData["L0"]?.movedThisTurn;
    expect(moved?.has(foe.instId) ?? false).toBe(false);
  });

  it("fizzles with nothing across", () => {
    const state = makeSingleLocationState();
    const harrier = put(state, "g10", "player", "r0c0");
    expect(() => runHarrierDisplace(state, harrier, "player", "L0")).not.toThrow();
  });
});

describe("g5 Rebel Outrider / g11 Feigned Retreat — stealth", () => {
  it("Outrider stealths another creature on your side here, not itself", () => {
    registerCreatureDef("ally");
    const state = makeSingleLocationState();
    const outrider = put(state, "g5", "player", "r0c0");
    const ally = put(state, "ally", "player", "r0c1");
    runOutriderStealth(state, outrider, "player", "L0");
    expect(ally.revealed).toBe(false);
    expect(outrider.revealed).toBe(true);
  });

  it("Feigned Retreat flips your Rebels face-down and leaves the rest", () => {
    registerCreatureDef("ally");
    const state = makeSingleLocationState();
    const harrier = put(state, "g10", "player", "r0c0");
    const outrider = put(state, "g5", "player", "r0c1");
    const wolf = put(state, "g9", "player", "r1c0");
    const other = put(state, "ally", "player", "r1c1");
    runFeignedRetreat(state, "player", "L0");
    expect(harrier.revealed).toBe(false);
    expect(outrider.revealed).toBe(false);
    expect(wolf.revealed).toBe(true);
    expect(other.revealed).toBe(true);
    expect(state.currentEncounter!.flipQueues.nextPhase).toHaveLength(2);
  });
});
