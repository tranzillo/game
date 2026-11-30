import { describe, it, expect, beforeEach } from "vitest";
import { registerGreenContent, _resetGreenContentFlag, runHarrierDisplace } from "../src/data/green-content.ts";
import {
  emptyUnhazardedSlots,
  hazardAt,
  placeHazardOnRandomEmptySlot,
  triggerHazardsOnEnter,
} from "../src/engine/hazards.ts";
import { moveCreature } from "../src/engine/movement.ts";
import { applyDamage } from "../src/engine/damage.ts";
import { attachEquipment } from "../src/engine/equipment.ts";
import { collectEncounterEndReclaim, leavePlay } from "../src/engine/piles.ts";
import { positionsOf } from "../src/engine/profile.ts";
import { freshSideState } from "../src/engine/state.ts";
import { getCard, registerCardDef } from "../src/engine/cards.ts";
import { placeAt } from "../src/engine/slots.ts";
import type { CardInstance, GameState, Side, SlotKind } from "../src/engine/types.ts";
import { resetEngine, registerCreatureDef, makeSingleLocationState, spawn } from "./helpers.ts";

beforeEach(() => {
  resetEngine();
  _resetGreenContentFlag();
  registerGreenContent();
});

function put(
  state: GameState,
  defKey: string,
  side: Side,
  pos: string,
  kind: SlotKind = "creature",
  revealed = true,
): CardInstance {
  const c = getCard(state.cards, spawn(state, defKey, side === "player" ? "playerDeck" : "aiDeck"));
  placeAt(state, side, "L0", kind, [pos], c, false);
  c.revealed = revealed;
  return c;
}

function creaturePositions(state: GameState): string[] {
  return positionsOf(state.world.nodeState["L0"]!.profile, "creature");
}

function actionPos(state: GameState): string {
  return positionsOf(state.world.nodeState["L0"]!.profile, "action")[0]!;
}

/** Fill every AI creature slot except `keep` with filler creatures. */
function fillAiExcept(state: GameState, keep: string[]): void {
  for (const p of creaturePositions(state)) if (!keep.includes(p)) put(state, "filler", "ai", p);
}

describe("hazards — Throw Caltrops", () => {
  beforeEach(() => {
    registerCreatureDef("filler", { durability: 3 });
    registerCreatureDef("foe", { durability: 3 });
  });

  it("lands on a random empty slot on the other side, never an occupied or already-hazarded one", () => {
    const state = makeSingleLocationState();
    const [a, b] = creaturePositions(state);
    fillAiExcept(state, [a!, b!]);
    expect(placeHazardOnRandomEmptySlot(state, "caltrops", "ai", "L0")).not.toBeNull();
    const second = placeHazardOnRandomEmptySlot(state, "caltrops", "ai", "L0");
    expect([a, b]).toContain(second);
    expect(hazardAt(state, "ai", "L0", a!)).not.toBeNull();
    expect(hazardAt(state, "ai", "L0", b!)).not.toBeNull();
    // Full: the third fizzles.
    expect(emptyUnhazardedSlots(state, "ai", "L0")).toHaveLength(0);
    expect(placeHazardOnRandomEmptySlot(state, "caltrops", "ai", "L0")).toBeNull();
  });

  it("a face-down card occupies its slot — no hazard goes under it", () => {
    const state = makeSingleLocationState();
    const [a, b] = creaturePositions(state);
    fillAiExcept(state, [a!, b!]);
    put(state, "foe", "ai", a!, "creature", false);
    expect(placeHazardOnRandomEmptySlot(state, "caltrops", "ai", "L0")).toBe(b);
  });

  it("moving into it: 1 damage and 1 bleed, then the hazard is gone", () => {
    const state = makeSingleLocationState();
    const [a, b] = creaturePositions(state);
    fillAiExcept(state, [a!, b!]);
    const foe = put(state, "foe", "ai", a!);
    placeHazardOnRandomEmptySlot(state, "caltrops", "ai", "L0"); // only b is empty
    moveCreature({ state, card: foe, side: "ai", loc: "L0", toPositions: [b!], enforceTurnLimit: false });
    expect(foe.durability).toBe(2); // 3 - 1 damage; max now 2
    expect(foe.bleed).toBe(1);
    expect(hazardAt(state, "ai", "L0", b!)).toBeNull();
    // A second creature entering the same slot later is unharmed.
    moveCreature({ state, card: foe, side: "ai", loc: "L0", toPositions: [a!], enforceTurnLimit: false });
    const other = put(state, "foe", "ai", b!);
    triggerHazardsOnEnter(state, other, "ai", "L0");
    expect(other.durability).toBe(3);
  });

  it("summoned into it (flip-up enter) can die from it; no bleed on a dead creature", () => {
    registerCreatureDef("frail", { durability: 1 });
    const state = makeSingleLocationState();
    const [a] = creaturePositions(state);
    fillAiExcept(state, [a!]);
    placeHazardOnRandomEmptySlot(state, "caltrops", "ai", "L0");
    const frail = put(state, "frail", "ai", a!);
    triggerHazardsOnEnter(state, frail, "ai", "L0");
    expect(frail.durability).toBe(0);
    expect(frail.pendingLeavePile).not.toBeNull();
    expect(frail.bleed).toBeUndefined();
  });

  it("Inert takes the damage but can't bleed", () => {
    registerCreatureDef("wall", { durability: 3, inert: true });
    const state = makeSingleLocationState();
    const [a] = creaturePositions(state);
    fillAiExcept(state, [a!]);
    placeHazardOnRandomEmptySlot(state, "caltrops", "ai", "L0");
    const wall = put(state, "wall", "ai", a!);
    triggerHazardsOnEnter(state, wall, "ai", "L0");
    expect(wall.durability).toBe(2);
    expect(wall.bleed).toBeUndefined();
  });

  it("Harrier pushes the creature across onto the caltrops", () => {
    const state = makeSingleLocationState();
    state.currentEncounter!.phase = "main";
    const [a, b] = creaturePositions(state);
    const harrier = put(state, "g10", "player", a!);
    fillAiExcept(state, [a!, b!]);
    const foe = put(state, "foe", "ai", a!); // across from the Harrier
    placeHazardOnRandomEmptySlot(state, "caltrops", "ai", "L0"); // only b is empty
    runHarrierDisplace(state, harrier, "player", "L0");
    expect(foe.slots).toEqual([b]);
    expect(foe.bleed).toBe(1);
    expect(foe.durability).toBe(2);
  });
});

