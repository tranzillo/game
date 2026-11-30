// Equipment commit flow — choosing a host, committing face-down, and attaching (or fizzling) at
// flip-up.
//
// Contract: REBUILD_PLAN §29 *Equipment* and *Equipment pending references the host*.
//
//  - Equipment commits in main only. At commit, the committing side designates a host: a face-up
//    creature on its own side at that location that can use equipment (canHostEquipment — not
//    Inert). The equipment's requirements are checked once, at commit, at the host's location.
//  - Equipment has no slot. While pending (player) it sits in pending.equipment keyed by host
//    instId; once committed face-down it carries card.equipCommit (host instId, side, loc) and a
//    future chip (posKey null, hostInstId set).
//  - At flip-up it attaches to its host if the host is still a face-up creature on that side.
//    Otherwise it fizzles to the junkyard.
//
// One piece of equipment per host (DECISIONS 2026-11-26). The cap counts attached, face-down and
// pending equipment, so a host can't be targeted twice in one play window.
//
// Hosts are creatures only for now. §29 also allows structures with an equipment slot; no
// structure-equipment content exists yet, so the structure branch is left for when it does.

import { getCardDef } from "./cards.ts";
import { evaluateCost } from "./costs.ts";
import { attachEquipment, canHostEquipment } from "./equipment.ts";
import { findCardLocation } from "./presence.ts";
import { routeOnLeavePlay, sendToPile } from "./routing.ts";
import { emitFutureChip } from "./timeline.ts";
import type { CardInstance, GameState, InstId, Side } from "./types.ts";

/** Equipment per host (DECISIONS 2026-11-26). */
export const EQUIPMENT_CAP_PER_HOST = 1;

/**
 * How much equipment is on, or headed for, this host: attached + committed face-down + pending
 * in the current play window.
 */
export function equipmentOnHost(state: GameState, host: CardInstance): number {
  let n = host.equipment.length;
  for (const card of Object.values(state.cards)) {
    if (card.equipCommit?.hostInstId === host.instId) n++;
  }
  const enc = state.currentEncounter;
  if (enc) {
    for (const locData of Object.values(enc.locationData)) {
      n += locData.pending.equipment[host.instId]?.length ?? 0;
    }
  }
  return n;
}

/**
 * Face-up creatures on `side` at `loc` that can hold equipment. Face-down creatures aren't in
 * play, so they can't be chosen (occupancy ≠ targetability).
 */
export function equipHostsAt(state: GameState, side: Side, loc: string): CardInstance[] {
  const ns = state.world.nodeState[loc];
  if (!ns) return [];
  const seen = new Set<InstId>();
  const hosts: CardInstance[] = [];
  for (const id of Object.values(ns.sideSlots[side].creatures)) {
    if (id == null || seen.has(id)) continue;
    seen.add(id);
    const card = state.cards[id];
    if (!card || !card.revealed) continue;
    if (!canHostEquipment(card)) continue;
    hosts.push(card);
  }
  return hosts;
}

/**
 * Can `side` commit `equip` onto `host` at `loc` right now? The single legality predicate for both
 * the player (UI highlight + action) and the AI.
 *
 * Gates: card is equipment · main phase · location not player-cleared · host is a legal host
 * there · host has no equipment on or headed for it (cap 1) · requirements met at loc.
 */
export function canCommitEquipment(
  state: GameState,
  equip: CardInstance,
  side: Side,
  host: CardInstance,
  loc: string,
): boolean {
  const enc = state.currentEncounter;
  if (!enc) return false;
  if (getCardDef(equip.defKey).type !== "equipment") return false;
  if (enc.phase !== "main") return false;
  if (enc.playerLocationCleared[loc]) return false;
  if (!equipHostsAt(state, side, loc).some((h) => h.instId === host.instId)) return false;
  if (equipmentOnHost(state, host) >= EQUIPMENT_CAP_PER_HOST) return false;
  return evaluateCost(state, equip, side, loc);
}

/**
 * Commit equipment face-down against its host and emit its future chip. Used for the player's
 * pending equipment when the play window closes, and directly by the AI (which has no pending).
 */
export function commitEquipmentFaceDown(
  state: GameState,
  equip: CardInstance,
  side: Side,
  loc: string,
  hostInstId: InstId,
): void {
  equip.revealed = false;
  equip.slots = [];
  equip.equipCommit = { hostInstId, side, loc };
  emitFutureChip(state, equip, side, loc, "equipment", null, hostInstId);
}

export type EquipFlipOutcome = "attached" | "fizzled";

/**
 * Resolve a face-down equipment's flip: attach to its host, or fizzle to the junkyard if the host
 * is gone (died, exiled, left the side) or no longer a legal host (face-down, Inert, already
 * holding equipment). The host
 * is followed by instId, so a host that moved within the location still gets its equipment.
 */
export function resolveEquipmentFlip(state: GameState, equip: CardInstance): EquipFlipOutcome {
  const commit = equip.equipCommit;
  if (!commit) return "fizzled";
  delete equip.equipCommit;
  equip.revealed = true;

  const host = state.cards[commit.hostInstId];
  const where = host ? findCardLocation(state, host.instId) : null;
  const hostOk =
    host != null &&
    where != null &&
    where.container === "slot" &&
    where.kind === "creature" &&
    where.side === commit.side &&
    host.revealed &&
    canHostEquipment(host) &&
    host.equipment.length < EQUIPMENT_CAP_PER_HOST;

  if (hostOk) {
    attachEquipment(state, equip, host);
    return "attached";
  }

  // Fizzle: straight to the junkyard (or the location pile if the side has no summoner there).
  const target = routeOnLeavePlay(state, equip, commit.side, commit.loc, "equipmentDetached");
  sendToPile(state, equip, target);
  return "fizzled";
}
