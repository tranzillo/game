# Card design — working space

> Living document. Active card-design state. Patched as we converge.
> Once cards are locked, they migrate into a permanent section in DESIGN.md.

## How to use this doc

- **Tables** are the at-a-glance state of each pool. One row per card.
- **Status column** values: `proposed` (Claude drafted, awaiting feedback) / `discussing` (in-flight) / `agreed` (locked) / `rejected` (dropped) / `parked` (held for later sessions).
- **Currently working on** at top pins the 1-2 cards under active discussion; full notes live there.
- **User comments stay in chat**; Claude patches the doc as discussion converges.
- Cost notation: `0` = free; `≥1F` = at-least-1-Force-here; `≥1T` = at-least-1-Tempo-here; compounds use `+` (`≥2F + ≥1T`).
- Stats notation: `F/T/D` columns are Force / Tempo / Durability. Other stats (Insight / Resolve / Spite) are excluded from starters by framework.

## Vocabulary (side-relative, drop "row", drop friendly/enemy/neutral)

Card text uses **relational** language, not ownership language. This survives side-swaps cleanly.

**Side terms:**
- `your side` — the side currently controlling the card.
- `the other side` — the opposite side from the speaker.
- `here` (default scope, often unprinted) — the location the card is at.
- `(here)` — explicit clarification when needed.

Words like *enemy*, *friendly*, *neutral* are **retired** from card text. They conflate ownership-as-static-property with the actual relational state, which is mutable (creatures can swap sides via Nightmare-class effects).