describe("Reroute — the next non-token card on the other side here to leave play", () => {
  beforeEach(() => {
    registerCreatureDef("foe", { durability: 2 });
    registerCreatureDef("mine", { durability: 2 });
  });

  function setup(): { state: GameState; reroute: CardInstance } {
    const state = makeSingleLocationState();
    state.currentEncounter!.aiSide = freshSideState();
    const reroute = put(state, "g13", "player", actionPos(state), "action");
    return { state, reroute };
  }

  it("a dying enemy creature goes to your discard, and the Reroute leaves its slot", () => {
    const { state, reroute } = setup();
    const [a] = creaturePositions(state);
    const foe = put(state, "foe", "ai", a!);
    leavePlay(state, foe, "ai", "L0", "creatureDied");
    const player = state.currentEncounter!.playerSide!;
    expect(player.discard).toContain(foe.instId);
    expect(player.discard).toContain(reroute.instId);
    expect(state.currentEncounter!.aiSide!.graveyard).not.toContain(foe.instId);
    expect(state.world.nodeState["L0"]!.sideSlots.player.actions[actionPos(state)]).toBeNull();
    expect(foe.origin).toBe("aiDeck"); // provenance unchanged
  });

  it("catches only the next one", () => {
    const { state } = setup();
    const [a, b] = creaturePositions(state);
    const first = put(state, "foe", "ai", a!);
    const second = put(state, "foe", "ai", b!);
    leavePlay(state, first, "ai", "L0", "creatureDied");
    leavePlay(state, second, "ai", "L0", "creatureDied");
    expect(state.currentEncounter!.playerSide!.discard).not.toContain(second.instId);
  });

  it("an enemy action resolving here counts as leaving play", () => {
    registerCardDef({ defKey: "foeAct", name: "foeAct", type: "action", text: "", costs: [] });
    const { state } = setup();
    const act = put(state, "foeAct", "ai", actionPos(state), "action");
    leavePlay(state, act, "ai", "L0", "actionResolved");
    expect(state.currentEncounter!.playerSide!.discard).toContain(act.instId);
  });

  it("ignores tokens, your own cards, and waits while face-down", () => {
    registerCreatureDef("tok", { durability: 1 });
    const { state, reroute } = setup();
    const [a, b, c] = creaturePositions(state);
    const tok = put(state, "tok", "ai", a!);
    tok.isToken = true;
    leavePlay(state, tok, "ai", "L0", "creatureDied");
    const mine = put(state, "mine", "player", b!);
    leavePlay(state, mine, "player", "L0", "creatureDied");
    expect(state.world.nodeState["L0"]!.sideSlots.player.actions[actionPos(state)]).toBe(reroute.instId);

    reroute.revealed = false;
    const foe = put(state, "foe", "ai", c!);
    leavePlay(state, foe, "ai", "L0", "creatureDied");
    expect(state.currentEncounter!.playerSide!.discard).not.toContain(foe.instId);
  });

  it("a host's equipment isn't caught along with the host", () => {
    registerCardDef({ defKey: "blade", name: "blade", type: "equipment", text: "", costs: [] });
    const { state } = setup();
    const [a] = creaturePositions(state);
    const foe = put(state, "foe", "ai", a!);
    const blade = getCard(state.cards, spawn(state, "blade", "aiDeck"));
    blade.revealed = true;
    attachEquipment(state, blade, foe);
    leavePlay(state, foe, "ai", "L0", "creatureDied");
    const discard = state.currentEncounter!.playerSide!.discard;
    expect(discard).toContain(foe.instId);
    expect(discard).not.toContain(blade.instId);
  });

  it("the death preview shows the discard; the rerouted card reshuffles into your deck", () => {
    const { state } = setup();
    const [a] = creaturePositions(state);
    const foe = put(state, "foe", "ai", a!);
    applyDamage({
      state,
      amount: 5,
      attackerSide: "player",
      attackerInstId: null,
      loc: "L0",
      damageKind: "action",
      candidateCreatureTargets: [foe.instId],
      enemySide: "ai",
    });
    expect(foe.pendingLeavePile).toBe("discard");
    leavePlay(state, foe, "ai", "L0", "creatureDied");
    expect(collectEncounterEndReclaim(state, "player")).toContain(foe.instId);
  });
});
