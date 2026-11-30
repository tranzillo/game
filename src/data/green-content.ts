// Green card content — Phase M.3 port (slice 1).
//
// Contract: REBUILD_PLAN Phase M. Ported from archive/v0-prototype/src/data/cards.js, re-
// implemented per the locked design.
//
// Ported subset (Phase M.3 slice 1):
//   g3  Rebel Sapper           — deathwish: spawn Explosive Trap on friendly front row
//   g4  Slinger                — ranged-only creature; consumes ammo from this side's stockpile
//   g6  Forage                 — action: add 2 ammo to your stockpile here (flat, 2026-11-26)
//   g8  Rebel Saboteur         — flip-up: spawn Explosive Trap on opposing front row
//   g_trap Explosive Trap      — token. Inert. Deathwish: damage same-side adjacents + melee
//                                attackers this turn.
//
//
// Green pool (CARD_DESIGN *Green pool*, 2026-11-26):
//   g5  Rebel Outrider   — flip-up: stealth another creature on your side here
//   g9  Briar Wolf       — Wolf, Beast. Combat damage it deals gives 1 bleed
//   g10 Rebel Harrier    — flip-up: move the creature across to a random empty slot on its side
//   g11 Feigned Retreat  — action: Rebels on your side here flip face-down
//   g12 Throw Caltrops   — action: a random empty slot on the other side here becomes a hazard
//   g13 Reroute          — lingering action: next non-token card on the other side here to
//                          leave play goes to your discard
//   g14 Aimed Shot       — action: a ranged creature of yours here makes a ranged attack + bleed
//   g15 Shortbow         — equipment: the wielder gains a 1F ranged attack (sets Force off the front row)
//   g16 Tame Beast       — lingering action: reroutes the next Beast on the other side that flips
//                          up here to your side here (packaged with Briar Wolf)
//
// Sapper, Saboteur and Explosive Trap are retired from the Green pool (2026-11-26) but still
// defined here for the enemy placeholder deck and their tests; removal waits for the cleanup pass.
// Not built yet: Pathfinder (extra move — the movement system allows one move per creature),
// Rebel Runner (cross-location move), Rebel Marksman (snipe), Supply Depot.

import { registerCardDef } from "../engine/cards.ts";
import {
  registerFlipUpHandler,
  registerLeavePlayHandler,
  registerPresentHandler,
} from "../engine/triggers.ts";
import { acquireCardTo } from "../engine/acquisition.ts";
import { exitPersistentAction } from "../engine/persistent-actions.ts";
import { queueResolutionBeat } from "../store/present-span.ts";
import { applyDamage, type DamageResult } from "../engine/damage.ts";
import { applyBleed } from "../engine/bleed.ts";
import { spendAmmo, usablePatterns } from "../engine/combat-eligibility.ts";
import { patternTargets } from "../engine/pattern-targets.ts";
import { effectiveStat } from "../engine/stats.ts";
import { recordSummonerDamage } from "../engine/retreat.ts";
import { adjacentSameSide, column } from "../engine/profile.ts";
import { opponentOf } from "../engine/sides.ts";
import { friendlyCreatureTargets, isTargetableId, primaryTargetInFront } from "../engine/targeting.ts";
import { stealthCard } from "../engine/stealth.ts";
import { placeHazardOnRandomEmptySlot } from "../engine/hazards.ts";
import { moveCreature } from "../engine/movement.ts";
import { positionsOf } from "../engine/profile.ts";
import { getCardDef } from "../engine/cards.ts";
import type { CardInstance, GameState, Side } from "../engine/types.ts";
import { spawnTokenAt } from "../engine/tokens.ts";
import { queueDeathDrain } from "../store/death-drain.ts";

let registered = false;

export function _resetGreenContentFlag(): void {
  registered = false;
}

