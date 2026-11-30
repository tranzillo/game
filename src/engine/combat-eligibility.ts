// Combat eligibility predicate.
//
// Contract: ENGINE_SKETCH.md Phase B, REBUILD_PLAN §26/§30.
//
// The combat-eligibility predicate is what gates "Force at this location" — only creatures that
// pass this predicate contribute their effective Force to the location's Force total. The same
// predicate determines who attacks during combat phase.
//
// Two layers:
//  - canAttackNow: the creature-state checks (face-up, awake, not just-woke, nonzero Force, not
//    skip-flagged).
//  - patternUsableFrom: whether ONE attack pattern can fire from where the creature stands —
//    melee from the front row; ranged from any row with enough ammo here. A held ranged weapon
//    (Shortbow) is the exception: its wielder uses it off the front row and fights as printed in
//    the front row.
// combatEligible = canAttackNow AND at least one pattern usable.

import { effectiveStat, weaponForce } from "./stats.ts";
import { effectiveAttackPatterns } from "./attack-patterns.ts";
import { frontRowPositions } from "./profile.ts";
import type { AttackPattern, CardInstance, GameState, Side } from "./types.ts";

/**
 * The creature-state half of eligibility: face-up, not sleeping, didn't just wake this phase,
 * nonzero effective Force, and not skip-flagged by an effect.
 */
export function canAttackNow(
  state: GameState,
  card: CardInstance,
  side: Side,
  loc: string,
): boolean {
  if (!card.revealed) return false;
  if (card.sleepCounter > 0) return false;
  if (state.currentEncounter && card.wokeInPhase === state.currentEncounter.phase) return false;
  if (card.skipAttackThisTurn) return false;
  if (effectiveStat(state, card, side, loc, "force") <= 0) return false;
  return true;
}

/**
 * Can this one pattern fire from the creature's current position? Melee: front row. Ranged: any
 * row, with at least the pattern's ammo use (default 1) in this side's stockpile here. A ranged
 * WEAPON pattern (setDamage, e.g. Shortbow) is only in use while the wielder is off the front row
 * (weaponForce) — in the front row the wielder fights as printed. A multi-slot creature counts as
 * in the front row if any of its slots is.
 */
export function patternUsableFrom(
  state: GameState,
  card: CardInstance,
  side: Side,
  loc: string,
  pattern: AttackPattern,
): boolean {
  const ns = state.world.nodeState[loc];
  if (!ns) return false;
  if (pattern.kind === "ranged") {
    if (pattern.setDamage != null && weaponForce(state, card, loc) == null) return false;
    return ns.ammo[side] >= (pattern.ammoCost ?? 1);
  }
  const front = new Set(frontRowPositions(ns.profile, "creature"));
  return card.slots.some((p) => front.has(p));
}

/**
 * The patterns this creature can fire right now (empty if it can't attack at all). Ranged is a
 * keyword: a creature has it or doesn't, so it fires at most one ranged pattern per combat even
 * if it has several. A ranged weapon in use (a pattern with setDamage, e.g. Shortbow's 1F, while
 * the wielder is off the front row) overrides whatever ranged attack is printed: a Slinger
 * holding a Shortbow off the front row shoots once, with the bow.
 */
export function usablePatterns(
  state: GameState,
  card: CardInstance,
  side: Side,
  loc: string,
): AttackPattern[] {
  if (!canAttackNow(state, card, side, loc)) return [];
  const all = effectiveAttackPatterns(card);
  const hasWeapon = weaponForce(state, card, loc) != null;
  let rangedTaken = false;
  return all.filter((p) => {
    if (hasWeapon && p.kind === "ranged" && p.setDamage == null) return false;
    if (!patternUsableFrom(state, card, side, loc, p)) return false;
    if (p.kind !== "ranged") return true;
    if (rangedTaken) return false;
    rangedTaken = true;
    return true;
  });
}

/**
 * Returns true iff this creature is eligible to attack from its current position: it can attack
 * now and at least one of its patterns can fire from where it stands.
 */
export function combatEligible(
  state: GameState,
  card: CardInstance,
  side: Side,
  loc: string,
): boolean {
  return usablePatterns(state, card, side, loc).length > 0;
}

/**
 * Spend ammo from a side's stockpile here. Returns false (and spends nothing) if there isn't
 * enough. The one place ammo is consumed — combat's ranged swings and off-combat ranged attacks
 * (Aimed Shot) both use it.
 */
export function spendAmmo(state: GameState, side: Side, loc: string, cost: number): boolean {
  const ns = state.world.nodeState[loc];
  if (!ns || ns.ammo[side] < cost) return false;
  ns.ammo[side] -= cost;
  return true;
}
