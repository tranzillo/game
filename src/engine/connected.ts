// "Connected" — the working name for the supply-line concept (REBUILD_PLAN §34 *Control*,
// DECISIONS 2026-11-21).
//
// A structure is connected to the current encounter if it sits on one of the encounter's
// locations, or on a node along your traveled path. Connection never breaks; building at a node
// you don't end up traveling through just means it never connects.
//
// The traveled path is the set of nodes the pawn has been to (status "encountered" — the same
// set §34 calls "controlled"). Only the player has a traveled path; for the AI, connected means
// the encounter's locations.

import type { GameState, Side } from "./types.ts";

/** Is a structure at `nodeId` on `side` connected to the current encounter? */
export function isNodeConnected(state: GameState, side: Side, nodeId: string): boolean {
  const enc = state.currentEncounter;
  if (!enc) return false;
  if (enc.locationNodeIds.includes(nodeId)) return true;
  if (side !== "player") return false;
  return state.world.nodes.some((n) => n.id === nodeId && n.status === "encountered");
}

/** Every node a `side` structure could be connected from: encounter locations, then the path. */
export function connectedNodeIds(state: GameState, side: Side): string[] {
  const enc = state.currentEncounter;
  if (!enc) return [];
  const out = [...enc.locationNodeIds];
  if (side === "player") {
    for (const n of state.world.nodes) {
      if (n.status === "encountered" && !out.includes(n.id)) out.push(n.id);
    }
  }
  return out;
}
