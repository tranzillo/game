// Hazards — statuses on slots (CARD_DESIGN *Captured ideas — hazards and damage-type statuses*,
// 2026-11-26; a working idea, built for Throw Caltrops).
//
// A hazard marks one creature slot on one side of a location. A creature *enters* the slot when
// it is summoned into it (its flip-up) or moves into it (any move — its own, or a forced one).
// Each hazard kind has its own rules for what it does and how long it lasts.
//
//  - caltrops: the first creature to enter takes 1 damage and gets 1 bleed, then the hazard is
//    removed. (An Inert creature takes the damage but can't bleed.)
//
// Hazards live on the encounter's per-location data, so they're gone when the encounter ends.

import { applyBleed } from "./bleed.ts";
import { applyDamage } from "./damage.ts";
import { emit } from "./events.ts";
import { positionsOf } from "./profile.ts";
import { opponentOf } from "./sides.ts";
import { locationView } from "./state.ts";
import type { CardInstance, GameState, Hazard, HazardKind, PositionKey, Side } from "./types.ts";

function hazardList(state: GameState, loc: string): Hazard[] | null {
  if (!state.currentEncounter || !state.world.nodeState[loc]) return null;
  const data = locationView(state, loc).enc;
  if (!data.hazards) data.hazards = [];
  return data.hazards;
}

/** The hazard on this slot, if any. */
export function hazardAt(state: GameState, side: Side, loc: string, pos: PositionKey): Hazard | null {
  const list = state.currentEncounter?.locationData[loc]?.hazards;
  return list?.find((h) => h.side === side && h.pos === pos) ?? null;
}

/** Does any slot this card occupies hold a hazard? */
export function hasHazardUnder(state: GameState, card: CardInstance, side: Side, loc: string): boolean {
  return card.slots.some((p) => hazardAt(state, side, loc, p) != null);
}

/** Every hazard at a location (both sides). */
export function hazardsAt(state: GameState, loc: string): Hazard[] {
  return state.currentEncounter?.locationData[loc]?.hazards ?? [];
}

/**
 * Empty creature slots on `side` here that don't already hold a hazard. "Empty" is occupancy: a
 * face-down card occupies its slot.
 */
export function emptyUnhazardedSlots(state: GameState, side: Side, loc: string): PositionKey[] {
  const ns = state.world.nodeState[loc];
  if (!ns) return [];
  const slots = ns.sideSlots[side].creatures;
  return positionsOf(ns.profile, "creature").filter(
    (p) => slots[p] == null && hazardAt(state, side, loc, p) == null,
  );
}

/**
 * Put a hazard on a random empty slot on `side` here. Returns the slot, or null (fizzle) if there
 * is no empty slot without a hazard.
 */
export function placeHazardOnRandomEmptySlot(
  state: GameState,
  kind: HazardKind,
  side: Side,
  loc: string,
): PositionKey | null {
  const list = hazardList(state, loc);
  if (!list) return null;
  const empty = emptyUnhazardedSlots(state, side, loc);
  if (empty.length === 0) return null;
  const pos = empty[Math.floor(Math.random() * empty.length)]!;
  list.push({ kind, side, pos, ownerSide: opponentOf(side) });
  emit(state, "hazard-placed", { kind, side, loc, pos });
  return pos;
}

/**
 * A creature just entered its slot(s) on `side` here (summoned or moved in). Fire any hazard on
 * those slots. Damage is applied immediately; a resulting death is left pending for the caller's
 * death drain (two-beat death, §17).
 */
export function triggerHazardsOnEnter(
  state: GameState,
  card: CardInstance,
  side: Side,
  loc: string,
): void {
  const list = state.currentEncounter?.locationData[loc]?.hazards;
  if (!list || list.length === 0) return;
  for (const pos of [...card.slots]) {
    const idx = list.findIndex((h) => h.side === side && h.pos === pos);
    if (idx === -1) continue;
    const hazard = list[idx]!;
    list.splice(idx, 1);
    emit(state, "hazard-triggered", { kind: hazard.kind, side, loc, pos, instId: card.instId });
    resolveHazard(state, hazard, card, side, loc);
  }
}

function resolveHazard(
  state: GameState,
  hazard: Hazard,
  card: CardInstance,
  side: Side,
  loc: string,
): void {
  switch (hazard.kind) {
    case "caltrops": {
      const result = applyDamage({
        state,
        amount: 1,
        attackerSide: hazard.ownerSide,
        attackerInstId: null,
        loc,
        damageKind: "hazard",
        candidateCreatureTargets: [card.instId],
        enemySide: side,
        isFriendlyFire: true, // never falls through to a summoner
      });
      if (!result.targetDiedNow) applyBleed(state, card, side, loc, 1);
      return;
    }
  }
}
