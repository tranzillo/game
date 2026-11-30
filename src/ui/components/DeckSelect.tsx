// Deck-selection menu — shown before a run starts (whenever the world has no nodes).
//
// One panel per starter deck (src/data/starter-decks.ts). Built cards are listed normally;
// cards not built yet are dimmed with their blocker, and are left out of the run deck. A deck
// with no built cards can't be started.

import { STARTER_DECKS, playableDefKeys, type StarterDeck } from "../../data/starter-decks.ts";
import { actionStartRun } from "../../store/actions.ts";

export function DeckSelect() {
  return (
    <div style={{ flex: 1, padding: 24, overflow: "auto" }}>
      <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 4 }}>Choose a starter deck</div>
      <div style={{ fontSize: 12, color: "#888", marginBottom: 20 }}>
        Singletons. Dimmed cards aren't built yet and are left out of the run deck.
      </div>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "stretch" }}>
        {STARTER_DECKS.map((deck) => (
          <DeckPanel key={deck.id} deck={deck} />
        ))}
      </div>
    </div>
  );
}

function DeckPanel({ deck }: { deck: StarterDeck }) {
  const built = playableDefKeys(deck).length;
  const total = deck.cards.length;
  const canStart = built > 0;

  return (
    <div
      style={{
        width: 280,
        display: "flex",
        flexDirection: "column",
        background: "#0e0e14",
        border: `1px solid ${deck.accent}66`,
        borderTop: `3px solid ${deck.accent}`,
        borderRadius: 6,
        padding: 14,
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
        <span style={{ fontSize: 16, fontWeight: 700, color: deck.accent }}>{deck.name}</span>
        <span style={{ fontSize: 11, color: "#888" }}>{deck.stat}</span>
        <span style={{ marginLeft: "auto", fontSize: 11, color: "#888" }}>
          {built}/{total} built
        </span>
      </div>
      <div style={{ fontSize: 12, color: "#aaa", margin: "8px 0 12px", lineHeight: 1.4 }}>
        {deck.blurb}
      </div>
      <ul style={{ listStyle: "none", margin: 0, padding: 0, flex: 1 }}>
        {deck.cards.map((card, i) => (
          <li
            key={`${card.name}-${i}`}
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 8,
              fontSize: 12,
              padding: "3px 0",
              borderBottom: "1px solid #1c1c26",
              color: card.defKey ? "#e8e8e8" : "#5a5a66",
            }}
          >
            <span>{card.name}</span>
            {!card.defKey && card.blocker && (
              <span style={{ fontSize: 10, fontStyle: "italic" }}>{card.blocker}</span>
            )}
          </li>
        ))}
      </ul>
      <button
        onClick={() => canStart && actionStartRun(deck.id)}
        disabled={!canStart}
        style={{
          marginTop: 14,
          padding: "8px 12px",
          background: canStart ? "#1a1a22" : "#121218",
          color: canStart ? "#e8e8e8" : "#555",
          border: `1px solid ${canStart ? deck.accent : "#2a2a35"}`,
          borderRadius: 4,
          fontSize: 13,
          cursor: canStart ? "pointer" : "default",
        }}
      >
        Start run with {deck.name} ({built} cards)
      </button>
    </div>
  );
}
