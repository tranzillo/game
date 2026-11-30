import { describe, it, expect, beforeEach } from "vitest";
import { registerGreenContent, _resetGreenContentFlag, runTameBeast } from "../src/data/green-content.ts";
import { firePresentSubscribers, registerPresentHandler } from "../src/engine/triggers.ts";
import { collectEncounterEndReclaim } from "../src/engine/piles.ts";
import { positionsOf } from "../src/engine/profile.ts";
import { getCard, registerCardDef } from "../src/engine/cards.ts";
import { placeAt } from "../src/engine/slots.ts";
import { spawnTokenAt } from "../src/engine/tokens.ts";
import type { CardInstance, GameState, Side, SlotKind } from "../src/engine/types.ts";
import { resetEngine, registerCreatureDef, makeSingleLocationState, spawn } from "./helpers.ts";

beforeEach(() => {
  resetEngine();
  _resetGreenContentFlag();
  registerGreenContent();
  registerCreatureDef("filler", { durability: 3 });
  registerCreatureDef("plain", { durability: 3 });
  registerCardDef({ defKey: "tokenWolf", name: "Wolf", type: "creature", force: 1, durability: 1, beast: true, text: "", costs: [] });
});

function put(state: GameState, defKey: string, side: Side, pos: string, kind: SlotKind = "creature"): CardInstance {
  const c = getCard(state.cards, spawn(state, defKey, side === "player" ? "playerDeck" : "aiDeck"));
  placeAt(state, side, "L0", kind, [pos], c, false);
  c.revealed = true;
  return c;
}
const creaturePos = (s: GameState) => positionsOf(s.world.nodeState["L0"]!.profile, "creature");
const actionPos = (s: GameState) => positionsOf(s.world.nodeState["L0"]!.profile, "action")[0]!;
const slots = (s: GameState, side: Side) => s.world.nodeState["L0"]!.sideSlots[side];

describe("g16 Tame Beast", () => {
  it("reroutes a Beast that flipped up on the other side to an empty slot on your side, then exits", () => {
    const state = makeSingleLocationState();
    const tame = put(state, "g16", "player", actionPos(state), "action");
    const wolf = put(state, "g9", "ai", creaturePos(state)[0]!);
    expect(runTameBeast(state, tame, "player", "L0", wolf)).toBe("tamed");
    expect(Object.values(slots(state, "player").creatures)).toContain(wolf.instId);
    expect(Object.values(slots(state, "ai").creatures)).not.toContain(wolf.instId);
    expect(Object.values(slots(state, "player").actions)).not.toContain(tame.instId);
    // On your side, so it joins your deck at encounter end.
    expect(collectEncounterEndReclaim(state, "player")).toContain(wolf.instId);
  });

  it("no room on your side: Tame Beast fizzles and exits, the Beast stays", () => {
    const state = makeSingleLocationState();
    for (const p of creaturePos(state)) put(state, "filler", "player", p);
    const tame = put(state, "g16", "player", actionPos(state), "action");
    const wolf = put(state, "g9", "ai", creaturePos(state)[0]!);
    expect(runTameBeast(state, tame, "player", "L0", wolf)).toBe("fizzled");
    expect(slots(state, "ai").creatures[creaturePos(state)[0]!]).toBe(wolf.instId);
    expect(Object.values(slots(state, "player").actions)).not.toContain(tame.instId);
  });

  it("only the next Beast: once it has left play it does nothing", () => {
    const state = makeSingleLocationState();
    const tame = put(state, "g16", "player", actionPos(state), "action");
    const [a, b] = creaturePos(state);
    const w1 = put(state, "g9", "ai", a!);
    const w2 = put(state, "g9", "ai", b!);
    expect(runTameBeast(state, tame, "player", "L0", w1)).toBe("tamed");
    expect(runTameBeast(state, tame, "player", "L0", w2)).toBe("gone");
    expect(slots(state, "ai").creatures[b!]).toBe(w2.instId);
  });

  it("tames a Beast token (tokens are created face-down and flip like any card)", () => {
    const state = makeSingleLocationState();
    const tame = put(state, "g16", "player", actionPos(state), "action");
    const token = spawnTokenAt(state, "tokenWolf", "ai", "L0", "creature", [creaturePos(state)[0]!])!.card;
    expect(token.isToken).toBe(true);
    expect(token.revealed).toBe(false);
    token.revealed = true; // its flip
    expect(runTameBeast(state, tame, "player", "L0", token)).toBe("tamed");
    expect(Object.values(slots(state, "player").creatures)).toContain(token.instId);
  });

  it("hears flip-ups from its action slot, and only the other side's Beasts", () => {
    const state = makeSingleLocationState();
    const tame = put(state, "g16", "player", actionPos(state), "action");
    const heard: string[] = [];
    // A probe proves the dispatcher now reaches lingering actions in action slots.
    registerPresentHandler("probe", (ctx) => heard.push(ctx.subscriber.defKey));
    registerCardDef({ defKey: "probeAction", name: "Probe", type: "action", text: "", persistent: true, costs: [], onPresent: [{ scope: "this-location", handler: "probe" }] });
    put(state, "probeAction", "ai", actionPos(state), "action");
    const plain = put(state, "plain", "ai", creaturePos(state)[0]!);
    firePresentSubscribers(state, { card: plain, side: "ai", loc: "L0", cardType: "creature" });
    expect(heard).toContain("probeAction");
    expect(tame.revealed).toBe(true); // a non-Beast flip doesn't use it up
    expect(Object.values(slots(state, "player").actions)).toContain(tame.instId);
  });
});
