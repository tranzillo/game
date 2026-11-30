// Stealth — flips an in-play card face-down. That is all it does (DESIGN *Stealth*, DECISIONS
// 2026-11-26); everything else is the normal rules playing out:
//   - face-down = not in play: not targetable, contributes no stats, out of combat, abilities
//     dormant — but it still occupies its slot;
//   - it flips up again at the NEXT phase's flip (a fresh chip, deferred so it can't flip twice in
//     one phase — that's what stops stealth loops), and its flip-up effects fire again because
//     that's what flipping up means. The re-flip takes its normal Tempo position.
//
// Attached equipment stays attached while its host is face-down.

import { getCardDef } from "./cards.ts";
import { emit } from "./events.ts";
import { findCardLocation } from "./presence.ts";
import { emitFutureChip } from "./timeline.ts";
import type { CardInstance, GameState } from "./types.ts";

/**
 * Stealth a face-up card in a slot. Returns false (fizzle) if it isn't face-up in play — a card
 * that's already face-down, or not on the board, can't be stealthed.
 */
export function stealthCard(state: GameState, card: CardInstance): boolean {
  if (!state.currentEncounter) return false;
  if (!card.revealed) return false;
  const where = findCardLocation(state, card.instId);
  if (!where || where.container !== "slot") return false;
  if (card.pendingLeavePile != null) return false; // dying — already on its way out

  card.revealed = false;
  const kind = getCardDef(card.defKey).type;
  if (kind === "equipment") return false; // equipment has no slot — unreachable, kept for types
  emitFutureChip(state, card, where.side, where.loc, kind, where.positions[0] ?? null, null, {
    deferToNextPhase: true,
  });
  emit(state, "stealth", { instId: card.instId, side: where.side, loc: where.loc });
  return true;
}
