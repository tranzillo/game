// Starter decks — the player picks one before a run starts (deck-selection menu).
//
// Source of truth for the lists: CARD_DESIGN.md *Red pool* / *Green pool* / *Blue pool*
// (agreed 2026-11-21 / 2026-11-26). Every starter is singletons, 12–16 cards.
//
// Each entry is the designed card. `defKey` is set only once the card is built AND playable in
// the engine; entries without one are shown in the menu as "not built yet" and left out of the
// run deck. `blocker` says what's missing. As cards get built, fill in their defKey here — the
// menu and the run deck pick them up automatically.

export type StarterDeckId = "red" | "green" | "blue";

export interface StarterCardEntry {
  /** Card name as designed (CARD_DESIGN.md). */
  name: string;
  /** Registered def key, once the card is built and playable. */
  defKey?: string;
  /** Why it isn't playable yet (shown in the menu). */
  blocker?: string;
}

export interface StarterDeck {
  id: StarterDeckId;
  name: string;
  /** Stat the color is tied to (REBUILD §26 Stat identities). */
  stat: string;
  /** Accent color for the menu. */
  accent: string;
  blurb: string;
  cards: StarterCardEntry[];
}

export const STARTER_DECKS: StarterDeck[] = [
  {
    id: "red",
    name: "Red",
    stat: "Force",
    accent: "#e0533d",
    blurb:
      "Goblins and ogres. Assign each card to the location state it wants — alone, crowded, contested, taking damage. Acquires creatures with Recruit.",
    cards: [
      { name: "Goblin Recruiter", defKey: "r6" },
      { name: "Goblin Scavenger", defKey: "r15" },
      { name: "Goblin Berserker", defKey: "r8" },
      { name: "Goblin (TBD)", blocker: "design open" },
      { name: "Goblin (TBD)", blocker: "design open" },
      { name: "Ogre Pit-Fighter", defKey: "r5" },
      { name: "Ogre Challenger", defKey: "r9" },
      { name: "Recruit", defKey: "r4" },
      { name: "Battle Driver", defKey: "r10" },
      { name: "Goblin Bombardment", defKey: "r12" },
      { name: "Rally", blocker: "redesign" },
      { name: "Crude Axe", defKey: "r2" },
      { name: "Wood Shield", blocker: "deferred" },
      { name: "Training Grounds", defKey: "r16" },
    ],
  },
  {
    id: "green",
    name: "Green",
    stat: "Tempo",
    accent: "#4fb36a",
    blurb:
      "Rebels and creatures of the wild. Green moves everyone — stealth re-flips displacers, hazards and bleed punish the moved. Acquires with Reroute.",
    cards: [
      { name: "Pathfinder", blocker: "needs a second move per turn" },
      { name: "Slinger", defKey: "g4" },
      { name: "Rebel Harrier", defKey: "g10" },
      { name: "Rebel Runner", blocker: "not built yet" },
      { name: "Rebel Outrider", defKey: "g5" },
      { name: "Rebel Marksman", blocker: "not built yet" },
      { name: "Briar Wolf", defKey: "g9" },
      { name: "Tame Beast", defKey: "g16" },
      { name: "Feigned Retreat", defKey: "g11" },
      { name: "Throw Caltrops", defKey: "g12" },
      { name: "Aimed Shot", defKey: "g14" },
      { name: "Reroute", defKey: "g13" },
      { name: "Forage", defKey: "g6" },
      { name: "Shortbow", defKey: "g15" },
      { name: "Supply Depot", blocker: "not built yet" },
    ],
  },
  {
    id: "blue",
    name: "Blue",
    stat: "Insight",
    accent: "#4a8aef",
    blurb:
      "Scholars, tokens and the Past. Copy actions, recall what's been cast, and transcribe the best tokens into your deck at the Academy.",
    cards: [
      { name: "Study", blocker: "not built yet" },
      { name: "Ice Bolt", defKey: "spark" },
      { name: "Archive", blocker: "not built yet" },
      { name: "Recall", blocker: "not built yet" },
      { name: "Notebook", blocker: "not built yet" },
      { name: "Spellbook", blocker: "not built yet" },
      { name: "Academy", blocker: "not built yet" },
      { name: "Scholar", blocker: "not built yet" },
      { name: "Mana Rock", blocker: "not built yet" },
      { name: "Historian", blocker: "not built yet" },
      { name: "Archeologist", blocker: "not built yet" },
      { name: "Flame Keeper", blocker: "rework" },
      { name: "Font Keeper", blocker: "not built yet" },
      { name: "Tome Golem", blocker: "not built yet" },
    ],
  },
];

export function getStarterDeck(id: StarterDeckId): StarterDeck {
  const deck = STARTER_DECKS.find((d) => d.id === id);
  if (!deck) throw new Error(`getStarterDeck: unknown deck ${id}`);
  return deck;
}

/** The def keys that go into the run deck: built entries only. */
export function playableDefKeys(deck: StarterDeck): string[] {
  return deck.cards.flatMap((c) => (c.defKey ? [c.defKey] : []));
}

/**
 * The enemy summoner's run deck. Placeholder until AI decks are designed (CARD_DESIGN.md *Slice
 * enemy decks*): it's the pre-deck-selection dev list, so the AI keeps the content it was tuned
 * against. Independent of the player's starter pick.
 */
export const ENEMY_RUN_DECK: string[] = [
  "r1", "r1", "r3", "r3", "r5", "r7", "r8", "r9", "r10", "r12", "r13", "r14",
  "g3", "g4", "g6", "g8",
  "spark", "spark", "watcher",
];
