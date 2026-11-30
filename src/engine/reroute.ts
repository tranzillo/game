// Reroute — Green's acquisition verb (CARD_DESIGN *Green pool*, 2026-11-26).
//
// "The next non-token card on the other side here to leave play goes to your discard pile
// instead." Reroute is a lingering (persistent) action: once it flips it waits face-up in your
// action slot here. The next non-token card leaving play from the other side at this location is
// redirected to your discard pile, and the Reroute then leaves its slot. It needs no expiry: the
// encounter-end reshuffle sends it back to your deck.
//
// The card keeps its origin (immutable provenance); it's yours because it's in your piles, the
// same way a Recruited creature is yours because it's on your side.
//
// Only real leave-play exits are caught (the leavePlay primitive). Discarding from hand isn't
// leaving play, and equipment that fizzles at its flip never entered play.

import { getCardDef } from "./cards.ts";
import { positionsOf } from "./profile.ts";
import { routeOnLeavePlay, type LeavePlayReason, type PileTarget } from "./routing.ts";
import { opponentOf } from "./sides.ts";
import type { CardInstance, GameState, Side } from "./types.ts";

export interface RerouteCatch {
  reroute: CardInstance;
  side: Side; // the Reroute's side — where the caught card goes
}

/**
 * The face-up Reroute (if any) on the other side at this location that catches `card` leaving
 * play. Pure query.
 */
export function findCatchingReroute(
  state: GameState,
  card: CardInstance,
  fromSide: Side,
  fromLoc: string,
  reason: LeavePlayReason,
): RerouteCatch | null {
  if (card.isToken) return null;
  if (reason === "fromHandDiscard") return null;
  const ns = state.world.nodeState[fromLoc];
  if (!ns) return null;
  const catcherSide = opponentOf(fromSide);
  const actions = ns.sideSlots[catcherSide].actions;
  for (const pos of positionsOf(ns.profile, "action")) {
    const id = actions[pos];
    if (id == null || id === card.instId) continue;
    const r = state.cards[id];
    if (!r || !r.revealed) continue;
    if (getCardDef(r.defKey).reroute) return { reroute: r, side: catcherSide };
  }
  return null;
}

/**
 * Where a card leaving play actually goes: the Reroute's discard pile if one catches it, else the
 * normal routing. Used by leavePlay and by the death-preview sites (pendingLeavePile).
 */
export function leavePlayDestination(
  state: GameState,
  card: CardInstance,
  fromSide: Side,
  fromLoc: string,
  reason: LeavePlayReason,
): PileTarget {
  const caught = findCatchingReroute(state, card, fromSide, fromLoc, reason);
  if (caught) return { kind: "sidePile", side: caught.side, zone: "discard" };
  return routeOnLeavePlay(state, card, fromSide, fromLoc, reason);
}
