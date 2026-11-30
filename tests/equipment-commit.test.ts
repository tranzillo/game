import { describe, it, expect, beforeEach } from "vitest";
import {
  canCommitEquipment,
  commitEquipmentFaceDown,
  equipHostsAt,
  resolveEquipmentFlip,
} from "../src/engine/equipment-commit.ts";
import { aiPickBestPlay } from "../src/engine/ai.ts";
import { aiCommitMainPlays } from "../src/store/ai-play.ts";
import { commitPendingForAdvance } from "../src/store/advance-helpers.ts";
import { collectEncounterEndReclaim } from "../src/engine/piles.ts";
import { findCardLocation } from "../src/engine/presence.ts";
import { freshSideState } from "../src/engine/state.ts";
import { getCard, registerCardDef } from "../src/engine/cards.ts";
import { placeAt, removeFrom } from "../src/engine/slots.ts";
import type { CardDef, CardInstance, GameState } from "../src/engine/types.ts";
import { resetEngine, registerCreatureDef, makeSingleLocationState, spawn } from "./helpers.ts";

beforeEach(resetEngine);

function registerEquipmentDef(defKey: string, opts: Partial<CardDef> = {}): void {
  registerCardDef({
    defKey,
    name: opts.name ?? defKey,
    type: "equipment",
    text: opts.text ?? "",
    costs: opts.costs ?? [],
    ...opts,
  });
}

