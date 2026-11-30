// One slot in a location's grid. Renders whatever's there (committed / pending placement / pending-
// move-destination ghost) or empty placeholder. Profile-driven: position keys are opaque per §25.
//
// Two selection axes drive clicks here:
//  - A HAND CARD is selected → legal slots highlight; click places a pending card.
//  - An IN-PLAY CREATURE is selected for movement → its legal adjacent slots highlight; click
//    commits a pending move.
// Clicking an in-play player creature in main (with no hand card selected) selects it for movement.

import { motion } from "framer-motion";
import { Card } from "./Card.tsx";
import {
  actionPlaceSelectedCard,
  actionCancelPending,
  actionCancelPendingEquipment,
  actionEquipSelectedCard,
  canEquipSelectedTo,
  actionSelectCreatureForMove,
  actionCommitMove,
  actionCancelMove,
  canPlaceAt,
  getSelectedCardId,
  getSelectedMoveCreatureId,
  getState,
} from "../../store/actions.ts";
import { checkMove, legalMoveTargets } from "../../engine/movement.ts";
import { getCardDef } from "../../engine/cards.ts";
import { hazardAt } from "../../engine/hazards.ts";
import { useGameState } from "../../store/index.ts";
import type {
  CardInstance,
  GameState,
  HazardKind,
  InstId,
  PositionKey,
  Side,
  SlotKind,
} from "../../engine/types.ts";

// A multi-slot card renders once per footprint slot; only the anchor slot (slots[0]) carries
// the shared layoutId so Framer has exactly one identity per card instance.
function isAnchorRender(card: CardInstance, posKey: PositionKey): boolean {
  return card.slots.length === 0 || card.slots[0] === posKey;
}

interface SlotProps {
  loc: string;
  side: Side;
  kind: SlotKind;
  posKey: PositionKey;
  committedCard: CardInstance | null;
  pendingCard: CardInstance | null;
  // The creature whose PENDING-MOVE DESTINATION is this slot (rendered ghosted here while it stays
  // solid at its source). Only meaningful for player creature slots. Null otherwise.
  pendingMoveGhostCard?: CardInstance | null;
}