**Position terms:**
- `in front` (replaces "in the front row") — same-side, front-row position.
- `in back` (replaces "in the back row") — same-side, back-row position.
- `the creature in front of this` — directly forward in the same column, on the same side.
- `across` — directly opposite this slot, on the other side. A creature in your front-left has an "across" relationship to the front-left slot on the other side. Used for cross-side positional targeting.
- `left / right / middle` — column position, used only when grid geometry requires (most cards don't).

The word *row* is dropped — *front* and *back* are unambiguous on their own.

**Buff/debuff durations.** A buff or debuff is a property of the *target*, not the source. Once applied, the modifier lives on the target creature; the source has nothing to do with it after that moment. Three durations:
- **Default (no duration printed)**: the buff/debuff lasts as long as the *target* stays in play. Resets when the target leaves play (dies, is destroyed, is removed). The source can die immediately after applying — doesn't matter; the modifier is on the target now. *Example:* Hexer's flip-up `-1 Force` stays on the target as long as the target is in play, even if Hexer dies in the same turn.
- **End of turn / end of phase / until trigger**: scoped explicitly by the printed clause. Lifts at the named timing regardless of whether the target is still in play.
- **Permanent**: persists across the target's pile cycling within the run. A creature debuffed permanently and sent to the graveyard, then raised back into play, retains the debuff. The instance state rides with the target through deck/hand/discard/graveyard transitions.

**Trigger-on-leave-play effects (deathwish, etc.) work fine with default duration.** The debuff lands on the target; both the source and the trigger are then irrelevant. A Cultist Martyr's deathwish `-1 Force` debuffs a creature on the other side; Martyr is dead, but the debuff lives on the target as long as the target lives.

**Combat: back row blocks; back row doesn't attack.** Back-row creatures don't attack (unless they print a ranged pattern), but they *do block for the summoner* and *take damage*. A creature pushed from front to back is still a target — it just no longer projects Force at the location and no longer participates in front-row combat patterns.

**Death event rule.** Any creature transitioning from play to the graveyard is *dying*, regardless of how it got there. Combat damage, sacrifice, deathwish triggers, removal effects — all are death events. Death-triggered effects (deathwish, "when a friendly creature dies, ...", graveyard-fillers) all fire on any death event. The mechanism doesn't matter; the *transition* matters.

This generalizes: leaving play to a dead zone is *death*. Three dead zones, three death types:
- Creature → graveyard = death (deathwish fires).
- Structure / equipment → junkyard = demolition (reward-tier collapse-class triggers fire — none in starter).
- Card → exile = banished (no triggers fire from exile transitions; exile is the no-recursion zone).

Specific cards may print exceptions: a *Buried Alive* keyword (reward-tier Black) might print *"This goes to the graveyard without dying"* — bypassing death-triggers, useful for setting up graveyard-recursion without paying the death-event cost. Exceptions are reward-tier; the default is "play → graveyard = death."

**Equipment defaults:**
Equipment text starts with just *Equip.* — no side qualifier. The rule that equipment attaches to a creature on your side is **the default**. Cross-side equipment (the rare exception) prints explicitly: *"Equip to a creature on the other side."* Same as the default-local scope rule: print the exception, not the default.

**Equipment piles destination (the host-side rule):**
- Equipment goes to the **junkyard** when it leaves play (not the graveyard — see *Junkyard as a separate zone*).
- *Whose junkyard?* Whichever side the host was on at the moment the equipment leaves play.
- Cross-side equipment (equipped to a creature on the other side): when that creature dies, the equipment goes to the **other side's junkyard** — you've lost it forever.
- **Magnetic** equipment overrides the host-side rule: it always returns to *your* junkyard, regardless of which side the host was on.
- Equipment text can also override the host-side rule for *the host*: a card like a stealswap-equipment can print *"When the wielder dies, they go to your graveyard."* This is a one-shot card-acquisition equipment — equip to an enemy, kill the host, steal the body. Without Magnetic, you still lose the equipment itself.

**Junkyard as a separate zone.**
- **Graveyard** — the pile for *creatures*. Creatures go here when they die.
- **Junkyard** — the pile for *structures and equipment*. They go here when they leave play.
- **Discard pile** — the pile for *actions*. Actions go here on resolve (per existing rule), then reshuffle into the deck when the deck runs out.

The split matters for graveyard-recursion mechanics (Black raise targets creatures in the graveyard, not equipment in the junkyard) and for equipment-recursion mechanics (Magnetic targets equipment in the junkyard, not creatures in the graveyard).

**Magnetic as scope-shifting.** The same Magnetic keyword prints differently per card type:
- **Magnetic on an equipment card itself:** affects that one equipment — when it leaves play, it returns to your junkyard regardless of host side.
- **Magnetic on a structure:** scope-extends to all equipment at this location — every equipment leaving play here gets pulled to your junkyard, including equipment originally owned by the other side. The structure becomes *stealswap for equipment*.

Same keyword, different scope based on the card type printing it. This is a general design pattern worth noting: **the same effect printed on different card types has different scopes by virtue of the host card-type's natural scope.**

**Neutrals are biome-native cards, not a third side.** Neutrals are the cards already at a location before the player or AI arrives. They sit in slots. When an encounter starts, neutrals contribute stats to whichever side they ended up on (typically opposite the player at encounter start, but Nightmare-style conversions can shift them). Their card text and color reflect the **biome** of the location they live in (a coastal location's neutral is Blue-flavored; a mountain forge is Red-flavored). The shared card pool includes biome-themed cards available exclusively as neutrals.

**One shared card pool, three windows:**
1. **Starter pool** — cards seeded into player decks at run start, biome-flavored per choice.
2. **Enemy decks** — designer-curated, color-themed decks the AI runs.
3. **Neutral biome-natives** — cards seeded into specific biomes/locations, encountered when the player arrives.

All three are drawn from one pool. The conversion verbs (Nightmare for Black, Recruit for Red, Reroute for Green, Research for Blue, Convert for White) are how cards from any of the three windows enter the player's deck.

## Stat model — local, global, scaling-reference

Every stat does **three things**:

| Stat | Local (at this location) | Global / summoner-side | Scaling reference |
|---|---|---|---|
| **Force** | Sum of Force on **front-row** living creatures, structures, and terrain at this location (per side). Back-row creatures don't print Force to the location regardless of their printed Force value. Used for cost-payment, combat damage projection, comparative checks. | Damage-to-summoner via combat fall-through. | Card text references "Force here" as a scaling number for damage payloads, threshold checks. (Reward-tier — starters use fixed values.) |
| **Tempo** | Sum of Tempo on living creatures, structures, terrain at this location (per side). Any position. | Higher Tempo total wins **side priority**; ties alternate per turn. | **Actions don't print Tempo.** An action's queue Tempo = the location's Tempo (caster's side) at resolve time. Tempo-printers are *temporal anchors* — kill them mid-phase to delay opposing actions. |
| **Insight** | Sum of Insight at this location (per side). Any position. | Summed globally across all your locations → adds to your draw count for the turn. | Cost-reduction patterns (Blue's signature — *"this Spell costs 1 less Insight per Insight here above 2"*); scope-extension; perception scaling. |
| **Resolve** | Sum of Resolve at this location (per side). Any position. | Summed globally across all your locations → adds to your kept hand size at cleanup. | Threshold tier-jumps (White's signature — *"if Resolve here ≥3, this Prayer's effect doubles"*); healing magnitude; divine-shield-class effects. |
| **Spite** | Sum of Spite on living creatures, structures, terrain at this location (per side). Any position. | **Summoner thorns:** when an attacker breaks through and damages your summoner, the location's Spite total (your side) deals retaliation damage to the attacker. Fires only if the target actually loses Durability. | Retaliation magnitude scaling, debuff persistence, curse intensity. Black's signature scaling style. |

**Force is the only stat with a special positional rule.** Force at a location comes from *front-row* creatures only. Back-row creatures contribute their other stats normally but their Force is dormant (zero contribution to location Force).

**Tempo, Insight, Resolve, Spite have no row rule.** All living creatures at the location, front or back, print these stats normally.

**Dead creatures don't print stats.** This is the only universal gating. Position only matters for combat (who attacks/blocks) and for the special Force rule.

**Why Spite-on-summoner feels "gated by survival":** an attacker only reaches the summoner if no creature is in their way — meaning the would-be blocker either wasn't there or died. If the blocker died, that creature's Spite stops printing (because the creature is dead). So the summoner-thorns total at the moment of breakthrough is whatever Spite is *still alive* at the location. **It's slot economy, not a row rule.**

**Spite is pure retaliation, not damage reduction.** The Spite-printing target takes the full damage; the attacker takes Spite-equal damage back **if and only if the target lost Durability**. A 0-damage attack absorbed elsewhere doesn't trigger Spite. Even when the Spite-creature dies to the attack, Spite still fires (Durability went to 0, that's a reduction). Spite is *cost imposed on the attacker*, not *defense for the defender*.

**Position matters for combat geometry.** Front-row creatures attack and can be attacked; back-row creatures generally don't unless they have ranged attack patterns. The Force rule above is part of this combat-geometry logic — Force is *combat damage projection*, so only front-row Force projects. The other stats aren't combat-projection stats and don't need the same restriction.

## Stat as effect-scaling reference

Card text can reference any local stat total as a numerical input for scaling effects. The location's stat is read at **resolve time**.

Each color has a *flavor-distinctive* scaling pattern:

- **Force scaling (Red):** direct numerical multiplication — damage payloads, threshold checks. Red's bluntest tool.
- **Tempo scaling (Green):** queue manipulation, off-cycle attack triggers — manipulates *time*. Green's identity.
- **Insight scaling (Blue):** **cost reduction**, scope extension, perception scaling. Manipulates *the rules of casting*. Blue's identity.
- **Resolve scaling (White):** **threshold tier-jumps** — effects double or transform when Resolve crosses a threshold. White's patience-as-power identity.
- **Spite scaling (Black):** retaliation magnitude, debuff intensity, curse persistence. Retribution scaling. Black's identity.

Direct multiplication (`deal damage equal to Force here`) is the simplest pattern, used mostly by Red. Other colors use *cleverer* scaling shapes that match their identity.

## Buffs and debuffs — three durations

A buff or debuff is **a property of the target**, not the source. Once a card applies a modifier to another card, the modifier lives on the target. The source is irrelevant after that moment — it can die instantly and the modifier persists on the target normally. Three durations:

1. **Default (no duration printed)** — the modifier lasts as long as the *target* stays in play. Resets when the target leaves play (dies, is destroyed, is removed). *Example:* Hexer's flip-up `-1 Force` lives on the targeted creature as long as that creature is in play. Hexer can die immediately after the flip-up; doesn't matter.
2. **Scoped duration** — explicitly printed timing: *"until end of turn"*, *"until end of phase"*, *"until [trigger]"*. Lifts at the named timing regardless of target lifetime.
3. **Permanent** — printed as `permanent` or `permanently`. Persists across the target's pile cycling within the run. A creature debuffed permanently and sent to the graveyard, then raised back into play, retains the debuff. The instance state rides with the target through deck/hand/discard/graveyard transitions. Permanent buffs/debuffs are reward-tier (most starter cards use default-while-target-in-play).

**Trigger-on-leave-play effects (deathwish, etc.) work fine with default duration.** The debuff lands on the target; the source's death is irrelevant. Cultist Martyr's deathwish `-1 Force` lands on a creature, and persists on that creature for as long as the creature is in play, even though Martyr is dead.

**Strategic depth from the default rule:** Black's debuff lattice accumulates on opposing creatures — Hexer's debuff plus Martyr's deathwish plus Bone Cairn's recurring fires can stack -3 Force or more on a single target. The debuffs only reset when *the targets* leave play. **Counterplay is to kill or remove the debuffed creature**, not to kill Black's debuff sources. Once cursed, a creature stays cursed until it dies.

**Bone Cairn doesn't need to survive for its applied debuffs to stick.** Each cleanup, Bone Cairn fires; the -1 Force lands on a target and lives on that target. If Bone Cairn is destroyed mid-encounter, the previously-applied debuffs all persist on their targets. Bone Cairn just stops adding new ones.

**Permanent buffs/debuffs are the reward-tier upgrade.** A reward Bone Cairn variant might print `permanently` to make its debuffs survive even the target's death-and-revival via pile cycling. That's the reward-tier power level.

## Card text style

Card text is **short and narrative**. Rules text handles edge cases. Cards say what they *do*; the rules engine handles "what if there's no slot?" / "what if no target exists?" via standard fizzle behavior.

Examples:
- Good: *"If you have more Force here, a creature in front on the other side moves to the front on your side."*
- Bad (over-engineered): *"If your side here has more Force in front than the other side, the creature in front on the other side here moves to the front on your side (if a slot is available). The taken creature joins your piles."*

Conversion verbs imply *the taken creature joins your piles* by virtue of being a conversion verb — that's the conversion. Card text doesn't repeat it.

**Costs follow the same default-implied rule.** A stat requirement of `≥1` of the relevant stat is the default and isn't printed on the card. Only exceptions are spelled out:
- `≤` (less-than) requirements.
- Comparisons against the other side's stats at the location.
- Compound or alternative cost types.

"Your stats here" is the default scope and isn't printed either. Only cross-side comparisons or scope-expansions get printed text.

## Anchoring constraints (starter pool) — retired

Retired 2026-11-21 (DECISIONS 2026-11-21). The 6-card starter pool framework and its constraints (no Insight/Resolve/Spite printing, no damage actions in starters, no deal-damage-on-flip, one mechanic per card, simple cost grammar, etc.) no longer apply: starter decks are now 12–16 cards and Blue's starter prints Insight-granting creatures and damage actions. Per-color pool sections below may still cite these constraints; treat those citations as historical.

## Currently working on

**2026-11-21:** building starter decks (12–16 cards each) for a deck-selection menu before a run starts. Blue, Red and Green pools rewritten (see *Blue pool* / *Red pool* / *Green pool* below). Red has 2 TBD goblins and Rally to redesign. Card acquisition (how each color adds real cards of each card type to its deck) is open across colors — Blue's answer is Transcribe (Academy).

> The prior "currently working on" notes (vertical-slice, Red-only scope) were retired 2026-11-21; the slice shipped and the rebuild superseded that plan. Pool sections below other than Blue still predate the rebuild — verify against `src/data/` and REBUILD_PLAN.md before relying on them.

---

## Captured ideas — multi-color biomes (DESIGN.md write-up later)

**Biome geography includes color-pair hybrid biomes.** Where two single-color biomes meet on the overworld map, a hybrid biome emerges with multi-color flavor. These biomes:

1. **Seed multi-color neutral cards** (cards with both colors' flavors and stats). These are the *only* place multi-color cards appear naturally — multi-color decks are a *route choice*, not a draft choice.
2. **Print location effects that reflect the intersection** of the two colors' identities. The effect typically *disables* or *modifies* mechanics from outside-the-pair colors, creating routing pressure.

**Working sketches per color pair:**
- **Blue-White (Parliament):** *"Creatures cannot change sides here."* (Disables Black's Nightmare, Red's Recruit, Green's Reroute, White's Convert. Blue's Research is unaffected — it doesn't change sides; it copies.)
- **Red-White (Battlefield Cathedral):** *"Creatures here can't be debuffed below 1 Force."* (Disables Black's debuff lattice from neutralizing Red+White presence.)
- **Red-Green (Wildlands):** *"Creatures with 0 Tempo can't act here."* (Penalizes pure-Force decks; rewards Tempo investment.)
- **Red-Blue (Storm Coast):** *"Spells dealing damage here deal +1."* (Boosts Red+Blue spell aggression.)
- **Red-Black (Wastelands):** *"Creatures here ignore retaliation."* (Cleave kills cleanly; thorns-style retaliation suppressed.)
- **Green-White (Sanctuaries):** *"Creatures here regenerate 1 Durability at start of upkeep."* (Free heal layer; passive sustain.)
- **Green-Blue (Mistlands):** *"Cards revealed here can be re-stealthed at end of phase."* (Stealth re-flip combos enabled at the location.)
- **Green-Black (Decay):** *"Creatures dying here go directly to your hand."* (Recursion-via-death; Black's flavor extended into Green's tempo.)
- **Blue-Black (Catacombs):** *"When a creature dies here, draw a card."* (Insight from death; Blue+Black scholar-of-the-dead flavor.)
- **White-Black (Ossuaries):** *"At end of turn, the side with less Durability lost this turn restores 1 to a creature."* (Mutual healing; opposing-side flavors balance.)

**Why this is rich:**
- **The biome map is the strategic terrain of the run.** Routing through Parliament shuts down 4 of 5 conversion verbs — most colors must avoid it. Routing through Wastelands enables Red-Black combat aggression but penalizes White's healing.
- **Color-pair biomes are *negative-space* effects.** They disable or modify, rather than enable. This creates *route-friendly* and *route-hostile* terrain for each color identity.
- **Multi-color cards live in these biomes exclusively.** A Red-Black multi-color creature is found only in Wastelands. A Blue-White Parliament card is found only in Parliament biomes. **Multi-color is geographic, not draftable.**
- **Pillar 1 deepens.** "The map is the battlefield" → "the map's color geography is the strategic context of every encounter." Routing decisions become identity-relevant decisions.

Held as a captured idea. Full DESIGN.md write-up when we work on the map / biome system.

---

## Captured ideas — hazards and damage-type statuses (2026-11-26, not committed)

Getting the idea down; not committed to.

**Hazards are statuses on slots.** They alter slots at locations, like a mark for slots on the board. The pattern: Tempo moves enemies into hazards (setup and payoff).

- **Enter** here means a creature summoned into the slot *or* moving into it. Either one triggers the hazard. Each hazard has its own rules for how long it lasts.
- **Throw (or Drop) Caltrops** (action): marks a random slot on the other side here as a hazard. The action leaves its action slot once it flips and the hazard is applied. The first creature to enter takes 1 damage and gets 1 bleed, then the hazard is removed.
- **Inert:** no status applies to an Inert creature, by rule or by design (freezing or shocking Inert is not applicable).
- **Bleed and movement:** a bleeding creature might take 1 damage when it moves or is moved. This combos with Tempo's repositioning.

**A status per damage type,** alongside bleed (Tempo) and poison (Spite):

- **Fire (a hazard), Force.** When a creature is damaged by an explosion, there's a chance (say 50/50) to set its slot on fire. A burning slot deals damage, then has a chance to go out or keep burning (50/50 to start, may need revisiting). When it burns is open. An upkeep tick overlaps poison. End of turn is out of phase but intuitive for the day cycle (does fire burn through the night?). End of combat would kill the Berserker synergy. **Start of combat** keeps the tick in Force's phase and is the current lean. Goblin Bombardment could get explosive typing; the fire chance makes it much more interesting.
- **Chill / freeze, Insight.** A creature damaged by a frost spell is chilled for the rest of the phase. A chilled creature that takes cold/frost damage is frozen and skips the next phase. Freeze differs from Sleep: Sleep lasts turns (days) and is interrupted by damage. An idea, not decided: frozen creatures take half damage (rounded up). That would let you freeze your own creatures tactically if actions that chill without dealing damage were printed.
- **Shock, Resolve.** When lightning strikes a creature, there's a chance to lower a random stat of at least 1 by 1 (not below 0) until end of turn. It's meant to further protect the pacifist playstyle it's paired with.

---

## Red pool — goblins, ogres, Recruit, Training Grounds

> Rewritten 2026-11-21 (see DECISIONS 2026-11-21 *Red starter* and 2026-11-26 *Draw-first reverted*). Replaces the earlier Red starter (R1–R6) and Red reward (RR1–RR6) sections. Card text is working text; names will change. Requirement notation: `0` = none; `1F` = at least 1 Force here.

**Identity:** multi-location means Red can't go all-in on one plan at one location. Each conditional card wants a location state — alone (Pit-Fighter), crowded (Bombardment), contested (Challenger, Recruit), taking damage (Berserker, Battle Driver) — and the puzzle is assigning cards to locations each turn. Free goblins get a body down everywhere on turn 1; the 2F ogres follow (the warband makes way for a champion). Red acquires creatures with **Recruit** and equipment with **Goblin Scavenger**; **Training Grounds** is its run-building structure.

**Red starter (12 named + 2 TBD goblins, singletons, agreed 2026-11-21; Bully cut 2026-11-26):**

| Name | Type | Req | F | D | Text | Status |
|---|---|---|---|---|---|---|
| Goblin Recruiter | creature | 0 | 1 | 2 | On flip-up: recruit. | agreed (alone condition removed) |
| Goblin Scavenger | creature | 0 | 1 | 2 | On flip-up: swap a card in your junkyard with a card in the junkyard here. | agreed (new) |
| Goblin (TBD) | creature | ? | ? | ? | — | open (replaces Goblin Bully 2026-11-26 — repositioning is Tempo's) |
| Goblin Berserker | creature | 0 | 1 | 2 | Gains +1 Force this turn each time it takes damage this turn. | agreed |
| Goblin (TBD) | creature | ? | ? | ? | — | open (replaces Orc Bruiser) |
| Ogre Pit-Fighter | creature | 2F | 1 | 4 | +2 Force here while no other creature on your side is here. | agreed |
| Ogre Challenger | creature | 2F | 1 | 4 | +1 Force per creature on the other side here. | agreed (reverse-buff dropped) |
| Recruit | action | 0 | — | — | If you have more Force here, a creature in front on the other side moves to the front on your side. | agreed |
| Battle Driver | action | 1F | — | — | Deal 1 damage to a creature on your side here. That creature gains +1 Force this turn. | agreed (rename later) |
| Goblin Bombardment | action | 1F | — | — | Sacrifice a goblin on your side here. Deal damage equal to your Force here to a creature on the other side here. | agreed |
| Rally | action | 0 | — | — | Gain 1 Force here this turn. | **redesign** (draw-first reverted 2026-11-26) |
| Crude Axe | equipment | 0 | — | — | Equip. The wielder's attacks gain cleave. | agreed |
| Wood Shield | equipment | 0 | — | — | Equip. The wielder gains 2 Durability. | **deferred** (2026-11-26: equipment doesn't add Durability; needs a more intuitive design) |
| Training Grounds | structure | 1F | — | — | Creatures on your side gain 1 Force when they flip up at a connected location, until the end of turn. | agreed (new) |

### Rules notes

- **Recruit** checks "more Force here" when it resolves (an effect condition, not a requirement). It's Red's creature acquisition: the recruited creature is in your containment and joins your deck at encounter end.
- **Goblin Scavenger** is Red's equipment acquisition — starting weapons (Axe, Shield) are meant to be traded away. Both picks random; fizzles if either junkyard is empty (likely early in a run). The card you give up stays in the location's junkyard permanently (location piles never reshuffle); the card you take ends up in your deck at encounter end. Local version of the §34 "swap with a pile you control" sketch.
- **Ogres at 2F:** only front-row Force counts toward requirements, so two goblins in front enable an ogre — which then waits in back until a goblin dies and it can move up. Pit-Fighter needs company to summon and then wants to be alone; Bombardment (sacrifice a goblin) is the natural way to clear the company.
- **Rally** needs a redesign. Draw-first was reverted (DECISIONS 2026-11-26), so a temporary-Force action can't enable creatures played that turn. The turn structure is meant to rule that out. As written it only helps combat/cleanup actions (Recruit, Battle Driver, Bombardment).
- **Wood Shield** is deferred. Equipment doesn't add Durability (DECISIONS 2026-11-26), so its +2 Durability text and the Durability floor that came with it are gone. It needs a more intuitive design.
- **Equipment:** one piece per host.
- **Training Grounds** stays on the map (real structure). Creatures usually flip once, so it's an arrival burst — pairs with Recruit's Force check on the turn creatures land. Multiple Grounds along your path stack.
- **Bombardment** damage targets the other side only (text and code agree).

### Retired Red concepts

Dropped from the starter (2026-11-21): Goblin Brawler (lone-champion +1F seed), Orc Bruiser (to be replaced by a goblin), Proof of the Champion (not a starter, maybe not at all), Warbanner (real structure that leaves your deck after one play — replaced by Rally; a token-Warbanner maker or a connected-scope real Warbanner are possible later), Goblin Pike (pierce — replaced by Wood Shield). The pierce and presence-grant engine primitives stay. Goblin Bully cut 2026-11-26: repositioning (including pushing enemies) belongs to Tempo/Green. The push primitive stays for Green.

---
## Green pool — Rebels, stealth, displacement, bleed, ranged

> Rewritten 2026-11-26 (see DECISIONS 2026-11-26 *Green pool; stealth; Tempo-spent retired*). Replaces the slice-era Green starter (G1–G6) and the v0 trap package. Card text is working text; names will change. Requirement notation: `0` = none; `1T` = at least 1 Tempo here.

**Identity:** Tempo is midday: taking action, travelling, positioning. **Green moves everyone**, its own creatures and enemies alike.
- **Rebels** stealth (flip face-down) so that creatures that move enemies flip up again and re-fire.
- **Hazards and bleed** pay off displacement.
- **Ranged + ammo** is the combat plan, with **Supply Depot** as the run-building structure.
- **Reroute** is acquisition.

**Names and tags:**
- **Rebel** is the tribe, but not every Green creature is a Rebel.
- Unaffiliated creatures get generic, evocative names (Pathfinder, Slinger). "Hermit," "druid," "friends of nature," beasts and critters are words that align the vision, not types. Don't use them as tags.
- **Wolf** is a tribal type. **Beast** is a rules keyword, a stat limitation like Inert. Other cards can refer to beasts or to wolves.

**Green starter (15 singletons, agreed 2026-11-26; Tame Beast added 2026-11-27):**

| Name | Type | Tribe / keyword | Req | F/T/D | Text | Status |
|---|---|---|---|---|---|---|
| Pathfinder | creature | — | 0 | 1/1/2 | Can move an additional time each turn. | agreed |
| Slinger | creature | — | 0 | 1/1/2 | Ranged. | agreed (name not final) |
| Rebel Harrier | creature | Rebel | 0 | 1/1/2 | On flip-up: move the creature across from this to a random empty slot on its side. | agreed |
| Rebel Runner | creature | Rebel | 0 | 0/2/2 | On flip-up: move a creature on your side here to another location. | agreed |
| Rebel Outrider | creature | Rebel | 2T | 2/2/3 | On flip-up: stealth another creature on your side here. | agreed |
| Rebel Marksman | creature | Rebel | 1T | 1/2/1 | Ranged. Snipe (attacks the back row first). | agreed |
| Briar Wolf | creature | Wolf · Beast | 1T | 1/2/2 | When this damages a creature in combat, that creature gets 1 bleed. | agreed |
| Feigned Retreat | action | — | 1T | — | Rebels on your side here flip face-down. | agreed |
| Throw Caltrops | action | — | 1T | — | A random empty slot on the other side here becomes a hazard. The first creature to enter it takes 1 damage and 1 bleed, then the hazard is removed. | agreed |
| Aimed Shot | action | — | 1T | — | A ranged creature on your side here makes a ranged attack (uses ammo). The creature it damages gets 1 bleed. | agreed |
| Reroute | action | — | 1T | — | The next non-token card on the other side here to leave play goes to your discard pile instead. | agreed |
| Tame Beast | action | — | 2T | — | Reroute the next Beast on the other side that flips up here to your side here. | agreed 2026-11-27 |
| Forage | action | — | 0 | — | Add 2 ammo to your stockpile here. | agreed (escalation dropped) |
| Shortbow | equipment | — | 0 | — | Equip. The wielder gains a 1F ranged attack. | agreed |
| Supply Depot | structure | — | 1T | — | Ranged creatures on your side at connected locations can use ammo stored here. At encounter end, your leftover ammo in the encounter moves here. | agreed |

### Rules notes

- **Stealth just flips a card face-down.** Everything else is the normal rules:
  - While face-down it isn't in play. It can't be targeted, it adds no stats, and it still occupies its slot.
  - It flips up at the **next phase's flip**, and its flip-up effect fires again because that's what flipping up means.
  - A card stealthed during a flip waits for the next phase's flip, so a card flips at most once per phase and stealth can't loop.
  - Timing is the tactic. Stealthed during main's flip, it's back for combat's flip: the effect fires again before attacks, and it attacks. Stealthed during combat's flip, it's back at cleanup: it dodges that combat.
- **The Harrier puzzle.** Harrier pushes only the creature across from it, so re-flipping it usually finds an empty slot. The play is to move Harrier to face a new enemy, then re-flip it with Feigned Retreat or Outrider.
- **Forced moves** (Harrier) don't use up the moved creature's one move per turn.
- **"Random empty slot"** is shared by Harrier's push and Caltrops' hazard. When the other side has few empty slots, pushes land on hazards often.
- **Hazards:** "enter" means summoned into the slot or moved into it. See *Captured ideas — hazards and damage-type statuses*; hazards are a working idea, not committed.
- **Bleed** follows REBUILD §26 *Stat identities*. Bleed dealing 1 damage when a bleeding creature moves or is moved is an idea, not committed.
- **Aimed Shot** is a ranged attack outside the combat step. It does nothing without a ranged creature on your side here; requiring one is an effect condition, not a requirement. It's an attack, so on-attack triggers fire. Thorns don't (melee only). The Marksman's snipe applies.
- **Reroute** is a lingering action: it occupies your action slot here while it waits. It only catches non-token cards. It needs no expiry rule, because encounter end shuffles it back into your deck.
- **Supply Depot** stays on the map (real structure). It gives §25's run-wide ammo a use: leftover ammo banks at the Depot and feeds later encounters along your path.
- **Forage** gives a flat 2 ammo. The old escalating cost did little in a singleton deck.
- **Tame Beast is a Reroute** (2026-11-27). The Beast flips up normally on its own side; Tame Beast sees that flip and reroutes the Beast to your side here. If you have no room, Tame Beast fizzles and the Beast stays where it is. It lingers in your action slot while it waits, like Reroute. A tamed token is torn up at encounter end like every token; a tamed real Beast card is on your side, so it joins your deck. Early locations make Beast tokens on triggers late in an encounter, which the 2T requirement makes the realistic targets; real Beast cards come later in the run (DESIGN *Run starts: the starter deck sets the home biome*).
- **Briar Wolf + Tame Beast are a story-telling package** (2026-11-27). The Wolf is in your deck because your other very fast creatures worked together and knew how to capture it. Briar Wolf is a Beast, so it can't equip Shortbow.
- **Shortbow sets Force off the front row** (§30). A creature contributes the Force it can bring to combat that turn. In the back row a bow-holder has 1F: shown on the card, counted toward Force here, and dealt by its shot. Force buffs don't change it. In the front row it swings melee at its printed Force. The bow's attack overrides a printed ranged attack.

### Engine needs

New primitives:
- stealth (flip an in-play card face-down)
- bleed
- hazards (slot statuses)
- Reroute (a leave-play redirect watcher); Tame Beast reroutes on a flip-up instead (move to an empty slot on your side here)
- snipe
- an extra move per turn
- cross-location move (Runner)
- off-combat ranged attack (Aimed Shot)
- the Beast keyword
- Depot ammo storage

Built and kept: Ranged, ammo stockpiles, the push move.

Built 2026-11-26/27: stealth, bleed, the Beast keyword, hazards, Reroute, off-combat ranged attack, Tame Beast (lingering actions can watch flip-ups). Green cards built: Slinger, Forage, Rebel Outrider, Briar Wolf, Rebel Harrier, Feigned Retreat, Throw Caltrops, Reroute, Aimed Shot, Shortbow, Tame Beast (11 of 15). Build choices are in DECISIONS 2026-11-27 *Build: hazards (Throw Caltrops), Reroute, Shortbow, Aimed Shot*.

### Retired Green concepts

- **Cut 2026-11-26:**
  - Rebel Sapper, Rebel Saboteur and the Explosive Trap token. Explosions are Force's, and the trap's AoE is retired. They're still defined in `src/data/green-content.ts`; removal waits for the build pass.
  - Shove: too basic, not Tempo-themed. Stealth re-flips of creatures that move enemies replace it.
  - The Grove Druid and Hermit names.
- **Superseded:** Rebel Skirmisher; the old Pathfinder (0/2/2 adjacent move; the name is reused); the v0 Scout's deathwish move; the v0 Pathfinder's Bad Intel quest; Forage's escalating cost; the Tempo-spent principle (retired; see DESIGN.md).

---

## Blue pool — tokens, the Past, and Transcribe

> Rewritten 2026-11-21 (see DECISIONS 2026-11-21). Replaces the earlier Blue starter (B1–B6) and Blue reward (BR1–BR4) sections. Card text below is working text — the templating pass is postponed. Requirement notation: `0` = none; `1I` = at least 1 Insight here; `1F` = at least 1 Force here.

**Identity:** Blue makes tokens of actions (its own and the opponent's), copies from the Past, holds the timeline with Stifle, and turns tokens into real cards with **Transcribe** (Academy). Copying hits either side.

**Starter decks are singletons** (no duplicates), 12–16 cards, built as **card packages** that work together mechanically and/or thematically (2026-11-27; example: Green's Briar Wolf + Tame Beast); starting small (12–14) to make balancing easier. Card acquisition is still open across colors.

**Blue starter (14, agreed 2026-11-21):** Study, Ice Bolt, Archive, Recall · Notebook, Spellbook · Academy · Scholar, Mana Rock, Historian, Archeologist, Flame Keeper, Font Keeper, Tome Golem.
**Benched (in the pool, not the starter):** Stifle (enables archiving *opposing* actions consistently — Archive works with your own play without it), Librarian, Iron Golem.

### Cards

| Name | Type | Req | F | D | Text | Status |
|---|---|---|---|---|---|---|
| Study | action | 0 | — | — | Draw a card. | agreed |
| Ice Bolt | action | 1I | — | — | Deal 1 damage to an opponent here. | agreed (renamed from Spark 2026-11-26: Insight damage is water/ice) |
| Stifle | action | 1I | — | — | Until the end of turn, actions everywhere don't flip up. | agreed (text working) |
| Archive | action | 1I | — | — | Add a token copy of a face-down action in play anywhere to your discard pile. | agreed |
| Recall | action | 1I | — | — | Becomes a random action from the Past whose requirements you meet here, until this leaves play. | agreed (text working) |
| Notebook | equipment | 0 | — | — | Equip. The wielder gains 1 Insight. At the end of the turn, add a token Study to your discard pile. | agreed |
| Spellbook | equipment | 1I | — | — | Equip. The wielder gains 1 Insight. At the end of the turn, add a token Ice Bolt to your discard pile. | agreed |
| Academy | structure | 2I | — | — | At encounter end, if this is connected to a location in the encounter, transcribe a random token you own. | agreed (text working) |
| Scholar | creature | 0 | 0 | 1 | Gain 1 Insight this turn each time an action flips up on your side here. | agreed |
| Historian | creature | 0 | 0 | 1 | On flip-up: add a token copy of a card from the Past to your discard pile. | agreed |
| Librarian | creature | 0 | 0 | 1 | When you would discard an action from your hand, put it on top of your deck instead. | agreed |
| Archeologist | creature | 0 | 0 | 1 | On flip-up: shuffle an equipment card from your junkyard into your deck. | agreed |
| Tome Golem | creature | 1I | 0 | 4 | Gain 1 Force each time an action token is torn up. | agreed |
| Iron Golem | creature | 1F | 0 | 6 | Gain 1 Force this phase each time you draw a card. | agreed |
| Mana Rock | creature | 0 | — | 8 | Inert. Adjacent creatures gain 1 Insight. | agreed |
| Flame Keeper | creature | 1I | 0 | 1 | On flip-up: summon a Fire Elemental token in front of this and add a token Fireball to your discard pile. | **rework** — fire is Force-flavored (DECISIONS 2026-11-26 *Stat identities*) |
| Font Keeper | creature | 1I | 0 | 1 | On flip-up: summon a Water Elemental token in front of this and add a token Blizzard to your discard pile. | agreed |

**Tokens** (every token has requirements; all are torn up at encounter end unless transcribed):

| Name | Type | Req | F | D | Text |
|---|---|---|---|---|---|
| Fire Elemental | creature | 1F | 4 | 2 | — |
| Water Elemental | creature | 1F | 2 | 4 | — |
| Fireball | action | 2I | — | — | Deal 2 damage to each opposing creature here. |
| Blizzard | action | 2I | — | — | Deal 2 damage to each opposing front-row creature everywhere. |

### Rules notes

- **Token copies go to the discard pile** — always (Historian, Archive, Notebook, Spellbook, Keepers). The user's first draft had Notebook/Spellbook/Keepers shuffling into the deck; the consistency rule moved them to discard.
- **Torn up** = exiled. Tome Golem counts action tokens torn up for any reason: resolving, double mark, etc.
- **Stifle** is continuous: it sits face-up until end of turn; removed early, the held actions flip at the next opportunity. "Everywhere" with no side word = all locations, both sides — including your own actions (and Stifle's own location's slot is occupied all turn).
- **Archive** can hit your own face-down actions on purpose. Works with your own play without Stifle: with the right Tempo / location order, Archive flips while your other action is still face-down. Stifle pattern: Stifle, Archive, and an action; when Stifle expires, with the right Tempo order Archive copies your still-face-down action and then the original resolves. Works without Stifle too; Stifle removes the timing complications (especially for copying opposing actions). Archive reads the Future chip array — one of the face-down-targeting exceptions.
- **Recall** picks at flip, among Past actions whose requirements you meet at that location then (weighted by entries, never Recall, whole-run Past). Its text becomes that action's until Recall leaves play. The Past records the action it became; Recall never appears in the Past. Recall never makes a token, so it never feeds Tome Golem or Academy.
- **Historian** copies any card type from either side — the route for Blue to transcribe non-actions. Its flip is generally once per encounter, which keeps it far more limited than the action-copy effects.
- **Scholar** grants Insight when actions flip, but requirements are checked at commit — so Insight from a main-phase Study pays for an Ice Bolt committed in combat or cleanup; Study in upkeep also raises that turn's draw.
- **Iron Golem** is intended to reward drawing during combat (Study cast in combat).
- **Mana Rock** is Inert: no stats printed, can't gain stats, can't be equipped.
- **Keepers** (redesigned 2026-11-21 from a deathwish version): play them in back with the front slot in their column empty. If the slot in front is occupied (a face-down card occupies it too) or doesn't exist (single-row location), **only the summon fizzles** — the spell token is still added. The elemental gets a Future chip and flips later in the same flip queue, so a main-phase Keeper's elemental fights that turn. Blue's Force comes from the elementals.
- **Books grant 1 Insight** to the wielder — the deck's second Insight source besides Scholar / Mana Rock. Equipment commits in main to a face-up host, so books come online from turn 2. Inert hosts (Mana Rock) can't hold them. Books on 1-Durability hosts land in the junkyard often — Archeologist's payoff.
- **Academy** is the first supply-line / control card. Connection never breaks, but you can build at a location that isn't on the path you end up traveling — building is a bet on where you'll move. Multiple Academies stack; transcribing destroys the token immediately, so they never double up.

### The transcription play pattern

Make a token copy of something strong, then play the rest of the encounter around *not* casting it while clearing every other token out of your deck (Tome Golem rewards the clearing; Notebook/Spellbook work against it). In a hard fight the choice is: cast the strong token now as a one-shot, or hold it — and maybe lose the run — for the shot at a real copy.

### Retired Blue concepts

Superseded by the cards above (don't port): Magus Apprentice (→ Scholar), Keeper of the Flame / Font as flip-up golem spawners (→ Flame / Font Keeper), Fire / Water Golem and Pyroblast tokens (→ Elementals, Fireball), Magus of Echoes (→ Historian), old Tome Golem "leftmost action to top of deck" (→ Librarian), old Mana Rock 2D same-row, old Spellbook (3 pages, copy opposing actions), Forbidden Library, Archeological Expedition, old Archive (discard → graveyard), Adept / Sage / Archmage vanilla bodies.

Parked (possible reward tier, not decided): Counterspell, action-disperse, Suppress / peek on the Future bar, reward Spark (2 damage), Heralding Spark, Mirror Image, Intellect keyword, golem-as-vehicle.

---
## White starter pool — patience, marks, and self-sacrifice

**Per-color flavor effect:** healing / restoration with positional targeting *and* the **mark** mechanic (Wayshrine bestows divine attention on a chosen creature).

**Story:** *the line endures, and is mended.* White builds a defensive front, marks the chosen creature with divine attention (Wayshrine's flip-up grants healing-per-turn), and sacrifices the front-line position itself when the situation calls (Get Down swaps a tank into harm's way after the Force-printer has swung). Patience compounds across turns; the line outlasts whatever the enemy can throw.

The trio:
- **Defender** soaks. Free, 0 Force, 3 Durability — a body that doesn't fight but takes hits.
- **Wayshrine** marks. ≥1F structure; on flip-up, designates a friendly creature here as **marked**. The mark grants regeneration each upkeep.
- **Get Down** swaps. An action that swaps the highest-Durability friendly here with a friendly directly in front. The play pattern: front-row Force-printer swings in combat; after combat, swap a tank into the front so the Force-printer is safe.

Each card by itself is weak. Together they describe a way of playing: *commit early, mark a chosen creature, position your line so the right body absorbs the next hit.* White's strategic shape is **patient asymmetric defense** — never the fastest path to a kill, but very hard to run out of bodies against.

**Tribal vocabulary:** **Initiate / Mender / Steward** for clergy-flavored creatures. **Defender** is off-pattern (civilian, not clergy — high Durability with no fighting role). Get Down and Wayshrine don't take a tribe (action and structure).

**System variety:** 4 creatures + 1 structure + 1 action.

| # | Name | Type | Cost | F | T | D | Effect | Status |
|---|---|---|---|---|---|---|---|---|
| W1 | Cleric Initiate | creature | 0 | 1 | 0 | 2 | — | proposed |
| W2 | Defender | creature | 0 | 0 | 0 | 3 | — | proposed |
| W3 | Cleric Mender | creature | 0 | 0 | 0 | 2 | "On flip-up: a creature on your side in front (here) regenerates 1 Durability." | proposed |
| W4 | Wayshrine | structure | ≥1F | 0 | 0 | — | "On flip-up: mark a creature on your side here. The marked creature regenerates 1 Durability at the start of each upkeep. The mark is removed if the creature leaves play." | proposed |
| W5 | Cleric Steward | creature | ≥2F | 2 | 0 | 3 | — | proposed |
| W6 | Get Down | action | ≥1F | — | — | — | "The highest-Durability creature on your side here swaps with a creature on your side in front." | proposed |

### Card-by-card rationale

**W1 Cleric Initiate** — free Force-printing recruit, the universal opener. 1 Force, 2 Durability. Bootstraps the location's economy.

**W2 Defender** — *off-pattern card*. No tribe; civilian, not clergy. 0 Force, 3 Durability. The body that wants to be the *post-swap front line* — high Durability so it can absorb hits when Get Down moves it forward, no Force so its combat contribution is purely defensive.

**W3 Cleric Mender** — burst-heal niche. Free, 0 Force, 2 Durability. Flip-up heals the creature directly in front. *One-shot* heal that fires the moment Mender flips up. Distinct from Wayshrine's recurring mark — Mender saves a creature *this turn*; Wayshrine sustains a creature *over many turns*. Burst vs. sustain split.

**W4 Wayshrine** — **the central White starter card**. ≥1F structure, 0/0/— stats. On flip-up: marks one friendly creature at this location with **divine attention**. The marked creature regenerates 1 Durability at the start of each upkeep for as long as it stays in play. If the marked creature leaves play, the mark is lost (no migration to another creature, no second chance — divine choice was specific). If Wayshrine itself is destroyed, the *already-bestowed* mark persists — the structure was the consecrating act, not the ongoing source.

**Why mark-on-flip-up rather than action-driven mark:** an action that bestows a mark would cycle through the discard pile — within a few turns the player marks every creature on their side, making the line effectively unkillable. Tying the mark to a structure flip-up *bounds* it: 1 structure slot per location, 1 flip-up per encounter (rewards may add stealth/re-flip combos that retrigger, but that's reward-tier scaling). Mark-via-structure is balanced for starter scale.

**Flavor:** *divine inspiration / the chosen one / blessed protector.* The Wayshrine is a holy site; standing within its consecration grants the chosen creature ongoing protection. The choice is *where you build the shrine*, and *which creature is in its presence at the moment of consecration* (flip-up).

**W5 Cleric Steward** — second ramp. ≥2F gate, 2 Force, 3 Durability. White's big body for late-encounter pressure.

**W6 Get Down** — **the swap action**. ≥1F gate. Swaps the highest-Durability friendly creature here with a friendly creature in the slot directly in front of it. Per Pillar 10, the swap auto-resolves on the highest-Durability creature (random pick if tied); the *front* creature is positionally determined.

**Resolution timing:** committed in main, **resolves at end of combat phase**. The play pattern is: front-row Force-printer swings in combat (their high Tempo or Force gets value from the swing), then Get Down resolves *after* combat damage and swaps the now-vulnerable Force-printer to the back, replacing them with a high-Durability tank.

**Flavor:** *get down, Mr. President.* A guard takes a bullet for someone vulnerable. A cleric throws themselves between an attacker and the priest. White as the color of *self-sacrifice for the chosen* — but mechanically expressed via *position*, not Durability transfer. The tank doesn't take damage *for* the Force-printer; the tank takes the *next* turn's damage *instead of* the Force-printer who has already done their work.

### Want web (White)

- Cleric Initiate → universal opener; Force-printer for ≥1F gates.
- Defender → wants Get Down to put them in front, wants Wayshrine's mark.
- Cleric Mender → wants a creature in front to heal; burst-heal niche.
- Wayshrine → wants a creature here when it flips; chooses the mark target.
- Cleric Steward → late-game body; wants 2+ Force on board.
- Get Down → wants a high-Durability creature in back *and* a Force-printer in front; swaps them.

The trio is **Defender + Wayshrine + Get Down**. Without Defender, Get Down's swap brings nothing useful forward. Without Wayshrine's mark, Defender slowly dies under combat damage. Without Get Down, the front line dies before Defender can reach the front. Each card individually weak; together they describe White's whole strategic shape.

### Open questions on White

- **Pillar 10 tie-handling for Get Down's "highest-Durability" target.** If two friendlies tie for highest current Durability (after damage), the auto-resolve picks randomly per Pillar 10. The player's setup is the column they want the swap to fire on — they control by *not letting two creatures tie at high Durability simultaneously*. This is genuine strategic engagement (ensure your tank is uniquely highest before casting Get Down).
- **What if no friendly creature is "in front of" the highest-Durability creature?** The action fizzles per the standard fizzle rule. Setup matters — the player must *position the column* before casting. This is intended; it's the Pillar 10 pattern.
- **Does "highest-Durability" mean printed or current?** Probably *current* (after damage applied). A 3-Durability creature that's taken 1 damage is at 2 current; a 2-Durability creature at full is at 2 current — they tie. Subtle but impacts strategy. Pass 2 detail.
- **Engine implication:** Get Down adds **column-relationship checking** + **two-creature swap** as new operations. Wayshrine's mark adds a **per-creature persistent state** (`marked: bool`, `markSource: structureId`).
- **Is mark-on-flip-up too rare?** Wayshrine fires *once* per encounter at flip-up. After that, the mark exists but no new marks can be placed unless rewards introduce re-flip mechanics. Working assumption: this is the right scaling — starter Wayshrine is a one-shot bestowal; reward Wayshrine variants (or Green stealth combos) extend it.

---

## Black starter pool — lean deckbuilder, debuffs enable the swap

**Per-color flavor effect:** the **debuff lattice** (-1 Force at multiple trigger timings) + **Nightmare** (one-shot self-imposed threat that converts a small enemy creature into your piles forever).

**Story:** *summon a horror, give it to the other side, and steal a soul on the way out.* Black is the **lean deckbuilder color**. The starter runs thin and gets thinner — Nightmare *removes itself from your deck forever* when played, in exchange for adding a small creature from the other side to your piles. The rest of the encounter is spent debuffing the Nightmare you just gave the other side and surviving until your new acquisition can pull its weight.

**The synergy that ties Black together:** Nightmare's swap is gated by a Force cap (only swaps with creatures of current Force ≤1). Black's debuff lattice (-1 Force from Hexer, Martyr, Cairn, Cursed Blade) **drops higher-Force creatures into Nightmare's swap range**. Hex a 2-Force creature this turn → its current Force is 1 → Nightmare can take it.

**The debuff lattice and the conversion verb interlock.** Without debuffs, Nightmare can only steal naturally-small creatures (recruits, utility bodies). With debuffs, Nightmare reaches into bigger ramps. **The win condition:** debuff a key opposing creature, swap it with Nightmare, take it permanently into your piles.

The trio:
- **Witch Hexer** — flip-up debuff (-1 Force *now*). Fragile (1D). Drops a 2-Force creature into Nightmare's range *this turn*.
- **Nightmare** — the conversion verb. ≥1F cost; on flip-up, swap sides with a creature on the other side here whose current Force is ≤1. The taken creature joins your piles forever; Nightmare leaves your deck forever.
- **Bone Cairn** — recurring debuff (-1 Force every cleanup). Maintains Force pressure across multiple turns, opening future Nightmare swaps.

**Cultist Martyr** (deathwish debuff) and **Cursed Blade** (reactive on-melee debuff) are the supporting debuff sources at additional trigger timings. Together: four trigger windows for -1 Force (flip-up / death / cleanup / on-melee-strike).

**Black runs lean.** Six cards in the starter, dropping to five effective after one Nightmare cast. Black wins by *cycling fast through high-leverage tools* (debuff + convert), not by stacking bodies. This is the seed of Black's reward-tier identity: graveyard recursion, deathwish payoffs, deck-thinning as a strategy.

Tribal vocabulary: **Witch / Cultist** for dark-magic tribes. Off-pattern: **Mourner** (civilian victim, not practitioner). Cursed Blade and Bone Cairn don't take a tribe. **Nightmare** is its own off-pattern flavor — not a person, a *conjured horror*.

**System variety:** 4 creatures + 1 equipment + 1 structure.

| # | Name | Type | Cost | F | T | D | Effect | Status |
|---|---|---|---|---|---|---|---|---|
| K1 | Mourner | creature | 0 | 1 | 0 | 2 | — | proposed |
| K2 | Witch Hexer | creature | 0 | 1 | 0 | 1 | "On flip-up: a creature on the other side in front (here) loses 1 Force." | proposed |
| K3 | Cultist Martyr | creature | 0 | 1 | 0 | 1 | "Deathwish: a creature on the other side in front (here) loses 1 Force." | proposed |
| K4 | Cultist Stigmatic | creature | 0 | 0 | 0 | 1 | "On flip-up: this damages you for 1 and grants +1 Spite here." | proposed |
| K5 | Nightmare | creature | ≥1F | 3 | 0 | 2 | "On flip-up: this moves to the other side here. A creature there moves to your side." | proposed |
| K6 | Bone Cairn | structure | ≥1F | 0 | 0 | — | "At end of cleanup: a creature on the other side in front (here) loses 1 Force." | proposed |

### Card-by-card rationale

**K1 Mourner** — *off-pattern card*. No tribe (civilian victim, caught in the curse). Free, 1 Force, 2 Durability. Universal opener; pays ≥1F gates.

**K2 Witch Hexer** — flip-up debuff. Free, 1 Force, 1 Durability. Glass cannon. The flip-up debuff fires *before* combat. **Combos with Nightmare:** Hexer's debuff drops a 2-Force enemy to 1, opening Nightmare's swap window the same turn.

**K3 Cultist Martyr** — deathwish debuff. Free, 1 Force, 1 Durability. The dying-as-trigger card. Send Martyr into combat to die against a 2-Force creature; on death, the debuff lands permanently. The Cult cheers when Martyr dies because the conversion path opens (and the debuff persists, stacking with future debuffs on the same target).

**K4 Cultist Stigmatic** — *self-injury Spite-granter*. Free, 0/0/1. On flip-up: damages you (the player/summoner) for 1 *and grants +1 Spite to this location*. The +1 Spite goes to **the location**, not to the creature itself — terrain-style. The Stigmatic is a *delivery vehicle* for location-Spite, dying almost immediately to anything but leaving the +1 location-Spite behind.

**Why this card is interesting:** Spite at a location normally requires a Spite-printing creature in the front row to *survive* combat. That's hard — Spite-printing creatures need to be both Spite-printers *and* combat-durable, which rarely overlap at starter scale. Stigmatic *bypasses the survival gate* by self-inflicting the cost (1 damage to you) and granting the Spite *to the location, not the creature*. The creature dies, the +1 location-Spite persists.

**The teach:** the player learns (a) Spite exists as a stat, (b) Spite at a location grants summoner-thorns when attackers break through, (c) Black's flavor is *suffering as power* — you take damage to give yourself a deterrent. Spite is the only themed stat that appears in any starter pool, and it appears here because Spite is encounter-local (doesn't compound across the run the way Insight/Resolve do for global hand/draw).

**Cursed Blade dropped from this pool.** The Spite-source teach replaces the reactive-equipment teach. Equipment as a card type is taught elsewhere (Crude Axe in Red); reactive triggers can come reward-tier.

**K5 Nightmare** — *the central conversion card*. ≥1F cost, **3 Force, 0 Tempo, 2 Durability**.

Card text: *"On flip-up: this moves to the other side here. A creature there moves to your side."*

The conversion-verb nature is implicit in the mechanic — the creature taken joins your piles forever (per the conversion-verb rules), and Nightmare leaves your deck forever (it moved to the other side; it's no longer in your piles). Card text doesn't print these consequences explicitly; they emerge from the system rules around side-changes and conversion verbs.

**Behavior:**
- Nightmare *always* moves to the other side. Unconditional — Nightmare is now a 3F/2D body on the other side, threatening you.
- If a creature was on the other side here, it moves to your side and joins your piles. Forever.
- If no creature was there to displace, Nightmare still moves; you get nothing in return. **The fizzle is punishing**: you handed the other side a 3F threat and got nothing.

**The flavor:** Nightmare is a horror you summoned to scare a victim into joining you. The horror takes a place on the other side; if a victim was there, they flee to your side traumatized. If no one was there, the horror still appears — it's now their problem and you got nothing.

**Why no Force cap:** the threat-creation always happens, so the *cost* is always paid. The acquisition is *the conditional payoff*. Power scales naturally with what's on the board — small fish early, bigger fish late. Card rarity (deployment-decided per the rarity-as-deployment decision) governs how often the player ever sees more than the one starter Nightmare per run.

**Card rarity governs late-game power.** Nightmare appears in the **Black starter pool**, where every Black starter gets exactly one cast per run. Reward acquisition outside the starter is rare by deployment — Nightmare may or may not appear in late-game Black-themed boss decks and biome-natives.

**K6 Bone Cairn** — structure, recurring **permanent** debuff. ≥1F gate, **0/0/—** stats. At end of cleanup, debuffs an opposing front creature for **the lifetime of that creature** (per the *buffs are permanent by default* rule).

**Much more powerful than it looks.** Each cleanup, Bone Cairn fires; the targeted creature loses 1 Force *forever* (until it leaves play). A creature in front of Bone Cairn for 3 turns has -3 Force permanently. Combined with Hexer's flip-up debuff and Martyr's deathwish, the same target can be hit by several permanent debuffs across an encounter — a 3-Force enemy can be reduced to 0 within 3 turns of focused debuffs. **Bone Cairn is a Force-erosion engine; long encounters favor Black.**

**Synergy with Nightmare:** when a creature is Nightmared into your piles, its debuffs ride through pile cycling. Permanent buffs/debuffs are part of the card instance. So Black-corrupted creatures come into your deck *worse than originally*. Black's flavor: corruption persists.

### Want web (Black)

- Mourner → universal opener; pays ≥1F gates.
- Witch Hexer → fragile flip-up debuff *now*; combos with Nightmare same-turn.
- Cultist Martyr → fragile deathwish debuff *on dying*; combos with Nightmare next-turn.
- Cursed Blade → wants Mourner or another sturdy body to host; defensive disruption.
- Nightmare → wants a 1-Force creature on the other side, OR a 2+-Force creature that's been debuffed. Wants ≥1F on your side to cast.
- Bone Cairn → wants ≥1F to commit; provides ongoing debuff coverage that opens future Nightmare swaps.

The trio is **Hexer + Nightmare + Bone Cairn**. Hexer is the burst debuff that opens an immediate Nightmare swap. Bone Cairn is the sustain debuff that opens swaps over many turns. Nightmare is the conversion payoff. Together, the lattice + the conversion verb is *the entire deck strategy*.

### Open questions on Black

- **No Force cap on Nightmare's swap.** The cap was overengineering. The fizzle case (no targets to displace) is the natural cost-balance — you've given the other side a 3F body for nothing in return. Power scales with what's on the board: small fish early, bigger fish late. Card rarity (deployment-decided) governs late-game frequency.
- **Nightmare always leaves your deck.** Whether the acquisition fired or fizzled, Nightmare is now on the other side and gone from your deck. This makes the cast a *committed gamble*.
- **Nightmare on the other side: 3F/2D.** A real threat. 3 Force takes 1 turn to swing for 3 damage. 2 Durability means most creatures (1-2 Force) can kill it in 1-2 combats. Black's debuffs further shave Force off it.
- **Nightmare can swap with neutrals.** Neutrals are biome-native cards that contribute stats to whichever side they're on (typically the other side at encounter start). They're legal Nightmare targets. **This is the third pathway for cards into your deck** — alongside enemy decks and starter pools, neutral biome-natives are accessible via Nightmare.
- **Cultist Reaver removed from the pool.** Reaver was a generic 3F ramp with no story role. Replaced by Nightmare at the same ≥cost slot. Black no longer has a ≥2F ramp; this is on-flavor for the lean-deckbuilder identity.
- **Engine implications:** **Side-swap mechanic** (`creature.side` mutability + persistent state riding the swap). **Adding a card to the player's piles mid-encounter** (new state transition: this creature is now in your hand / deck / discard mid-encounter). **Deathwish trigger** at end of combat resolution. **Junkyard zone** for equipment and structures, separate from graveyard. All new compared to v3 prototype.
- **Marks die on swap.** A marked creature swapped to the other side loses its mark (per Wayshrine's "leaves play" rule).
- **Card rarity is deployment-decided.** Nightmare appears in the Black starter pool. Whether it appears in enemy decks or as biome-natives is a separate design decision per-deck, per-biome. The starter player gets *one* Nightmare per run unless they encounter and acquire more via conversion verbs from other sources.

---

## Slice enemy decks (Red-only)

The slice draws all enemy decks from Red's 12 cards (R1-R6 starter + RR1-RR6 reward), plus a single boss-signature card. Player and AI both play strictly Red.

**Recruit is creature-only.** Equipment and actions in enemy decks are *decorative* (AI uses them; player can't acquire). Slice deckbuilding loop is creature-focused. Equipment/action conversion verbs are post-slice.

### Tier 1 — Goblin Skirmishers

Early-encounter deck. Foundation: small goblin band, fragile and numerous.

| Card | Count | Recruitable? |
|---|---|---|
| Goblin Brawler | 4 | ✓ |
| Orc Bruiser | 2 | ✓ |
| Goblin Bully | 1 | ✓ (push demonstration) |
| Goblin Recruiter | 1 | ✓ (alone-only Recruit demonstration) |

**Total: 8 cards.** All creatures. The first conversion-verb experience: encounter Bully, use the player's starter Recruit to take it.

### Tier 2 — Pit Cult

Mid-encounter deck. More dangerous warband with a champion and damage tools.

| Card | Count | Recruitable? |
|---|---|---|
| Goblin Brawler | 3 | ✓ |
| Orc Bruiser | 2 | ✓ |
| Goblin Berserker | 1 | ✓ (Enraged target) |
| Pit-Goblin Challenger | 1 | ✓ (Provocation target) |
| Ogre Pit-Fighter | 1 | ✓ (champion target) |
| Battle Driver | 1 | decorative (action — AI uses it on its own creatures) |

**Total: 9 cards.** Player can Recruit 3 distinct reward cards from this deck depending on board state. The AI uses Battle Driver to buff its own goblins, demonstrating the action without making it acquirable.

### Boss — to design

The boss encounter is **deferred** — boss design isn't a "denser enemy deck" question; it's a real design decision that needs collaboration. Open questions:

- **What does a boss mean in this game?** The summoner-with-Durability framing is the rules answer. The *experience* answer (signature mechanics, what makes the boss feel like a boss) is unwritten.
- **Should the boss-signature card be a brand-new mechanic, or a power-tier expression of an existing one?**
- **Is the boss encounter single-location or multi-location?**
- **Does the boss have a tribal or thematic identity beyond "Red leader"?** (Pit Lord, Champion, Warlord — flavor exists; mechanics don't.)
- **Does the player permanently acquire any boss content, or is the boss the run's terminus and acquisition stops there?**

Boss design is the next collaborative work item. Tier 1 and Tier 2 enemy decks above are sketched from agreed Red cards and can be locked. **Boss is held until we discuss.**

## Slice map sketch — partial

The map's *non-boss* portion is sketchable from agreed pieces. The boss node is held until boss design is settled.

Working shape: linear path, 4 non-boss encounter nodes + start + boss.

```
[Start]
   ↓
  [E1: Tier 1]
   ↓
  [E2: Tier 1, different composition]
   ↓
  [N1: Forge]   (neutral biome encounter — already in prototype)
   ↓
  [E3: Tier 2]
   ↓
  [Boss]        (held — design TBD)
```

**Encounter flow (non-boss):**
1. **E1 (tier 1):** player wins with starter cards. Probably Recruits 1 card.
2. **E2 (tier 1):** another tier-1 fight, different composition (e.g., one swaps a Bully for a Recruiter, or adds a second Bully). Player's deck starts growing.
3. **N1 (Forge):** player optionally engages Forge for a Force buff. Already in prototype.
4. **E3 (tier 2):** harder fight. Player has 1-3 Recruited cards by now.

**Tutorial scripting open:** whether E1 should be scripted (predetermined AI commits on turn 1) is a separate decision. The slice could ship with or without scripting. Worth a quick call when we get to engine work.

- **Death-feed creature** *(probably Black, post-slice)*: 1F/1T/2D — *"When a friendly creature dies here, gain +1 Force this turn."* High Tempo creates a strategic puzzle (you'd want it to swing late to collect triggers, but high Tempo says swing early — a real positioning decision). Not Red flavor; vengeful-figure-grows-from-allies'-deaths reads Black or Green. Captured during R1/R3 brain-tangent on tempo-as-strategic-axis.
- **Equipment that lowers Tempo** *(reward-tier, post-slice)*: *"Equip. The wielder has Tempo 0."* Drops a fast creature to attack last so collect-late triggers stack maximally. Pairs with Berserker (Enraged), death-feed creatures, and any "watch board events first, then swing" pattern.
- **"Buried Alive"-class keyword** *(reward-tier Black)*: *"This goes to the graveyard without dying."* Bypasses death-triggers when the source goes to graveyard. Useful for Black graveyard-recursion setups that don't want to pay the death-trigger cost. Captured under death-event rule.

---

## Story-coherence as a starter-design principle

The story-pass surfaced a principle that should be captured for future card-design sessions:

**Narrow cards force combinations. Combinations are where the engagement lives.**

A card that does two things is *two cards' worth of resilience* — destroying it wipes out two effects at once. Splitting those two effects across two cards means either card alone is weaker, but the *pairing* tells a richer story and creates fragile board states the player must defend.

The lower power level of starter cards is *load-bearing*: it lets us print weak narrow cards that *only matter together*, where the strategic engagement is *assembling the right combination* rather than playing strong cards in isolation.

This is Pillar 10 (no on-resolve targeting; setup is the strategic skill) at the starter scale. Setup includes assembling the right narrow cards into the right board state.

**Rules of thumb:**
- A card that does 2+ things is a candidate for splitting.
- Narrow cards in service of a deck's strategic story > generic stat-printers without role.
- Story-coherence: each pool should have 2-3 *story-driving* cards that depend on each other, plus 3-4 *supporting* cards (Force/Tempo printers) that protect and enable the story-drivers.
- Off-pattern cards (those that don't fit the dominant tribe) deliberately mark themselves as conceptually distinct — they're seeds for future tribal expansion.

## Status summary

### Card pools

| Color | Starter | Reward | Status |
|---|---|---|---|
| Red | 14 singleton starter (2026-11-21 rewrite; 2 goblins TBD, Rally redesign) | — | agreed |
| Green | 14 singleton starter (2026-11-26 rewrite) | — | agreed |
| Blue | pool of 17 + 4 tokens (2026-11-21 rewrite) | — | agreed; starter cut (12–16) not yet chosen |
| White | 6 (W1-W6) | — | proposed; held for post-slice |
| Black | 6 (K1-K6) | — | proposed; held for post-slice |

**Slice scope:** Red only. Other 4 colors held until slice ships.

### Vertical slice plan

**Phase A — Card design for slice:**
- ✓ Red starter pool (6 cards).
- ◐ Red reward pool (5 of 6-8 cards proposed). Need: maybe a vehicle, a token-spawner, a multi-target Tactic.
- TODO: Two enemy deck tiers (~15 cards each, drawing from Red starter + reward + a small generic pool).
- TODO: One boss deck (~10-15 cards including 1-2 boss-signature cards).
- TODO: Map authoring — 6-8 nodes, fixed AI placement, 3-4 neutral encounter cards.
- TODO: Tutorial-scripted first encounter.

**Phase B — Engine work for slice:**
- TODO: Recruit conversion mechanic (creature swap + add-to-piles).
- TODO: Push mechanic (front-to-back same-side displacement).
- TODO: Pierce X attack pattern.
- TODO: Enraged keyword (per-creature damage counter + per-turn Force stacking).
- TODO: Across positional relator (vocabulary support in card text and effects).
- TODO: Self-side damage (Battle Driver pattern).
- TODO: Buff/debuff duration model (default-while-source-in-play / scoped / permanent).
- TODO: Front-row Force rule.
- TODO: Post-encounter card-acquisition flow (Recruited cards persist into next encounter's deck).

**Phase C — Playtest the slice end-to-end. Iterate.**

**Phase D — Expansion (post-slice, only if Phase C succeeds).** Second color (Green), biome system, AI overworld spread, etc.

### Held for post-slice (not gating v1)

- Green / Blue / White / Black starter pools (designed in this doc but not implemented).
- Other 4 conversion verbs (Nightmare, Reroute, Research, Convert).
- Multi-color biome system (captured idea, not designed).
- Junkyard zone + Salvage / Magnetic mechanics.
- Side-swap mechanics (Nightmare requires).
- Escalating cost (Forage requires).
- Tempo-on-actions rule (Blue requires).
- Spite-as-thorns (Cultist Stigmatic / location Spite requires).
- Vehicle + driver mechanics.
- Stealth re-flip combos.
- Multi-slot creatures.

This is the *full design* — the doc captures it and the design is coherent — but none of these gate the slice.

### Outstanding decisions on existing cards

- Apprentice's Durability (1 vs. 2) — lean 1 for fragility-as-feature.
- Vigil renamed to Wayshrine's mark — confirmed in revision.
- Cultist Wretch → Cultist Martyr (deathwish replaces generic ramp) — confirmed.
- Bone Cairn narrowed (no Force) — confirmed.
- Get Down resolution timing (end of combat phase) — confirmed.
- Cursed Blade → replaced by Cultist Stigmatic — confirmed.

---

## Mechanics reference (quick lookup for design)

**Attack patterns** (printed on creatures or granted by equipment):
- *(default — not printed)* Melee. Hits the slot across (the slot directly opposite this slot on the other side).
- **Cleave** — melee, also hits adjacent same-side slots (friendly fire).
- **Pierce X** — melee. The wielder's normal melee target takes full Force damage; the creature in the back-row slot behind that target takes X damage (the printed pierce value, capped — not Force-scaled). If no back-row creature exists, pierce damage falls through to the summoner. Pierce is a *capped trample*.
- **Ranged** — fires in combat from anywhere (typically back row). Consumes 1 ammo per shot from the location's stockpile. Bypasses thorns / melee-retaliation.
- **Snipe** *(reward-tier)* — ranged with inverted targeting (back row first, then front).

**Combat targeting and back-row blocking:**
- A front-row creature attacks the slot **across** from it on the other side.
- If that slot's front-row is empty (no creature there), the attack hits the **back-row creature in the same column** on the other side.
- If the back-row is also empty, damage falls through to the opposing summoner.
- **Back row creatures don't attack** (unless they have a printed ranged pattern). They *do* block for the summoner and take damage when they're the target.

**Ammo** — location-level stockpile. Generated by `Ammo N` keyword (on flip-up: add N to stockpile) and by ammo-printing actions (Forage). Consumed 1 per ranged shot. Out of ammo = no ranged attack that turn.

**Push** (Bully's flip-up): force-move a specific creature from the front row to the back row on its own side. The creature stays in play and on its side — only its row position changes. Pushed creatures lose Force projection (front-row Force rule), can no longer attack from front, but still block for the summoner and take damage. Push fizzles if no empty back-row slot exists for the pushed creature. **Push is the targeting mechanism for Recruit and other isolation effects** — manipulate the front row to make exactly one target legal.

**Sacrifice** (Bombardment's keyword): send a creature on your side directly to the graveyard. Per Pillar 10, the sacrificed creature is picked at random from legal candidates (the player's setup is *which creatures are legal*, not which one gets picked). Sacrifice is a death event — deathwish and other death-triggers fire normally. Sacrifice happens *before* the rest of the action's effect resolves (cost-paid-then-effect model), so the sacrificed creature's stats don't contribute to any subsequent calculation in the same action.

**Tribal-as-resource costs.** A new category of cost shape: an action requires a creature of a specific tribe to be present and (often) sacrificeable. Different from stat-presence costs — it's *board-state-tribal*, gated on having committed deck-building space to the right creature type. Bombardment is the first instance (requires a goblin); each color has natural tribal-as-resource design space (Black sacrifices a cultist for stronger debuffs; Green sacrifices a rebel for ammo conversion; etc.).

**Enraged** (Berserker's keyword): each time the creature takes damage this turn, it gains +1 Force this turn. Stacks per damage instance. Buff lifts at end of turn; counter resets at end of turn. Combat damage triggers it naturally; Battle Driver triggers it explicitly.

**Tempo as a strategic axis (not strictly "fast = good").** Higher Tempo means *attacking earlier in the combat phase*. But triggers that fire from board events (deaths, damage taken, debuffs landing) accumulate *more triggers* if the creature attacks *later*. So:

- A creature with **damage-takes triggers** (Enraged) wants to attack last — let other creatures hit it first, stack the buffs, then swing.
- A creature with **death-feeds triggers** (e.g., "when a friendly dies, gain +1 Force") wants to attack last — let friendlies die first, accumulate buff, then swing.
- A creature with **first-strike triggers** (e.g., "when this attacks, deal +1 damage") wants to attack first — high Tempo aligns.

**Equipment that lowers Tempo** is therefore valuable for creatures with collect-late triggers. *Reward-tier:* equipment like *"The wielder has Tempo 0."* — drops a fast creature to act last so its triggers fire after maximum board events.

**Black naturally likes being slow.** Black's identity is reaction and attrition; Black wants the other side to act first so Black can react. Slow Tempo = attack last = collect maximum debuff/death triggers before swinging. Black starter creatures all print 0 Tempo — *deliberately slow*, not just absent of Tempo.

**Red's "fast in flavor, slow in math" tension.** Red is the *now*-color in flavor (fury, impulse, intensity) but Red creatures mostly print 0 Tempo across the starter pool. Red attacks late because chaos doesn't organize quickly — flavor and mechanics align in the friction.

**Parking lot — high-Tempo collect-late card sketch:** *"1F/1T/2D — when a friendly creature dies here, gain +1 Force this turn."* Not Red (death-feeds is more Black/Green flavor). Probably Black: a vengeful figure who grows stronger from teammates' deaths. Captured here because it surfaces the tempo-as-strategic-axis design space.

**Equipment** — slotless modifier card type. Attaches to a host (creature by default; cross-side equipment prints explicitly). Modifies the host's stats / attack pattern / triggers.

**Equipment piles destination (host-side rule):** equipment goes to the **junkyard** of whichever side the host was on at the moment the equipment leaves play. Cross-side equipment lost to the other side's junkyard unless **Magnetic** (which always returns equipment to your junkyard).

**Triggers seen in starter / reward pool:**
- *On flip-up* — fires when a card transitions face-down → face-up.
- *Deathwish* — fires when this creature dies (end of combat resolution). Effects need explicit durations because the source is gone; print `until end of turn` or `permanently` explicitly.
- *At start of upkeep* — recurring at the top of every turn.
- *At end of cleanup* — recurring at the bottom of every turn.
- *When the wielder is attacked in melee* — reactive, fires on incoming melee damage.
- *Each time this takes damage* — per-damage-instance trigger (Enraged uses this).

**Movement** (Pathfinder's keyword): "May move to an adjacent slot in this location at start of main." Adjacent in a 2x2 grid: front-row slots are adjacent to each other and to the back-row slot directly behind; same for back-row.

**Positional vocabulary:**
- `in front` / `in back` — same-side row position.
- `the creature in front of this` — directly forward in same column, same side.
- `across` — directly opposite this slot, on the other side. **The natural target slot of melee combat.**
- `here` — at this location.

**Escalating cost** (Forage's mechanic class — new design space): a card prints `0 (escalating)` as its cost, with text specifying how the cost grows per cast. Forage's text: *"requires +1 Tempo here for each previous cast of this card this encounter."*

Properties of escalating cost:
- **Per-card-instance, not per-card-name.** Two Forage cards in a deck track separately.
- **Encounter-scoped.** The counter resets at encounter end.
- **Persists through discard cycle within encounter.** A Forage that's been cast twice and reshuffled into the deck retains its 2-cast counter when redrawn.
- **Self-balancing against infinite loops.** As the counter climbs, the cost eventually exceeds available stat presence, naturally capping per-encounter usage.
- **Generalizes beyond Forage.** Any card can print escalating cost. Future design space: Black "growing curse" (each upkeep, debuff +1), Red "berserker rage," Blue "spiral of insight," etc.

Engine implication: `castsThisEncounter` is a new per-card-instance state field that resets at encounter end.
