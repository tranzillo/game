// Pile operations — leave-play, encounter-end reshuffle, within-encounter reshuffle.
//
// Contract: ENGINE_SKETCH.md Phase D, REBUILD_PLAN §29 / §31.
//
// The leavePlay primitive is the single entry point for "a card is leaving its slot." It:
//   1. Decides the destination via routeOnLeavePlay.
//   2. Detaches any equipment attached to this card (if it's a host with equipment).
//   3. Reverts encounter-scoped buffs on the card.
//   4. Fires leave-play triggers (Phase I hook; Phase D leaves this as a TODO marker).
//   5. Removes the card from its slot.
//   6. Sends the card to its destination pile.
//
// V1 deathwish triggers and persistent-action exit hooks are wired in Phase I; here we leave the
// dispatch point clearly marked.

import { revertEncounterScopedBuffs } from "./buffs.ts";
import { getCardDef } from "./cards.ts";
import { detachEquipment } from "./equipment.ts";
import { findCardLocation } from "./presence.ts";
import { addCardToTrash, removeCardFromContainer } from "./marks.ts";
import { routeOnLeavePlay, sendToPile, type LeavePlayReason, type PileTarget } from "./routing.ts";
import { fireLeavePlayTrigger } from "./triggers.ts";
import { discardUnflippedChips } from "./timeline.ts";
import { findCatchingReroute } from "./reroute.ts";
import { emit } from "./events.ts";
import type { CardInstance, GameState, InstId, Side } from "./types.ts";

/**
 * Reset the in-play state a card shouldn't carry out of play: damage (Durability back to
 * printed) and bleed. "Damage, durability, in-encounter buffs and debuffs all reset when cards
 * leave play" (DESIGN). Called on every exit path: leavePlay, the encounter-end reclaim, and the
 * cleared-location discard.
 */
export function resetLeftPlayState(card: CardInstance): void {
  const def = getCardDef(card.defKey);
  if (def.type === "creature" && def.durability != null) card.durability = def.durability;
  delete card.bleed;
}

// Re-export for callers that don't want to dig into routing.ts
export { routeOnLeavePlay, sendToPile, type LeavePlayReason, type PileTarget };
export { addCardToTrash };

/**
 * Move a card out of its slot to a destination pile per the leave-play routing.
 *
 * Sequence:
 *   1. Compute destination via routeOnLeavePlay.
 *   2. If this card has equipment attached, detach each piece. (Each detach happens via Phase B's
 *      detachEquipment, which routes the equipment to its own junkyard via a recursive leavePlay
 *      call with reason: "equipmentDetached".)
 *   3. Revert encounter-scoped buffs on the card.
 *   4. TODO Phase I: fire leave-play triggers (deathwish, etc.).
 *   5. Remove card from its current container.
 *   6. Send card to destination pile.
 */
export function leavePlay(
  state: GameState,
  card: CardInstance,
  fromSide: Side,
  fromLoc: string,
  reason: LeavePlayReason,
): PileTarget {
  // 1. Decide destination. A Reroute on the other side here catches this card: it goes to that
  //    side's discard, and the Reroute leaves its slot now — before this card's equipment detaches
  //    below, so only this card is caught ("the next card").
  const caught = findCatchingReroute(state, card, fromSide, fromLoc, reason);
  const target: PileTarget = caught
    ? { kind: "sidePile", side: caught.side, zone: "discard" }
    : routeOnLeavePlay(state, card, fromSide, fromLoc, reason);
  if (caught) {
    emit(state, "reroute", {
      instId: card.instId,
      rerouteInstId: caught.reroute.instId,
      fromSide,
      toSide: caught.side,
      loc: fromLoc,
    });
    leavePlay(state, caught.reroute, caught.side, fromLoc, "actionResolved");
  }

  // 2. Detach equipment attached to this card.
  if (card.equipment.length > 0) {
    const attached = [...card.equipment];
    for (const equipId of attached) {
      const equip = state.cards[equipId];
      if (!equip) continue;
      // Recurse via leavePlay for each equipment with reason "equipmentDetached".
      // First detach via Phase B (removes from host.equipment, clears attachedTo, sweeps buffs).
      detachEquipment(state.cards, equip);
      // Then route the equipment to its own pile.
      leavePlay(state, equip, fromSide, fromLoc, "equipmentDetached");
    }
  }

  // 3. Fire onLeavePlay handler (e.g., deathwish) BEFORE the card moves to its pile so the
  //    handler sees the card still at its original side+location per REBUILD §17 / Phase I
  //    DECISIONS 2026-05-29. Skip for "equipmentDetached" recursion below — equipment auto-
  //    detached as a side effect of host death shouldn't fire equipment leave-play triggers.
  if (reason !== "equipmentDetached") {
    fireLeavePlayTrigger(state, card, fromSide, fromLoc, reason);
  }

  // 4. Revert encounter-scoped buffs on the leaving card; restore Durability, clear bleed.
  revertEncounterScopedBuffs(card);
  resetLeftPlayState(card);

  // 5. Find the card's container and remove it.
  const location = findCardLocation(state, card.instId);
  if (location) {
    removeCardFromContainer(state, card, location);
  }

  // 6. Send to destination pile.
  sendToPile(state, card, target);

  return target;
}