export function registerGreenContent(): void {
  if (registered) return;
  registered = true;

  // ---------- Creatures ----------

  // g3 — Rebel Sapper. 1F/2D. Deathwish: leave an Explosive Trap in its slot (the trap IS the
  // corpse — it takes the slot the Sapper died in, whatever row that was).
  registerCardDef({
    defKey: "g3",
    name: "Rebel Sapper",
    type: "creature",
    tribe: "rebel",
    text: "Deathwish: leave an Explosive Trap in this slot.",
    costs: [{ kind: "absolute", stat: "force", amount: 1 }],
    force: 1,
    tempo: 0,
    durability: 2,
    onLeavePlay: "sapperDropTrap",
    attackPatterns: [{ kind: "default" }],
  });

  // g4 — Slinger. 1F/1T/2D. Ranged. Fires from any row with ammo at this loc. Untribed
  // (Green pool 2026-11-26: not every Green creature is a Rebel).
  registerCardDef({
    defKey: "g4",
    name: "Slinger",
    type: "creature",
    text: "Ranged.",
    costs: [],
    force: 1,
    tempo: 1,
    durability: 2,
    attackPatterns: [{ kind: "ranged", ammoCost: 1 }],
  });

  // g8 — Rebel Saboteur. 1F/1T/2D. Flip-up: drop an Explosive Trap on the opposing front row.
  registerCardDef({
    defKey: "g8",
    name: "Rebel Saboteur",
    type: "creature",
    tribe: "rebel",
    text: "Flip-up: drop an Explosive Trap on the opposing front row here.",
    costs: [{ kind: "absolute", stat: "force", amount: 1 }],
    force: 1,
    tempo: 1,
    durability: 2,
    onFlipUp: "saboteurDropTrap",
    attackPatterns: [{ kind: "default" }],
  });

  // g_trap — Explosive Trap. Inert token, 1D. Deathwish: damage adjacent friendlies + any creature
  // that melee'd this trap this turn.
  registerCardDef({
    defKey: "g_trap",
    name: "Explosive Trap",
    type: "creature",
    text: "Inert. Deathwish: deal 2 to adjacent friendlies + any creature that melee'd this on this turn.",
    costs: [],
    force: 0,
    tempo: 0,
    durability: 1,
    inert: true,
    onLeavePlay: "explosiveTrapDeathwish",
    attackPatterns: [{ kind: "default" }],
  });

  // ---------- Actions ----------

  // g6 — Forage. Action. Add 2 ammo to your stockpile here. (The old escalating cost was dropped
  // 2026-11-26 — it did little in a singleton deck.)
  registerCardDef({
    defKey: "g6",
    name: "Forage",
    type: "action",
    text: "Add 2 ammo to your stockpile here.",
    costs: [],
    onFlipUp: "forageAddAmmo",
  });

  // g5 — Rebel Outrider. 2T, 2F/2T/3D. On flip-up: stealth another creature on your side here
  // (random among your other face-up creatures here). It flips back up at the next phase's flip.
  registerCardDef({
    defKey: "g5",
    name: "Rebel Outrider",
    type: "creature",
    tribe: "rebel",
    text: "On flip-up: stealth another creature on your side here.",
    costs: [{ kind: "absolute", stat: "tempo", amount: 2 }],
    force: 2,
    tempo: 2,
    durability: 3,
    onFlipUp: "outriderStealth",
    attackPatterns: [{ kind: "default" }],
  });

  // g9 — Briar Wolf. 1T, 1F/2T/2D. Tribe Wolf; Beast keyword (no Insight gain, no equipment, no
  // piloting). Combat damage it deals gives the damaged creature 1 bleed.
  registerCardDef({
    defKey: "g9",
    name: "Briar Wolf",
    type: "creature",
    tribe: "wolf",
    text: "Beast. When this damages a creature in combat, that creature gets 1 bleed.",
    costs: [{ kind: "absolute", stat: "tempo", amount: 1 }],
    force: 1,
    tempo: 2,
    durability: 2,
    beast: true,
    bleedOnCombatDamage: 1,
    attackPatterns: [{ kind: "default" }],
  });

  // g10 — Rebel Harrier. Free, 1F/1T/2D. On flip-up: move the creature across from this to a
  // random empty slot on its side. Forced move — doesn't use that creature's move this turn.
  registerCardDef({
    defKey: "g10",
    name: "Rebel Harrier",
    type: "creature",
    tribe: "rebel",
    text: "On flip-up: move the creature across from this to a random empty slot on its side.",
    costs: [],
    force: 1,
    tempo: 1,
    durability: 2,
    onFlipUp: "harrierDisplace",
    attackPatterns: [{ kind: "default" }],
  });

  // g11 — Feigned Retreat. Action, 1T. Rebels on your side here flip face-down (stealth). They
  // flip back up at the next phase's flip, and their flip-up effects fire again.
  registerCardDef({
    defKey: "g11",
    name: "Feigned Retreat",
    type: "action",
    text: "Rebels on your side here flip face-down.",
    costs: [{ kind: "absolute", stat: "tempo", amount: 1 }],
    onFlipUp: "feignedRetreat",
  });

  // g12 — Throw Caltrops. Action, 1T. A random empty slot on the other side here becomes a
  // hazard. The first creature to enter it (summoned or moved in) takes 1 damage and 1 bleed,
  // then the hazard is removed. The action itself leaves its slot once it resolves.
  registerCardDef({
    defKey: "g12",
    name: "Throw Caltrops",
    type: "action",
    text: "A random empty slot on the other side here becomes a hazard. The first creature to enter it takes 1 damage and 1 bleed, then the hazard is removed.",
    costs: [{ kind: "absolute", stat: "tempo", amount: 1 }],
    onFlipUp: "throwCaltrops",
  });

  // g13 — Reroute. Action, 1T. Green's acquisition verb. Lingering: waits face-up in your action
  // slot here until the next non-token card on the other side here leaves play, which goes to
  // your discard pile instead. See engine/reroute.ts.
  registerCardDef({
    defKey: "g13",
    name: "Reroute",
    type: "action",
    text: "The next non-token card on the other side here to leave play goes to your discard pile instead.",
    costs: [{ kind: "absolute", stat: "tempo", amount: 1 }],
    persistent: true,
    reroute: true,
  });

  // g16 — Tame Beast. Action, 2T. A Reroute: lingers face-up in your action slot here and watches
  // flip-ups. When a Beast on the other side flips up here (its own flip resolves normally, on its
  // own side), Tame Beast reroutes it to a random empty creature slot on your side here, then
  // exits. No room: Tame Beast fizzles (exits); the Beast stays. Starter package with Briar Wolf —
  // the Wolf is in your deck because your fast creatures worked together to capture it.
  registerCardDef({
    defKey: "g16",
    name: "Tame Beast",
    type: "action",
    text: "Reroute the next Beast on the other side that flips up here to your side here.",
    costs: [{ kind: "absolute", stat: "tempo", amount: 2 }],
    persistent: true,
    onPresent: [{ scope: "this-location", filter: { cardType: "creature" }, handler: "tameBeast" }],
  });

  // g14 — Aimed Shot. Action, 1T. A ranged creature on your side here (random among those that
  // could fire now: face-up, awake, enough ammo) makes a ranged attack, using ammo. The
  // creature it damages gets 1 bleed. Does nothing without such a creature — an effect
  // condition, not a requirement. It's an attack: on-attack effects apply; thorns don't (ranged).
  registerCardDef({
    defKey: "g14",
    name: "Aimed Shot",
    type: "action",
    text: "A ranged creature on your side here makes a ranged attack (uses ammo). The creature it damages gets 1 bleed.",
    costs: [{ kind: "absolute", stat: "tempo", amount: 1 }],
    onFlipUp: "aimedShot",
  });

  // g15 — Shortbow. Equipment, free. The wielder gains a 1F ranged attack (1 ammo per shot) that
  // overrides whatever is printed (§30 ranged equipment sets Force). Off the front row the
  // wielder's Force is 1 — on the card, toward Force here, and per shot, unaffected by buffs. In
  // the front row it swings melee at its own Force.
  registerCardDef({
    defKey: "g15",
    name: "Shortbow",
    type: "equipment",
    text: "Equip. The wielder gains a 1F ranged attack.",
    costs: [],
    grantsAttackPatterns: [{ kind: "ranged", ammoCost: 1, setDamage: 1 }],
  });

  // ---------- Handlers ----------

  // sapperDropTrap — g3 deathwish. The trap IS the corpse: spawn a g_trap in the exact slot the
  // Sapper left play from (its own side, same position) — wherever it died, not front-row-anchored.
  // The slot is captured now (the leave-play trigger fires before slot removal); the spawn runs on
  // a later beat, after the Sapper has vacated, so the slot is free. spawnTokenAt fizzles if it
  // somehow got re-occupied.
  registerLeavePlayHandler("sapperDropTrap", (ctx) => {
    const vacatedSlots = [...ctx.card.slots];
    queueResolutionBeat(260, () => {
      spawnTokenAt(ctx.state, "g_trap", ctx.side, ctx.loc, "creature", vacatedSlots);
    });
  });

  // saboteurDropTrap — g8 flip-up. Spawn a g_trap on the OPPOSING front row, in the Saboteur's
  // column (across), per the same column-anchored "here" rule combat targeting uses. spawnTokenAt
  // fizzles if that slot is occupied.
  registerFlipUpHandler("saboteurDropTrap", (ctx) => {
    const anchor = ctx.card.slots[0];
    queueResolutionBeat(280, () => {
      const ns = ctx.state.world.nodeState[ctx.loc];
      if (!ns || anchor == null) return;
      // The front-row cell in the Saboteur's column (across-targeting "here"): column() returns
      // the column front-to-back, so [0] is its front-row position.
      const dest = column(ns.profile, "creature", anchor)[0];
      if (dest == null) return;
      spawnTokenAt(ctx.state, "g_trap", opponentOf(ctx.side), ctx.loc, "creature", [dest]);
    });
  });

  // explosiveTrapDeathwish — g_trap leave-play. Deal 2 damage to:
  //   - same-side creatures adjacent to where the trap was, AND
  //   - any creature that dealt melee damage to this trap this turn (regardless of position).
  // The trap is still in its slot when the deathwish fires (per leavePlay ordering: trigger
  // fires before container removal), so we can read its position to compute adjacency.
  registerLeavePlayHandler("explosiveTrapDeathwish", (ctx) => {
    const ns = ctx.state.world.nodeState[ctx.loc];
    if (!ns) return;
    // Compute adjacency from the trap's current slot positions (multi-slot would expand here;
    // g_trap is single-slot).
    const friendlySlots = ns.sideSlots[ctx.side].creatures;
    const targets = new Set<number>();
    for (const pos of ctx.card.slots) {
      for (const adj of adjacentSameSide(ns.profile, "creature", pos)) {
        const id = friendlySlots[adj];
        // Only face-up adjacents are valid targets — a face-down committed neighbor hasn't
        // entered play and can't be damaged (targetability rule).
        if (id != null && id !== ctx.card.instId && isTargetableId(ctx.state, id)) targets.add(id);
      }
    }
    // Add any melee attackers this turn.
    for (const id of ctx.card.meleeAttackersThisTurn) {
      if (id !== ctx.card.instId) targets.add(id);
    }
    if (targets.size === 0) return;

    queueResolutionBeat(280, () => {
      // Apply 2 damage to each target. Use single-target applyDamage per target (not multi-each)
      // since each hit is its own damage event.
      for (const targetId of targets) {
        applyDamage({
          state: ctx.state,
          amount: 2,
          attackerSide: ctx.side,
          attackerInstId: null, // trap is the source but treated as sourceless (no thorns)
          loc: ctx.loc,
          damageKind: "deathwish",
          candidateCreatureTargets: [targetId],
          enemySide: ctx.side, // same-side adjacents = friendly fire; enemy-side attackers handled below
          isFriendlyFire: true,
        });
      }
      queueDeathDrain();
    });
  });

  // forageAddAmmo — g6 action. Add 2 ammo to your stockpile at this loc.
  registerFlipUpHandler("forageAddAmmo", (ctx) => {
    queueResolutionBeat(240, () => {
      const ns = ctx.state.world.nodeState[ctx.loc];
      if (!ns) return;
      ns.ammo[ctx.side] += 2;
    });
  });

  // outriderStealth — g5 flip-up. Stealth a random other face-up creature on your side here.
  registerFlipUpHandler("outriderStealth", (ctx) => {
    queueResolutionBeat(260, () => runOutriderStealth(ctx.state, ctx.card, ctx.side, ctx.loc));
  });

  // feignedRetreat — g11 action. Every face-up Rebel on your side here flips face-down.
  registerFlipUpHandler("feignedRetreat", (ctx) => {
    queueResolutionBeat(260, () => runFeignedRetreat(ctx.state, ctx.side, ctx.loc));
  });

  // aimedShot — g14 action. See runAimedShot. The shooter glows and the target flashes, as in a
  // combat swing; a death drains inside the action's span.
  registerFlipUpHandler("aimedShot", (ctx) => {
    queueResolutionBeat(280, () => {
      const shot = runAimedShot(ctx.state, ctx.side, ctx.loc);
      const enc = ctx.state.currentEncounter;
      if (!shot || !enc) return;
      enc.swingingAttackerInstId = shot.shooter.instId;
      if (shot.result.target.kind === "creature" && shot.result.target.creatureInstId != null) {
        enc.swingHitTargetInstId = shot.result.target.creatureInstId;
      }
      queueResolutionBeat(240, () => {
        const e = ctx.state.currentEncounter;
        if (e) {
          e.swingingAttackerInstId = null;
          e.swingHitTargetInstId = null;
        }
        queueDeathDrain();
      });
    });
  });

  // tameBeast — g16. Hears every creature flip-up here; acts on the other side's Beasts. Its own
  // beat, queued after the Beast's flip-up beats, so the Beast finishes flipping on its side first.
  registerPresentHandler("tameBeast", (ctx) => {
    if (ctx.event.side === ctx.subscriberSide) return;
    if (!getCardDef(ctx.event.card.defKey).beast) return;
    queueResolutionBeat(260, () =>
      runTameBeast(ctx.state, ctx.subscriber, ctx.subscriberSide, ctx.subscriberLoc, ctx.event.card),
    );
  });

  // throwCaltrops — g12 action. Fizzles if the other side has no empty slot without a hazard.
  registerFlipUpHandler("throwCaltrops", (ctx) => {
    queueResolutionBeat(260, () =>
      placeHazardOnRandomEmptySlot(ctx.state, "caltrops", opponentOf(ctx.side), ctx.loc),
    );
  });

  // harrierDisplace — g10 flip-up. See runHarrierDisplace.
  registerFlipUpHandler("harrierDisplace", (ctx) => {
    queueResolutionBeat(260, () => {
      runHarrierDisplace(ctx.state, ctx.card, ctx.side, ctx.loc);
      queueDeathDrain(); // a push onto a hazard can kill
    });
  });
}