export function Slot({
  loc,
  side,
  kind,
  posKey,
  committedCard,
  pendingCard,
  pendingMoveGhostCard = null,
}: SlotProps) {
  // Subscribe to engine state so selection changes rerender.
  useGameState();
  const state = getState();
  const selectedId = getSelectedCardId();
  const selectedCard = selectedId != null ? state.cards[selectedId] : null;
  const moveSelectedId = getSelectedMoveCreatureId();
  const moveSelectedCard = moveSelectedId != null ? state.cards[moveSelectedId] : null;

  // Legal HAND-CARD placement target: same predicate the place action enforces.
  const isPlaceTarget =
    selectedCard != null && canPlaceAt(state, selectedCard, { loc, side, kind, pos: posKey });

  // Legal MOVE destination for the move-selected creature (creature slots, player side only).
  const isMoveTarget =
    moveSelectedCard != null &&
    kind === "creature" &&
    side === "player" &&
    checkMove(state, moveSelectedCard, loc, posKey) === "ok";

  // Is THIS committed creature selectable for movement right now? (player creature, main, can move)
  const canSelectForMove =
    committedCard != null &&
    kind === "creature" &&
    side === "player" &&
    selectedCard == null && // not in the middle of a hand-card placement
    legalMoveTargets(state, committedCard, loc).length > 0;

  // Is THIS committed creature the one currently selected for move? (highlight its source)
  const isMoveSource = committedCard != null && committedCard.instId === moveSelectedId;
  // Does THIS committed creature have a pending move (source slot, awaiting resolution)?
  const hasPendingMove =
    committedCard != null &&
    (state.currentEncounter?.locationData[loc]?.pendingMoves.has(committedCard.instId) ?? false);

  // Legal EQUIPMENT host: a hand equipment card is selected and this face-up creature can hold it.
  const isEquipTarget =
    selectedCard != null &&
    committedCard != null &&
    kind === "creature" &&
    side === "player" &&
    isAnchorRender(committedCard, posKey) &&
    canEquipSelectedTo(state, committedCard.instId);

  const isHighlightTarget = isPlaceTarget || isMoveTarget || isEquipTarget;

  // A hazard on this slot (public — both sides see it).
  const hazard = kind === "creature" ? hazardAt(state, side, loc, posKey) : null;

  function onClick() {
    // 0. Equipping the selected hand card onto this creature.
    if (isEquipTarget && committedCard) {
      actionEquipSelectedCard(committedCard.instId);
      return;
    }
    // 1. Committing a move to this legal destination.
    if (isMoveTarget) {
      actionCommitMove({ loc, pos: posKey });
      return;
    }
    // 2. Placing a hand card here.
    if (isPlaceTarget) {
      actionPlaceSelectedCard({ loc, side, kind, pos: posKey });
      return;
    }
    // 3. Cancel a pending placement by clicking its ghost.
    if (pendingCard) {
      actionCancelPending({ loc, side, kind, pos: posKey });
      return;
    }
    // 4. A committed creature: cancel its pending move (if any), else select it for movement.
    if (committedCard != null && kind === "creature" && side === "player") {
      if (hasPendingMove) {
        actionCancelMove({ instId: committedCard.instId, loc });
        return;
      }
      if (isMoveSource) {
        actionSelectCreatureForMove(null); // toggle off
        return;
      }
      if (canSelectForMove) {
        actionSelectCreatureForMove(committedCard.instId);
        return;
      }
    }
  }

  const clickable =
    isHighlightTarget || pendingCard != null || canSelectForMove || isMoveSource || hasPendingMove;

  const borderColor = isHighlightTarget
    ? "#f0c040"
    : isMoveSource
      ? "#4a8aef"
      : "#333";

  return (
    <div
      onClick={onClick}
      style={{
        width: 110,
        minHeight: 150,
        border: `1px dashed ${borderColor}`,
        borderRadius: 4,
        background: isHighlightTarget
          ? "rgba(240, 192, 64, 0.06)"
          : isMoveSource
            ? "rgba(74, 138, 239, 0.06)"
            : "transparent",
        display: "grid",
        placeItems: "center",
        cursor: clickable ? "pointer" : "default",
        position: "relative",
      }}
    >
      {hazard && <HazardBadge kind={hazard.kind} />}
      {committedCard ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
          <Card
            card={committedCard}
            inSlot
            // Face-down cards show to the side they're on, not by origin: a recruited or
            // scavenged card keeps its origin (immutable) but is yours once it's on your side.
            faceMode={side === "player" ? "owner" : "fog"}
            selected={isMoveSource}
            layoutCarrier={isAnchorRender(committedCard, posKey)}
          />
          {isAnchorRender(committedCard, posKey) && (
            <EquipmentStrip state={state} host={committedCard} loc={loc} side={side} />
          )}
        </div>
      ) : pendingMoveGhostCard ? (
        // Pending-move destination preview. CRITICAL: this is a plain <div>, NOT a <Card> carrying
        // the moving creature's identity. Rendering the same instId (with its layoutId) in two slots
        // at once makes Framer see the layoutId "appear in place" at the destination on resolution
        // instead of sliding from the source — the move teleports (verified 2026-06-26). The real
        // creature stays solid at its source slot and slides here cleanly when the move resolves.
        <MoveGhost card={pendingMoveGhostCard} />
      ) : pendingCard ? (
        <Card
          card={pendingCard}
          inSlot
          faceMode="owner"
          ghost
          layoutCarrier={isAnchorRender(pendingCard, posKey)}
        />
      ) : (
        <span style={{ color: "#444", fontSize: 11 }}>{posKey}</span>
      )}
    </div>
  );
}

// ---------- Hazard on a slot ----------

const HAZARD_LABEL: Record<HazardKind, { label: string; title: string }> = {
  caltrops: {
    label: "⚠ caltrops",
    title: "Caltrops: the first creature to enter this slot takes 1 damage and 1 bleed.",
  },
};