// ---------- Within-encounter reshuffle ----------

/**
 * Move all instIds from a side's discard pile into the deck and shuffle.
 *
 * Per §29: when a side's deck runs out and a draw is needed, discard reshuffles into deck.
 * Graveyard, junkyard, location piles do NOT reshuffle mid-encounter — they wait for encounter end.
 *
 * Caller is responsible for triggering this when needed (i.e., the draw routine in Phase E).
 */
/**
 * Shuffle a side's deck in place. Per §29, the deck shuffles fresh at encounter setup.
 */
export function shuffleDeck(state: GameState, side: Side): void {
  if (!state.currentEncounter) return;
  const sideState =
    side === "player" ? state.currentEncounter.playerSide : state.currentEncounter.aiSide;
  if (!sideState) return;
  shuffleInPlace(sideState.deck);
}

export function reshuffleDiscardIntoDeck(state: GameState, side: Side): void {
  if (!state.currentEncounter) return;
  const sideState =
    side === "player" ? state.currentEncounter.playerSide : state.currentEncounter.aiSide;
  if (!sideState) return;
  if (sideState.discard.length === 0) return;
  for (const id of sideState.discard) sideState.deck.push(id);
  sideState.discard.length = 0;
  shuffleInPlace(sideState.deck);
}

function shuffleInPlace<T>(arr: T[]): void {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
}

// ---------- Encounter-end pile resolution ----------

/**
 * At encounter end, each side with a SideState shuffles its hand + discard + graveyard +
 * junkyard + in-play creatures + in-play equipment back into its deck. Structures stay on the
 * map (in nodeState). Trash stays. Location piles stay.
 *
 * Also writes back persistent state (markCount, permanent buffs) from each instance to its
 * runDeckEntry.mods, so cross-encounter persistence works (Phase L's startRun re-materializes
 * deck cards from the run-deck mods).
 *
 * V1 implementation: just moves instIds back to deck and shuffles. The Phase L startRun is
 * what re-materializes instances from the run-deck at the next encounter; this function leaves
 * the existing CardInstance objects in state.cards for the encounter-end frame (they'll be
 * discarded by Phase L's encounter teardown if a full reset is needed).
 */
export function endEncounterPiles(state: GameState): void {
  if (!state.currentEncounter) return;
  for (const side of ["player", "ai"] as const) {
    const ids = collectEncounterEndReclaim(state, side);
    for (const id of ids) reclaimOneCardToDeck(state, side, id);
    finishReclaim(state, side);
  }
  tearUpAllTokens(state);
  discardUnflippedChips(state);
}

/**
 * Pure query: the instIds that should reclaim into `side`'s deck at encounter end, in a stable
 * cascade order (piles first, then in-play creatures + their equipment). Structures stay on the
 * map (per §29) and are NOT included. Does not mutate state — the orchestrator uses this to drive
 * a paced visual cascade (reclaimOneCardToDeck per beat); the synchronous endEncounterPiles uses
 * it too.
 */