// ---------- Shared effect logic (exported for tests) ----------

/**
 * Tame Beast's reroute: move `beast` (just flipped up on the other side here) to a random empty
 * creature slot on `side` here, then Tame Beast exits. Returns "tamed", "fizzled" (no room, or
 * the Beast is already gone — Tame Beast exits, the Beast is untouched), or "gone" (Tame Beast
 * already left play, e.g. it caught an earlier Beast this flip). A multi-slot Beast fizzles for
 * now: no footprint search here, and no multi-slot Beasts exist.
 */
export function runTameBeast(
  state: GameState,
  tame: CardInstance,
  side: Side,
  loc: string,
  beast: CardInstance,
): "tamed" | "fizzled" | "gone" {
  const ns = state.world.nodeState[loc];
  if (!ns || !tame.revealed || !tame.slots.some((p) => ns.sideSlots[side].actions[p] === tame.instId)) {
    return "gone";
  }
  const other = opponentOf(side);
  const beastInPlay =
    beast.revealed &&
    beast.pendingLeavePile == null &&
    beast.slots.length > 0 &&
    beast.slots.every((p) => ns.sideSlots[other].creatures[p] === beast.instId);
  const empty = positionsOf(ns.profile, "creature").filter((p) => ns.sideSlots[side].creatures[p] == null);
  let outcome: "tamed" | "fizzled" = "fizzled";
  if (beastInPlay && beast.slots.length === 1 && empty.length > 0) {
    const pos = empty[Math.floor(Math.random() * empty.length)]!;
    if (acquireCardTo(state, beast, other, loc, [pos])) outcome = "tamed";
  }
  exitPersistentAction(state, tame, side, loc);
  return outcome;
}