function HazardBadge({ kind }: { kind: HazardKind }) {
  const { label, title } = HAZARD_LABEL[kind];
  return (
    <div
      title={title}
      style={{
        position: "absolute",
        top: 2,
        left: 2,
        right: 2,
        zIndex: 2,
        fontSize: 9,
        padding: "1px 4px",
        borderRadius: 3,
        background: "rgba(120, 40, 30, 0.85)",
        border: "1px solid #c0583a",
        color: "#f3c9b8",
        textAlign: "center",
        pointerEvents: "none",
      }}
    >
      {label}
    </div>
  );
}

// ---------- Equipment on a host ----------
//
// Equipment has no slot (§29) — it shows as small tags under its host: attached (solid), pending
// this play window (ghost, click to cancel), or committed face-down awaiting its flip. Each tag
// carries the equipment card's layoutId, so it slides from the hand onto the host.

type EquipTagState = "attached" | "pending" | "faceDown";

function EquipmentStrip({
  state,
  host,
  loc,
  side,
}: {
  state: GameState;
  host: CardInstance;
  loc: string;
  side: Side;
}) {
  const tags: Array<{ id: InstId; tag: EquipTagState }> = [];
  for (const id of host.equipment) tags.push({ id, tag: "attached" });
  const pending = state.currentEncounter?.locationData[loc]?.pending.equipment[host.instId] ?? [];
  for (const id of pending) tags.push({ id, tag: "pending" });
  for (const card of Object.values(state.cards)) {
    if (card.equipCommit?.hostInstId === host.instId) tags.push({ id: card.instId, tag: "faceDown" });
  }
  if (tags.length === 0) return null;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 2, width: 100 }}>
      {tags.map(({ id, tag }) => {
        const card = state.cards[id];
        return card ? <EquipTag key={id} card={card} tag={tag} ownerView={side === "player"} /> : null;
      })}
    </div>
  );
}

function EquipTag({
  card,
  tag,
  ownerView,
}: {
  card: CardInstance;
  tag: EquipTagState;
  ownerView: boolean;
}) {
  const def = getCardDef(card.defKey);
  const hidden = tag === "faceDown" && !ownerView;
  const label = hidden ? "? equipment" : def.name;
  return (
    <motion.div
      layout
      layoutId={`card-${card.instId}`}
      title={hidden ? "Face-down equipment" : `${def.name} — ${def.text}`}
      onClick={
        tag === "pending"
          ? (e) => {
              e.stopPropagation();
              actionCancelPendingEquipment(card.instId);
            }
          : undefined
      }
      style={{
        boxSizing: "border-box",
        fontSize: 9,
        padding: "2px 5px",
        borderRadius: 3,
        background: tag === "attached" ? "#22222c" : "transparent",
        border: `1px ${tag === "pending" ? "dashed #5a6a8a" : tag === "faceDown" ? "solid #6a5a20" : "solid #3a3a48"}`,
        color: tag === "attached" ? "#d8c89a" : "#8a8aa0",
        opacity: tag === "pending" ? 0.6 : 1,
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis",
        cursor: tag === "pending" ? "pointer" : "default",
      }}
    >
      ⚒ {label}
      {tag === "faceDown" && ownerView ? " (face-down)" : ""}
    </motion.div>
  );
}

// A pending-move destination preview — a translucent, dashed, card-shaped box naming the creature
// that's heading here. Intentionally a plain <div> (NOT a <Card>): rendering the moving creature's
// real identity here would block its layoutId slide from the source (see the note at the call site).
function MoveGhost({ card }: { card: CardInstance }) {
  const def = getCardDef(card.defKey);
  return (
    <div
      style={{
        boxSizing: "border-box",
        width: 100,
        height: 130,
        padding: 6,
        borderRadius: 4,
        border: "1px dashed #5a6a8a",
        background: "rgba(74, 138, 239, 0.05)",
        color: "#8a9ac0",
        opacity: 0.6,
        display: "flex",
        flexDirection: "column",
        gap: 4,
        fontSize: 11,
        userSelect: "none",
      }}
    >
      <span style={{ fontWeight: 600 }}>{def.name}</span>
      <span style={{ fontSize: 9, marginTop: "auto" }}>↧ moving here</span>
    </div>
  );
}
