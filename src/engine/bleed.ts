// Bleed — Tempo's status (REBUILD §26 Stat identities, DECISIONS 2026-11-26).
//
// Each stack lowers the creature's max Durability by 1 (the simpler of the two versions on the
// table — the alternative caps Durability below an unchanged max). Stacks last until the card
// leaves play. A creature whose max Durability reaches 0 dies. Inert creatures can't bleed.
//
// Lowering the max clamps current Durability down to it: a healthy 3/3 creature with 1 bleed is
// 2/2; a damaged 1/3 creature with 1 bleed is 1/2.

import { getCardDef } from "./cards.ts";
import { emit } from "./events.ts";
import { leavePlayDestination } from "./reroute.ts";
import { pileTargetZone } from "./damage.ts";
import type { CardInstance, GameState, Side } from "./types.ts";

/** Printed Durability minus bleed. Null for non-creatures. */
export function maxDurability(card: CardInstance): number | null {
  const def = getCardDef(card.defKey);
  if (def.type !== "creature" || def.durability == null) return null;
  return def.durability - (card.bleed ?? 0);
}

/** Can this card be given bleed? Creatures only, and not Inert (no statuses apply to Inert). */
export function canBleed(card: CardInstance): boolean {
  const def = getCardDef(card.defKey);
  return def.type === "creature" && !def.inert && card.durability != null;
}

/**
 * Give a creature `stacks` bleed. Returns true if it died (max Durability reached 0); the death
 * is marked pending (two-beat death sequence) — the caller drains it (queueDeathDrain).
 * Returns false, doing nothing, for a creature that can't bleed or is already dying.
 */
export function applyBleed(
  state: GameState,
  card: CardInstance,
  side: Side,
  loc: string,
  stacks = 1,
): boolean {
  if (stacks <= 0 || !canBleed(card) || card.pendingLeavePile != null) return false;
  card.bleed = (card.bleed ?? 0) + stacks;
  const max = maxDurability(card)!;
  if (card.durability! > max) card.durability = Math.max(0, max);
  emit(state, "bleed", { instId: card.instId, side, loc, stacks, total: card.bleed });

  if (max <= 0) {
    card.durability = 0;
    card.pendingLeavePile = pileTargetZone(leavePlayDestination(state, card, side, loc, "creatureDied"));
    return true;
  }
  return false;
}