export function collectEncounterEndReclaim(state: GameState, side: Side): InstId[] {
  if (!state.currentEncounter) return [];
  const sideState =
    side === "player" ? state.currentEncounter.playerSide : state.currentEncounter.aiSide;
  if (!sideState) return [];

  const reclaim: InstId[] = [];
  for (const id of sideState.hand) reclaim.push(id);
  for (const id of sideState.discard) reclaim.push(id);
  for (const id of sideState.graveyard) reclaim.push(id);
  for (const id of sideState.junkyard) reclaim.push(id);

  for (const loc of state.currentEncounter.locationNodeIds) {
    const ns = state.world.nodeState[loc];
    if (!ns) continue;
    const sideSlots = ns.sideSlots[side];
    const creatureIds = new Set<InstId>();
    for (const key of Object.keys(sideSlots.creatures)) {
      const id = sideSlots.creatures[key];
      if (id != null) creatureIds.add(id);
    }
    for (const id of creatureIds) {
      reclaim.push(id);
      const card = state.cards[id];
      if (!card) continue;
      for (const equipId of card.equipment) reclaim.push(equipId);
    }
  }
  // Equipment committed face-down but not yet flipped (the encounter can end mid-flip, e.g. a
  // summoner killed by an earlier chip in the same flip).
  for (const card of Object.values(state.cards)) {
    if (card.equipCommit?.side === side && !reclaim.includes(card.instId)) reclaim.push(card.instId);
  }
  return reclaim;
}

/**
 * Move ONE card into `side`'s deck from wherever it currently is (a side pile or an in-play
 * slot), clearing its in-play bookkeeping. The single primitive behind both the synchronous
 * reshuffle and the paced visual cascade. Does NOT shuffle (caller finishes with finishReclaim).
 */
export function reclaimOneCardToDeck(state: GameState, side: Side, id: InstId): void {
  if (!state.currentEncounter) return;
  const sideState =
    side === "player" ? state.currentEncounter.playerSide : state.currentEncounter.aiSide;
  if (!sideState) return;
  const card = state.cards[id];
  if (!card) return;

  // Remove from any side pile it sits in.
  for (const pile of [sideState.hand, sideState.discard, sideState.graveyard, sideState.junkyard]) {
    const idx = pile.indexOf(id);
    if (idx !== -1) pile.splice(idx, 1);
  }
  // Vacate any in-play slot it occupies, across all encounter locations.
  for (const loc of state.currentEncounter.locationNodeIds) {
    const ns = state.world.nodeState[loc];
    if (!ns) continue;
    const slots = ns.sideSlots[side];
    for (const map of [slots.creatures, slots.structures, slots.actions]) {
      for (const key of Object.keys(map)) {
        if (map[key] === id) map[key] = null;
      }
    }
  }
  // Clear in-play state and push into deck.
  card.slots = [];
  card.equipment = [];
  if (card.attachedTo != null) delete card.attachedTo;
  if (card.equipCommit != null) delete card.equipCommit;
  resetLeftPlayState(card);
  writeBackPersistentState(state, id);
  if (!sideState.deck.includes(id)) sideState.deck.push(id);
}

/**
 * Tear up every token (REBUILD §29 encounter-end resolution, step 3): wherever it is — in play
 * on either side at any node, in any side pile or deck, in a location pile — it's exiled to the
 * trash. Runs after both sides have shuffled everything into their decks (step 1); the Academy
 * transcription window (step 2, not built yet) goes between the two. Returns the torn-up ids.
 */
export function tearUpAllTokens(state: GameState): InstId[] {
  const torn: InstId[] = [];
  for (const card of Object.values(state.cards)) {
    if (!card.isToken || state.trash.includes(card.instId)) continue;
    if (card.attachedTo != null) detachEquipment(state.cards, card);
    const location = findCardLocation(state, card.instId);
    if (location) removeCardFromContainer(state, card, location);
    card.slots = [];
    addCardToTrash(state, card);
    torn.push(card.instId);
  }
  return torn;
}

/**
 * Finish a reclaim cascade for a side: shuffle the deck. Separate so a paced cascade can move
 * cards one-per-beat, then shuffle once at the end.
 */
export function finishReclaim(state: GameState, side: Side): void {
  if (!state.currentEncounter) return;
  const sideState =
    side === "player" ? state.currentEncounter.playerSide : state.currentEncounter.aiSide;
  if (!sideState) return;
  shuffleInPlace(sideState.deck);
}

/**
 * Write back the card's persistent state (markCount, permanent buffs) to its runDeckEntry.mods.
 * Called for each card at encounter end before deck shuffle.
 */
function writeBackPersistentState(state: GameState, instId: number): void {
  const card = state.cards[instId];
  if (!card) return;
  if (card.runDeckEntryRef == null) return;
  const entry = state.runDeck[card.runDeckEntryRef];
  if (!entry) return;
  // Marks
  if (card.markCount > 0) entry.mods.markCount = card.markCount;
  else delete entry.mods.markCount;
  // Permanent buffs
  const permanent = card.buffs.filter((b) => b.scope === "permanent");
  if (permanent.length > 0) entry.mods.buffs = permanent;
  else delete entry.mods.buffs;
}
