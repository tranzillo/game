import { describe, it, expect, beforeEach } from "vitest";
import { endEncounterPiles, tearUpAllTokens } from "../src/engine/piles.ts";
import { spawnTokenAt } from "../src/engine/tokens.ts";
import { freshSideState } from "../src/engine/state.ts";
import { getCard } from "../src/engine/cards.ts";
import { placeAt } from "../src/engine/slots.ts";
import { resetEngine, registerCreatureDef, makeSingleLocationState, spawn } from "./helpers.ts";

beforeEach(resetEngine);

describe("tokens are torn up at encounter end (§29)", () => {
  it("spawned tokens carry the token flag", () => {
    registerCreatureDef("tok");
    const state = makeSingleLocationState();
    const res = spawnTokenAt(state, "tok", "player", "L0", "creature", ["r0c0"]);
    expect(res?.card.isToken).toBe(true);
  });

  it("tears up tokens in play, in piles and in location piles — and nothing else", () => {
    registerCreatureDef("tok");
    registerCreatureDef("real");
    const state = makeSingleLocationState();
    state.currentEncounter!.aiSide = freshSideState();
    const enc = state.currentEncounter!;

    const inPlay = spawnTokenAt(state, "tok", "player", "L0", "creature", ["r0c0"])!.card;
    const onAiSide = spawnTokenAt(state, "tok", "ai", "L0", "creature", ["r0c1"])!.card;
    const inDiscard = spawnTokenAt(state, "tok", "player", "L0", "creature", ["r1c0"])!.card;
    // Move one token to the discard and one to the location graveyard by hand.
    state.world.nodeState["L0"]!.sideSlots.player.creatures["r1c0"] = null;
    inDiscard.slots = [];
    enc.playerSide.discard.push(inDiscard.instId);
    const inLocPile = getCard(state.cards, spawn(state, "tok", "biome"));
    inLocPile.isToken = true;
    state.world.nodeState["L0"]!.locationPiles.graveyard.push(inLocPile.instId);

    const real = getCard(state.cards, spawn(state, "real"));
    placeAt(state, "player", "L0", "creature", ["r1c1"], real, false);
    const biomeReal = getCard(state.cards, spawn(state, "real", "biome"));
    state.world.nodeState["L0"]!.locationPiles.graveyard.push(biomeReal.instId);

    endEncounterPiles(state);

    for (const t of [inPlay, onAiSide, inDiscard, inLocPile]) {
      expect(state.trash).toContain(t.instId);
      expect(enc.playerSide.deck).not.toContain(t.instId);
      expect(enc.aiSide!.deck).not.toContain(t.instId);
    }
    expect(state.world.nodeState["L0"]!.sideSlots.ai.creatures["r0c1"]).toBeNull();
    expect(state.world.nodeState["L0"]!.locationPiles.graveyard).toEqual([biomeReal.instId]);
    expect(enc.playerSide.deck).toContain(real.instId);
    expect(state.trash).not.toContain(real.instId);
  });

  it("is idempotent", () => {
    registerCreatureDef("tok");
    const state = makeSingleLocationState();
    spawnTokenAt(state, "tok", "player", "L0", "creature", ["r0c0"]);
    expect(tearUpAllTokens(state)).toHaveLength(1);
    expect(tearUpAllTokens(state)).toHaveLength(0);
  });
});
