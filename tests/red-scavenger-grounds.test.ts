import { describe, it, expect, beforeEach } from "vitest";
import { registerRedContent, _resetRedContentFlag } from "../src/data/red-content.ts";
import { getCard } from "../src/engine/cards.ts";
import { placeAt } from "../src/engine/slots.ts";
import { fireFlipUpTrigger, firePresentSubscribers } from "../src/engine/triggers.ts";
import { effectiveStat } from "../src/engine/stats.ts";
import { isNodeConnected } from "../src/engine/connected.ts";
import { freshSideState } from "../src/engine/state.ts";
import type { CardInstance, GameState } from "../src/engine/types.ts";
import {
  resetEngine,
  registerCreatureDef,
  makeSingleLocationState,
  makeMultiLocationState,
  spawn,
} from "./helpers.ts";

beforeEach(() => {
  resetEngine();
  _resetRedContentFlag();
  registerRedContent();
});

describe("r15 Goblin Scavenger — junkyard swap", () => {
  function setup(): { state: GameState; scav: CardInstance } {
    const state = makeSingleLocationState();
    const scav = getCard(state.cards, spawn(state, "r15"));
    placeAt(state, "player", "L0", "creature", ["r0c0"], scav, false);
    scav.revealed = true;
    return { state, scav };
  }

  it("swaps a card from your junkyard with one from the junkyard here", () => {
    const { state, scav } = setup();
    const mine = getCard(state.cards, spawn(state, "r2")); // Crude Axe
    const theirs = getCard(state.cards, spawn(state, "r11", "aiDeck")); // Goblin Pike
    state.currentEncounter!.playerSide.junkyard.push(mine.instId);
    state.world.nodeState["L0"]!.locationPiles.junkyard.push(theirs.instId);

    fireFlipUpTrigger(state, scav, "player", "L0");

    expect(state.currentEncounter!.playerSide.junkyard).toEqual([theirs.instId]);
    expect(state.world.nodeState["L0"]!.locationPiles.junkyard).toEqual([mine.instId]);
  });

  it("fizzles when your junkyard is empty", () => {
    const { state, scav } = setup();
    const theirs = getCard(state.cards, spawn(state, "r11", "aiDeck"));
    state.world.nodeState["L0"]!.locationPiles.junkyard.push(theirs.instId);
    fireFlipUpTrigger(state, scav, "player", "L0");
    expect(state.world.nodeState["L0"]!.locationPiles.junkyard).toEqual([theirs.instId]);
    expect(state.currentEncounter!.playerSide.junkyard).toEqual([]);
  });

  it("fizzles when the junkyard here is empty", () => {
    const { state, scav } = setup();
    const mine = getCard(state.cards, spawn(state, "r2"));
    state.currentEncounter!.playerSide.junkyard.push(mine.instId);
    fireFlipUpTrigger(state, scav, "player", "L0");
    expect(state.currentEncounter!.playerSide.junkyard).toEqual([mine.instId]);
  });
});

describe("r16 Training Grounds — +1 Force to your creatures flipping up while connected", () => {
  // L0 is the encounter location. P is a node on the traveled path (status "encountered"); Q is
  // off the path.
  function setup(): GameState {
    const state = makeMultiLocationState(["L0", "P", "Q"]);
    state.currentEncounter!.locationNodeIds = ["L0"];
    state.currentEncounter!.aiSide = freshSideState();
    state.world.nodes.find((n) => n.id === "P")!.status = "encountered";
    state.world.nodes.find((n) => n.id === "Q")!.status = "unvisited";
    registerCreatureDef("c", { force: 1 });
    return state;
  }

  function grounds(state: GameState, loc: string, pos = "r0c0", side: "player" | "ai" = "player"): CardInstance {
    const g = getCard(state.cards, spawn(state, "r16", side === "player" ? "playerDeck" : "aiDeck"));
    placeAt(state, side, loc, "structure", [pos], g, false);
    g.revealed = true;
    return g;
  }

  function flipCreature(state: GameState, side: "player" | "ai" = "player"): CardInstance {
    const c = getCard(state.cards, spawn(state, "c", side === "player" ? "playerDeck" : "aiDeck"));
    placeAt(state, side, "L0", "creature", ["r0c0"], c, false);
    c.revealed = true;
    firePresentSubscribers(state, { card: c, side, loc: "L0", cardType: "creature" });
    return c;
  }

  const force = (state: GameState, c: CardInstance, side: "player" | "ai" = "player") =>
    effectiveStat(state, c, side, "L0", "force");

  it("connected = encounter locations plus the traveled path (player)", () => {
    const state = setup();
    expect(isNodeConnected(state, "player", "L0")).toBe(true);
    expect(isNodeConnected(state, "player", "P")).toBe(true);
    expect(isNodeConnected(state, "player", "Q")).toBe(false);
    expect(isNodeConnected(state, "ai", "P")).toBe(false);
  });

  it("buffs a creature on your side flipping up, from an encounter location", () => {
    const state = setup();
    grounds(state, "L0");
    expect(force(state, flipCreature(state))).toBe(2);
  });

  it("buffs from a node on your traveled path outside the encounter", () => {
    const state = setup();
    grounds(state, "P");
    expect(force(state, flipCreature(state))).toBe(2);
  });

  it("does nothing from a node off your path", () => {
    const state = setup();
    grounds(state, "Q");
    expect(force(state, flipCreature(state))).toBe(1);
  });

  it("doesn't buff the other side's creatures", () => {
    const state = setup();
    grounds(state, "L0");
    expect(force(state, flipCreature(state, "ai"), "ai")).toBe(1);
  });

  it("two connected Grounds stack", () => {
    const state = setup();
    grounds(state, "L0");
    grounds(state, "P");
    expect(force(state, flipCreature(state))).toBe(3);
  });

  it("a face-down Grounds does nothing", () => {
    const state = setup();
    grounds(state, "P").revealed = false;
    expect(force(state, flipCreature(state))).toBe(1);
  });
});