/**
 * Aimed Shot: a random creature on `side` here that could fire a ranged pattern right now (the
 * combat rule — face-up, awake, enough ammo) makes that ranged attack: spends the ammo,
 * targets by the pattern (the default rule — what's in front, falling through to the summoner),
 * deals its effective Force as ranged damage. A creature it damages and doesn't kill gets 1 bleed.
 * Returns null (fizzle) if no creature can shoot.
 */
export function runAimedShot(
  state: GameState,
  side: Side,
  loc: string,
): { shooter: CardInstance; result: DamageResult } | null {
  const shooters = friendlyCreatureTargets(state, side, loc)
    .map((id) => state.cards[id]!)
    .filter((c) => usablePatterns(state, c, side, loc).some((p) => p.kind === "ranged"));
  if (shooters.length === 0) return null;
  const shooter = shooters[Math.floor(Math.random() * shooters.length)]!;
  const pattern = usablePatterns(state, shooter, side, loc).find((p) => p.kind === "ranged")!;
  if (!spendAmmo(state, side, loc, pattern.ammoCost ?? 1)) return null;
  const force = effectiveStat(state, shooter, side, loc, "force");
  const targets = patternTargets(state, shooter, side, loc, pattern, force);
  if (!targets) return null;
  const enemySide = opponentOf(side);
  const result = applyDamage({
    state,
    amount: targets.damagePerTarget,
    attackerSide: side,
    attackerInstId: shooter.instId,
    loc,
    damageKind: targets.damageKind,
    candidateCreatureTargets: targets.creatureTargets,
    enemySide,
  });
  if (result.target.kind === "creature" && result.target.creatureInstId != null) {
    const hit = state.cards[result.target.creatureInstId];
    if (hit && result.damageDealt > 0 && !result.targetDiedNow) applyBleed(state, hit, enemySide, loc, 1);
  } else if (result.target.kind === "summoner" && result.target.summonerSide === "ai" && result.damageDealt > 0) {
    recordSummonerDamage(state, result.damageDealt); // counts toward the enemy summoner's retreat
  }
  return { shooter, result };
}