/** A face-up creature in play on `side` at L0. */
function creatureInPlay(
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

function mainState(): GameState {
  const state = makeSingleLocationState();
  state.currentEncounter!.phase = "main";
  return state;
}

describe("equipHostsAt", () => {
  it("lists face-up creatures on the side, not face-down or Inert ones", () => {
    registerCreatureDef("c");
    registerCreatureDef("rock", { inert: true });
    const state = mainState();
    const up = creatureInPlay(state, "c", "player", "r0c0");
    const down = creatureInPlay(state, "c", "player", "r0c1");
    down.revealed = false;
    creatureInPlay(state, "rock", "player", "r1c0");
    expect(equipHostsAt(state, "player", "L0").map((h) => h.instId)).toEqual([up.instId]);
  });
});

describe("canCommitEquipment", () => {
  it("true in main onto a legal host with requirements met", () => {
    registerCreatureDef("c");
    registerEquipmentDef("axe");
    const state = mainState();
    const host = creatureInPlay(state, "c", "player", "r0c0");
    const axe = getCard(state.cards, spawn(state, "axe"));
    expect(canCommitEquipment(state, axe, "player", host, "L0")).toBe(true);
  });

  it("false outside main (permanents commit in main only)", () => {
    registerCreatureDef("c");
    registerEquipmentDef("axe");
    const state = mainState();
    state.currentEncounter!.phase = "combat";
    const host = creatureInPlay(state, "c", "player", "r0c0");
    const axe = getCard(state.cards, spawn(state, "axe"));
    expect(canCommitEquipment(state, axe, "player", host, "L0")).toBe(false);
  });

  it("false when requirements aren't met at the host's location", () => {
    registerCreatureDef("c", { force: 0, insight: 0 });
    registerEquipmentDef("book", { costs: [{ kind: "absolute", stat: "insight", amount: 1 }] });
    const state = mainState();
    const host = creatureInPlay(state, "c", "player", "r0c0");
    const book = getCard(state.cards, spawn(state, "book"));
    expect(canCommitEquipment(state, book, "player", host, "L0")).toBe(false);
  });

  it("false onto an opposing creature", () => {
    registerCreatureDef("c");
    registerEquipmentDef("axe");
    const state = mainState();
    const foe = creatureInPlay(state, "c", "ai", "r0c0");
    const axe = getCard(state.cards, spawn(state, "axe"));
    expect(canCommitEquipment(state, axe, "player", foe, "L0")).toBe(false);
  });
});

describe("one equipment per host", () => {
  it("a host with equipment attached can't take another", () => {
    registerCreatureDef("c");
    registerEquipmentDef("axe");
    const state = mainState();
    const host = creatureInPlay(state, "c", "player", "r0c0");
    const first = getCard(state.cards, spawn(state, "axe"));
    commitEquipmentFaceDown(state, first, "player", "L0", host.instId);
    resolveEquipmentFlip(state, first);
    const second = getCard(state.cards, spawn(state, "axe"));
    expect(canCommitEquipment(state, second, "player", host, "L0")).toBe(false);
  });

  it("pending and face-down equipment count toward the cap", () => {
    registerCreatureDef("c");
    registerEquipmentDef("axe");
    const state = mainState();
    const host = creatureInPlay(state, "c", "player", "r0c0");
    const pending = getCard(state.cards, spawn(state, "axe"));
    state.currentEncounter!.locationData["L0"]!.pending.equipment[host.instId] = [pending.instId];
    const second = getCard(state.cards, spawn(state, "axe"));
    expect(canCommitEquipment(state, second, "player", host, "L0")).toBe(false);

    commitPendingForAdvance(state); // now face-down
    expect(canCommitEquipment(state, second, "player", host, "L0")).toBe(false);
  });

  it("a second piece reaching an occupied host at flip fizzles", () => {
    registerCreatureDef("c");
    registerEquipmentDef("axe");
    const state = mainState();
    const host = creatureInPlay(state, "c", "player", "r0c0");
    const a = getCard(state.cards, spawn(state, "axe"));
    const b = getCard(state.cards, spawn(state, "axe"));
    commitEquipmentFaceDown(state, a, "player", "L0", host.instId);
    commitEquipmentFaceDown(state, b, "player", "L0", host.instId); // bypassing the commit gate
    expect(resolveEquipmentFlip(state, a)).toBe("attached");
    expect(resolveEquipmentFlip(state, b)).toBe("fizzled");
    expect(host.equipment).toEqual([a.instId]);
  });

  it("the AI equips a second creature instead of stacking", () => {
    registerCreatureDef("strong", { force: 3 });
    registerCreatureDef("weak", { force: 1 });
    registerEquipmentDef("axe");
    const state = mainState();
    state.currentEncounter!.aiSide = freshSideState();
    const strong = creatureInPlay(state, "strong", "ai", "r0c0");
    const weak = creatureInPlay(state, "weak", "ai", "r0c1");
    const a = getCard(state.cards, spawn(state, "axe", "aiDeck"));
    const b = getCard(state.cards, spawn(state, "axe", "aiDeck"));
    state.currentEncounter!.aiSide!.hand.push(a.instId, b.instId);
    expect(aiCommitMainPlays(state)).toBe(2);
    expect(a.equipCommit?.hostInstId).toBe(strong.instId);
    expect(b.equipCommit?.hostInstId).toBe(weak.instId);
  });
});

describe("face-down commit and flip", () => {
  it("commits face-down with a host-keyed chip, then attaches at flip and grants its pattern", () => {
    registerCreatureDef("c");
    registerEquipmentDef("axe", { grantsAttackPatterns: [{ kind: "cleave" }] });
    const state = mainState();
    const host = creatureInPlay(state, "c", "player", "r0c0");
    const axe = getCard(state.cards, spawn(state, "axe"));

    commitEquipmentFaceDown(state, axe, "player", "L0", host.instId);
    expect(axe.revealed).toBe(false);
    expect(findCardLocation(state, axe.instId)).toEqual({
      container: "faceDownEquipment",
      side: "player",
      loc: "L0",
      hostInstId: host.instId,
    });
    const chip = state.timeline.at(-1)!;
    expect(chip.kind).toBe("equipment");
    expect(chip.posKey).toBeNull();
    expect(chip.hostInstId).toBe(host.instId);

    expect(resolveEquipmentFlip(state, axe)).toBe("attached");
    expect(axe.attachedTo).toBe(host.instId);
    expect(axe.equipCommit).toBeUndefined();
    expect(host.equipment).toEqual([axe.instId]);
    expect(host.grantedPatterns.map((g) => g.pattern.kind)).toEqual(["cleave"]);
  });

  it("follows the host by instId when it moves within the location", () => {
    registerCreatureDef("c");
    registerEquipmentDef("axe");
    const state = mainState();
    const host = creatureInPlay(state, "c", "player", "r0c0");
    const axe = getCard(state.cards, spawn(state, "axe"));
    commitEquipmentFaceDown(state, axe, "player", "L0", host.instId);
    removeFrom(state, "player", "L0", "creature", host, false);
    placeAt(state, "player", "L0", "creature", ["r1c0"], host, false);
    expect(resolveEquipmentFlip(state, axe)).toBe("attached");
    expect(axe.attachedTo).toBe(host.instId);
  });

  it("fizzles to the junkyard when the host has left play", () => {
    registerCreatureDef("c");
    registerEquipmentDef("axe");
    const state = mainState();
    const host = creatureInPlay(state, "c", "player", "r0c0");
    const axe = getCard(state.cards, spawn(state, "axe"));
    commitEquipmentFaceDown(state, axe, "player", "L0", host.instId);
    removeFrom(state, "player", "L0", "creature", host, false);
    expect(resolveEquipmentFlip(state, axe)).toBe("fizzled");
    expect(axe.attachedTo).toBeUndefined();
    expect(state.currentEncounter!.playerSide.junkyard).toContain(axe.instId);
  });

  it("fizzles when the host is face-down at flip (not in play)", () => {
    registerCreatureDef("c");
    registerEquipmentDef("axe");
    const state = mainState();
    const host = creatureInPlay(state, "c", "player", "r0c0");
    const axe = getCard(state.cards, spawn(state, "axe"));
    commitEquipmentFaceDown(state, axe, "player", "L0", host.instId);
    host.revealed = false;
    expect(resolveEquipmentFlip(state, axe)).toBe("fizzled");
  });

  it("reclaims face-down equipment into the deck at encounter end", () => {
    registerCreatureDef("c");
    registerEquipmentDef("axe");
    const state = mainState();
    const host = creatureInPlay(state, "c", "player", "r0c0");
    const axe = getCard(state.cards, spawn(state, "axe"));
    commitEquipmentFaceDown(state, axe, "player", "L0", host.instId);
    expect(collectEncounterEndReclaim(state, "player")).toContain(axe.instId);
  });
});

describe("player pending equipment", () => {
  it("commits face-down when the play window closes", () => {
    registerCreatureDef("c");
    registerEquipmentDef("axe");
    const state = mainState();
    const host = creatureInPlay(state, "c", "player", "r0c0");
    const axe = getCard(state.cards, spawn(state, "axe"));
    state.currentEncounter!.locationData["L0"]!.pending.equipment[host.instId] = [axe.instId];

    commitPendingForAdvance(state);

    expect(state.currentEncounter!.locationData["L0"]!.pending.equipment[host.instId]).toBeUndefined();
    expect(axe.equipCommit).toEqual({ hostInstId: host.instId, side: "player", loc: "L0" });
    expect(state.timeline.at(-1)!.hostInstId).toBe(host.instId);
  });
});

describe("AI equipment commits", () => {
  function aiState(): GameState {
    const state = mainState();
    state.currentEncounter!.aiSide = freshSideState();
    return state;
  }

  it("picks its strongest face-up creature as the host", () => {
    registerCreatureDef("weak", { force: 1 });
    registerCreatureDef("strong", { force: 3 });
    registerEquipmentDef("axe");
    const state = aiState();
    creatureInPlay(state, "weak", "ai", "r0c0");
    const strong = creatureInPlay(state, "strong", "ai", "r0c1");
    const axe = getCard(state.cards, spawn(state, "axe", "aiDeck"));
    state.currentEncounter!.aiSide!.hand.push(axe.instId);

    const best = aiPickBestPlay(state);
    expect(best?.kind).toBe("equipment");
    expect(best && best.kind === "equipment" ? best.hostInstId : null).toBe(strong.instId);
  });

  it("commits it face-down from hand", () => {
    registerCreatureDef("c");
    registerEquipmentDef("axe");
    const state = aiState();
    const host = creatureInPlay(state, "c", "ai", "r0c0");
    const axe = getCard(state.cards, spawn(state, "axe", "aiDeck"));
    state.currentEncounter!.aiSide!.hand.push(axe.instId);

    expect(aiCommitMainPlays(state)).toBe(1);
    expect(state.currentEncounter!.aiSide!.hand).not.toContain(axe.instId);
    expect(axe.equipCommit).toEqual({ hostInstId: host.instId, side: "ai", loc: "L0" });
  });

  it("doesn't equip when it has no face-up creature", () => {
    registerCreatureDef("c");
    registerEquipmentDef("axe");
    const state = aiState();
    const down = creatureInPlay(state, "c", "ai", "r0c0");
    down.revealed = false;
    const axe = getCard(state.cards, spawn(state, "axe", "aiDeck"));
    state.currentEncounter!.aiSide!.hand.push(axe.instId);
    expect(aiPickBestPlay(state)).toBeNull();
  });
});