export function runOutriderStealth(
  state: GameState,
  outrider: CardInstance,
  side: Side,
  loc: string,
): void {
  const others = friendlyCreatureTargets(state, side, loc).filter((id) => id !== outrider.instId);
  if (others.length === 0) return; // fizzle
  const target = state.cards[others[Math.floor(Math.random() * others.length)]!];
  if (target) stealthCard(state, target);
}

export function runFeignedRetreat(state: GameState, side: Side, loc: string): void {
  for (const id of friendlyCreatureTargets(state, side, loc)) {
    const c = state.cards[id];
    if (c && getCardDef(c.defKey).tribe === "rebel") stealthCard(state, c);
  }
}

/**
 * Rebel Harrier: the creature across (front-first in this column, skipping face-down cards — the
 * same rule as combat's primary target) moves to a random empty creature slot on its own side.
 * Fizzles if nothing is across or there's no empty slot. Single-slot creatures only. A forced
 * move, so it doesn't use that creature's move for the turn.
 */
export function runHarrierDisplace(
  state: GameState,
  harrier: CardInstance,
  side: Side,
  loc: string,
): void {
  const ns = state.world.nodeState[loc];
  if (!ns) return;
  const across = primaryTargetInFront(state, harrier, side, loc);
  if (across == null) return;
  const target = state.cards[across.instId];
  if (!target || target.slots.length !== 1) return;
  const targetSide = opponentOf(side);
  const slots = ns.sideSlots[targetSide].creatures;
  const empty = positionsOf(ns.profile, "creature").filter((p) => slots[p] == null);
  if (empty.length === 0) return;
  const dest = empty[Math.floor(Math.random() * empty.length)]!;
  moveCreature({
    state,
    card: target,
    side: targetSide,
    loc,
    toPositions: [dest],
    kind: "creature",
    enforceTurnLimit: false,
  });
}
