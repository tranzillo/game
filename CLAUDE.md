# Claude orientation — read this first

This is a long-running hobby project: the design and prototype of a single-player, browser-based, asymmetric, turn-based, roguelike deckbuilder card game played against an AI opponent. The user collaborates on this in short sessions across many days/weeks.

**The rules reference in this file is the working summary of the game. Use it before saying anything about how the game works.** If a rule isn't covered here, grep `REBUILD_PLAN.md` and `DECISIONS.md` and check the code before stating it. Never infer a rule, and never invent vocabulary. The docs total about 960 KB and cannot be read in one session, so don't plan on it.

## The main way Claude breaks this game

The user's words (2026-11-29, spelling corrected):

> "card games generally work with costs that you pay, like mana from lands in mtg. I consistently see my ideas shifted into more traditional card game mechanics through your interpretations."

> "you consistently break my ideas by mistakenly mixing and pushing them to be more similar to mtg. it keeps happening"

Claude's note: this game is its own design. When something the user says resembles a familiar card-game mechanic, do not fill in the rest from that mechanic. Before stating a rule or writing card text, ask "is this how MTG or another card game would do it?" If yes, treat it as probably wrong and check it against the user's words.

Cases from the 2026-11 sessions. The left column is Claude's own reading of what it reached for. The right column is the user's correction, quoted.

| What Claude wrote | What the user said |
|---|---|
| Cards have "costs" that are paid, like mana | "costs is a weird word because you do not pay anything, you just need to meet the requirements" |
| Tokens enter play face-up | "no card ever enters face up. this never happens in the game." |
| Tame Beast takes control: the Beast "flips up on your side instead" | "it can't flip up on your side, it has to move to your side after it flips up... the beast never fizzles, the action may fizzle though" |
| Force is a fixed number on the card, so a bow doesn't change Force here | "you contribute force based on the contribution you can make to combat that turn" |
| Location text written from the player's point of view | "location text always needs to be symmetrical... the location must apply equally to all inhabitants" |
| A keyword "spends" the creature's move to limit it | "the creature's movement has no relationship with an on flip effect" |
| A structure holding a count of uses | "borderline nonsensical. it has almost no relationship to anything else we've built or designed" |
| A creature that prints Force and "can't attack" | "why print force and can't attack? usually we express this by not printing force at all" |
| Damage split across a pack | "very supernatural life link in the design rather than of nature" |

Where to look, in order of authority:

- **`REBUILD_PLAN.md`** — the build contract. §25–§34 are the locked design surfaces.
- **`DECISIONS.md`** — append-only log, newest at top. A newer entry beats the REBUILD_PLAN text it supersedes. Entries titled "Build:" record Claude's own implementation choices. They are not the user's decisions.
- **`CARD_DESIGN.md`** — card pools, card-text vocabulary, per-colour rules notes.
- **`DESIGN_LESSONS.md`** — design principles written by Claude in earlier sessions. Its worked examples were fabricated by Claude and were removed 2026-11-29. Treat the rest as unconfirmed.
- **`DESIGN.md`** — the design space. It still contains superseded rules. Never cite it for a rule without checking the two docs above.
- **`STATUS.md`, `PROTOTYPE.md`, `ENGINE_SKETCH.md`, `ARCHITECTURE.md`** — historical or partly stale.

## Project state

- A working TypeScript/React/Zustand/Framer Motion app. 665 tests pass and typecheck is clean (2026-11-29).
- Build phases A–N (`REBUILD_PLAN.md` §24) and the November 2026 work are committed: the Green pool, stealth, bleed, hazards, Reroute, Tame Beast, Shortbow, starter decks, deck selection, and ranged attacks from any row.
- Zone 1's single retreating enemy summoner is built. Multi-summoner zones, map generation, biome tags and neutral encounter content are not.

## Rules reference

Source tags: `R§29` = REBUILD_PLAN section. `D 11-26` = DECISIONS entry of that date (2026). `CD` = CARD_DESIGN. `U 11-28` = the user's ruling in conversation, not yet written into DECISIONS.

**Only lines that quote the user are confirmed.** Every other line here is Claude's summary of docs and code that Claude wrote, and may be something Claude made up. Never use an unconfirmed line to tell the user what the game does or doesn't allow. Say it is unconfirmed, or ask.

Where this section conflicts with *Key design principles* further down, this section wins. Principles 2, 5, 6 and 11 predate the rebuild in places.

### Sides, cards and presence

- There are two sides: the player and the AI. There is no third "neutral" side. (R§29)
- A card has no owner. It belongs to whichever side's slot or pile it is in. (R§29)
- Neutral cards are biome cards pre-placed in the AI side's slots. Their stats count for that side. They do not make the AI summoner present. (R§29, CD *Vocabulary*)
- The player is present at every location in an encounter. The AI summoner is present at a location only if its reach is next to it. (R§29)
- The AI plays cards only where it is present. Nobody plays cards for a neutral side. (D 06-26)
- The player only does two things: puts cards into slots, and moves creatures. The player never picks a target. Effects pick at random among legal candidates, or by position. (R§1, Pillar 10)

### Turn and phases

- Five phases: upkeep, draw, main, combat, cleanup. (R§28)
- Every phase has the same shape: play window, then the flip queue, then the phase's own action (upkeep ticks, draw, attacks, discard). Main has no further action. (R§28)
- Creatures, structures and equipment can be committed in main only. Actions can be committed in any phase. (R§28)
- The play windows before main only hold cards kept from the previous turn. Keeping cards is what Resolve buys. (D 11-26 *Draw-first reverted*)
- Flip order: Tempo descending, then the initiative side, then location order, then position (front to back, left to right). Initiative alternates each turn. (R§28, R§30)
- An action's Tempo is its side's Tempo total at that location, fixed when it is committed. (R§28)
- Phase boundaries for triggers: start and end of each of the five phases. (R§28)

### Requirements and stats

- **There are no costs in this game.** The user's words (2026-11-29): "the game has no costs... you never pay anything or save resources. the game has no system like this at all... the game has minimum requirements, not costs." Never write "cost", "pay" or "spend" about playing a card. (D 11-21)
  - Two things are called costs and are real. The user (2026-11-29): "cost is ok. devotion cost and ammo cost are both real". A prayer's devotion cost accumulates over turns and a ranged attack uses ammo. Playing a card is still a requirement, never a cost.
- A requirement is checked once, when the card is committed, against face-up cards. Face-down cards count as zero. There is no second check at flip. (R§26)
- `1T` means at least 1 Tempo on your side here. Requirements can also compare against the other side, or be upper bounds. (R§26)
- Consequence: nothing is face-up in the first main window, so a card that needs a stat cannot be committed until later. Tame Beast (2T) is realistically committed in a combat or cleanup window, or on a later turn.
- "A ranged creature on your side here" (Aimed Shot) is an effect condition, not a requirement. The card can be played and does nothing. (D 11-26)
- Five stats: Force, Tempo, Insight, Resolve, Spite. Only creatures have stats. Durability is not a stat. (R§26)
- **Force here** is the Force that can actually attack this turn. The user (2026-11-27): "you contribute force based on the contribution you can make to combat that turn". (R§26)
- **Tempo, Insight and Spite here** sum over all face-up creatures at the location, in any row. (R§26)
- Resolve is never per-location. Global Insight adds to cards drawn. Global Resolve is how many of the leftmost cards in hand are kept at cleanup. (R§26)
- There are no terrain stats. A location or structure adds stat presence only through its printed text. (R§26)
- Stats can be negative. At 0 Force a creature does not attack. Negative Force "aids": it restores Durability, never above max. (R§26)
- Spite is **retaliation**: damage back to the attacker, on melee combat damage only. (R§26) The user (2026-11-29): "[thorns] is the common name for this effect in gaming. in our game spite does retaliation not thorns". The docs and code still say "thorns" in places; read it as retaliation. "Thorns" is free to be the Thicket's hazard.
- A ranged weapon sets the wielder's Force while it is off the front row. A giant with a Shortbow has 1 Force in the back row and its printed Force in the front row. (D 11-27)

### Flipping, face-down, tokens, stealth

- **No card ever enters play face-up.** Every card is committed face-down and flips up in the flip queue. (R§29, U 11-27)
- "Flips up" is the trigger word, never "enters". Flip-up effects fire on every flip-up. (D 11-21)
- A face-down card occupies its slot but is not in play: no stats, no triggers, not targetable, does not block. Body-count checks still count it. (D 06-26)
- **Tokens** are created face-down into a slot, get a Future chip and flip like any card. A token is torn up (trash) when it leaves play, and every token is torn up at encounter end. A token on the board never reaches a graveyard. (R§29, D 11-21)
- A token that cannot be placed fizzles. (D 06-26)
- **Stealth** flips an in-play card face-down and does nothing else. It flips up again at the next phase's flip. A card flips at most once per phase. Its flip-up effect fires again. (D 11-26)
- A lingering action sits face-up in its action slot until it expires or resolves. Its effect stops if it is removed. (R§29)

### Movement: two different things

- **A creature's own move.** Its side queues it during main. It goes to an orthogonally adjacent empty slot at the same location, on the same side, once per creature per turn. Queued moves resolve in Tempo order, interleaved with flips. If the destination is occupied when it resolves, the move fizzles and is spent. (commit 2f372f2, D 11-26)
- **An effect that moves a creature** (Harrier's on-flip push). This is not the creature's move. It has no connection to the one-move-per-turn rule: it neither uses that move nor is limited by it. It happens when the effect resolves. (D 11-26, U 11-28)
- Both kinds trigger a hazard on the destination slot. (D 11-27)
- All built movement is within one location. Movement between locations (Rebel Runner) is not built and not designed. (D 11-27)
- Changing sides is acquisition, not movement.

### Combat

- Creatures attack in the same order as the flip queue. (R§30)
- **Rows.** The user (2026-11-29): "the first row is always the front row. the first row is never the back row too. any row that is not the first row is the same as a back row. you are in melee range in the front row and not in any other row." The code does not fully match yet: `backRowPositions` in `src/engine/profile.ts` returns only the last row, and treats a one-row location's slots as both front and back. Since 2026-11-29 no engine code calls it; melee and the Shortbow use the front-row check only.
- To attack, a creature must be face-up, awake and have non-zero Force. Melee needs the front row (the row rule above). Ranged needs ammo. **Ranged attacks are not limited to the back row.** The user (2026-11-29): "never was there a rule that you can't make range attacks from the front. it's just not part of the game, it was never discussed or suggested, it's just something you did silently." Built 2026-11-29: `patternUsableFrom` in `src/engine/combat-eligibility.ts` no longer checks the row for a printed ranged attack. The old back-row limit was in REBUILD_PLAN §26/§30 and the engine since the rebuild; the user never said it. (D 11-29)
- Unconfirmed build choice by Claude: a creature with a printed ranged attack holding a Shortbow in the front row shoots once with its printed attack. Ask before relying on it.
- **Target, as built:** the first face-up creature in the attacker's column on the other side, front row first, then back row. Melee and ranged use the same rule. (D 06-26)
- **Target, decided but not built or captured:** at each row, check the slot in front, then the slot to its left, then to its right. Only then go to the next row, and only then fall through. (U 11-28)
- Snipe (Rebel Marksman) attacks the back row first. Not built. (CD *Green pool*)
- **Fall-through:** damage with no creature to hit goes to the opposing summoner, if one is present at that location. With no summoner there, nothing happens. Friendly fire never falls through. (R§30, D 06-13)
- Effects that are not damage never fall through. With no target they fizzle. (R§30)
- Damage only lowers Durability. Structures are not damaged. (R§30)
- Ammo is a stockpile per side per location. It persists across encounters. (R§25)
- Death takes two beats: the creature sits at 0 Durability, then its deathwish fires and it goes to its pile. (R§30)

### Leaving play, piles, encounter end

- Creatures go to the graveyard. Equipment and structures go to the junkyard. Actions go to the discard. (R§29)
- If the card's side has no summoner at that location, it goes to the **location's** graveyard or junkyard. Location piles stay there for the whole run and never reshuffle. (R§29)
- Leaving play resets Durability, bleed and non-permanent buffs. (D 11-26)
- At encounter end, each summoner shuffles its piles and its creatures and equipment in play into its deck. Structures stay on the map. So a card on your side or in your piles at encounter end is in your deck. (R§29)

### Acquisition

- Acquisition means a card moves into your side's slots or piles. (R§29)
- Verbs by colour: Recruit (Red), Reroute and Tame Beast (Green), Transcribe through the Academy (Blue), Convert (White: overheal a creature by its max Durability in one turn; the user, 2026-11-29: "conversion is not a rule, it's an effect added by this structure", meaning White's starting temple-like structure. The convert goes to a random slot. "I think the idea is underdeveloped still"). Black's verb is not settled in the current docs. (CD pools, D 11-21, D 11-26)
- **Reroute** lingers in your action slot. The next non-token card on the other side here to leave play goes to your discard. It catches any card type, then leaves. (D 11-27)
- **Tame Beast is a Reroute.** The Beast flips up on its own side. Tame Beast sees that flip and moves the Beast to a random empty creature slot on your side here. With no room, Tame Beast fizzles and the Beast stays. The Beast never fizzles. (D 11-27)
- The user (2026-11-29): "tame beast is much more narrow on purpose or it would be way too strong. tame beast steals something coming into play. reroute steals something after you've "defeated" it, ie it leaves play". A tamed token does not join the deck. Tokens can join a deck through "the insight acquisition vector". "one of spite's acquisition vectors is raising things from a gy."

### Encounters, neutral locations, the enemy summoner

- Every move on the map starts an encounter. Its locations are the connected next-row nodes. (R§2, R§34)
- A location is hostile where the AI summoner is present and neutral where it is not. One encounter can mix them. (R§3, R§29)
- **Clearing:** a location is cleared when no creatures are on the other side's slots there, checked at end of cleanup. The player's cards there then go to the discard, and the location closes. (R§31)
- There is no turn limit and no leaving. The player clears or dies. (R§31)
- Neutral creatures fight in combat like any creature. (DESIGN_LESSONS)
- **Anything on the board when the player arrives is face-down.** The user (2026-11-29): "anything on the board when the player arrives needs to be face down. this has been discussed a ton". Built: `enterPrePlacedContentIntoTimeline` in `src/engine/overworld.ts` turns pre-placed cards face-down and gives each a Future chip at encounter start, so they flip up in the first flip queue like any card. (An old DECISIONS 06-12 note saying the code places them face-up is out of date.)
- There is one enemy summoner in zone 1. Its Durability lasts the whole run. It can be damaged wherever it is present, it retreats when pressed, and it can only be defeated at its exit. (D 06-13)
- The enemy summoner starts at an exit. Locations around that exit match its deck colour. (D 11-27)
- The starter deck sets the home biome. A biome is a tag per location, and biomes mix further out. Starters are 12–16 singletons built as card packages. (D 11-27, D 11-21)

### Location text

- A location has one text, and it carries the slot layout. The default layout is 2×2 creature slots, one structure slot, one action slot. (R§25)
- A location shows peace text when the AI is absent and war text when it is present. (R§29, R§34)
- Only Ogre Hideaway is built (`src/data/location-content.ts`). Location content must come from the prototype, the docs or a user decision.
- The engine has no heal effect yet.

### Keywords and statuses that exist

- **Inert:** no stats, cannot gain them, no equipment, no bleed or poison. Has Durability and can be healed. (R§26)
- **Beast:** a rules keyword. No Insight gain, no equipment. Wolf and Rebel are tribes, which is a separate thing. (R§26, D 11-26)
- **Ranged**, **Cleave**, **Pierce**: attack patterns. (CD *Mechanics reference*)
- **Bleed:** stacks last until the card leaves play. Built as "each stack lowers max Durability by 1". The other version is still undecided. Max 0 kills. (R§26, D 11-26)
  - The user (2026-11-29): "a bleeding creature really should not be able to reach full durability. I think bleed is a cap below max durability is an idea to consider." Not decided. The code still lowers max Durability.
- **Poison:** each upkeep, 1 damage then one stack removed. (R§26)
- **Sleep:** zero Force. Counters tick at end of cleanup. (R§26, D 11-26)
- **Hazard:** the user (2026-11-29): "a hazard is a type of 'terrain' mod that impacts a specific slot at a specific location. there are different types of hazards, and we have discussed fire hazards and caltrops so far... hazard on its own has no meaning." Text must name the specific hazard. Built: caltrops only. The first creature to flip up in that slot or move into it takes 1 damage and 1 bleed, then the caltrops are removed; unused caltrops last until encounter end. (D 11-27) Fire is discussed, not committed. (CD *Captured ideas*)
- **Location features (slot mods made by location text).** Not built, idea stage. The user (2026-11-29): "in general I do see some neat space for beneficial slot mods, something like auras maybe? the spring specifically is an aura way too strong to print, but I think that's fine because its existence is reliant on the location text, not a printed card. the slot mods are not cards themselves, but location text like a natural healing spring is here and we always spawn the boar on the spring in the front row on the other side. it's not something that can be played or acquired because it is a feature of the location defined by the location text, which I think is the real interesting lesson here along with the thicket. both are ideas where location text adds hazards and beneficial "hazards" unique to that location."
  - A feature sits on one side's slot and is not mirrored. The user (2026-11-29): "yes whoever holds that ground benefits. by design the player can never be on that side".
  - A feature on the other side's ground is a challenge, not a reward. The user (2026-12-01), on Claude calling the Altar a relic worth routing to: "by design the player could never "use" the altar in the way you suggest. it is a challenge for the player to clear, then it is cleared and never relevant again. that's totally ok, but it's not a "relic" because it never impacts your side and the location is never revisited anyway."
- **Marks:** a count on a card. A second mark exiles it. A mark does nothing by itself. (R§27)
- **Connected:** a structure on an encounter location or on your travelled path. (R§34)
- **Starting structures, one per stat.** Force: Training Grounds (CD *Red pool*, agreed). Tempo: Supply Depot (CD *Green pool*, agreed, in the Green starter list, not built): "Ranged creatures on your side at connected locations can use ammo stored here. At encounter end, your leftover ammo in the encounter moves here." Insight: Academy (CD *Blue pool*, agreed). Resolve: a temple-like conversion structure (the user's idea, 2026-11-29). Spite: none yet. The black market was the user's first idea, then: "black market is cool, but prob not the starter. it should be a high value reward card you find rather something you always have". On 2026-11-29 Claude told the user Tempo had no starting structure. That was wrong; check CARD_DESIGN's pool tables before saying a card doesn't exist.
- **Deathwish**, **Sacrifice**, **Recruit**, **Stealth**, **Reroute**: as above and in CD.

### Card text wording

- Say "your side", "the other side", "here", "across", "in front", "in back". Never "enemy", "friendly" or "neutral". (CD *Vocabulary*)
- No side word means both sides. "Here" is the default scope and is usually not printed. (D 11-21, CD)
- Text is short. Standard fizzle rules cover the edge cases, so the card doesn't spell them out. (CD *Card text style*)
- A buff with no printed duration lasts while its target stays in play. (R§26)

### Stale passages: do not trust these

- DESIGN.md's "1-turn time limit" at neutral locations. R§31 is the rule.
- Old DECISIONS entries calling neutral cards a third party whose stats count for neither side. R§29 is the rule.
- R§30's "ranged bypasses front-row blocking, shoots over". That describes Snipe. (D 06-26)
- R§31's "AI summoner Durability is boss-only" and the "AI retreated" outcome. (D 06-13)
- R§2's "the encounter ends when no creatures are left at any location". Clearing is per location. (R§31)
- R§25's "When `rows === 1`, every slot is both front and back" and "the highest-indexed row is the back row". The user's row rule above is the rule.
- Every line saying ranged attacks only work from the back row. The user never said it. REBUILD_PLAN §26/§30 and the code were corrected 2026-11-29. Still on the page in DECISIONS (append-only): 2026-11-27 *Build* items 10 and 13, and the older ranged-combat entry ("Back-row ranged creatures auto-fire"). CARD_DESIGN's "Ranged — fires in combat from anywhere" is correct.
- CARD_DESIGN's *Stat model* table and parts of its *Mechanics reference*: Force from front-row creatures, structures and terrain; Tempo side priority; per-location Resolve; Forage's escalating requirement. R§26 and the November entries are the rule.
- The "Tempo-spent" principle. Retired. (D 11-26)
- The words "cost" and "pay", which still appear about 450 times in the docs and as `costs` / `CostRequirement` / `costs.ts` in the code. The move to "requirements" was decided 2026-11-21 and never carried out. Read every one of them as "minimum requirement".

## Authoring rules for cards and locations

These are the user's rulings from 2026-11-28. They are not yet in DECISIONS or DESIGN.

1. **Location text is symmetric.** It applies equally to everyone at the location. It is written about game mechanics, not a scripted scenario. It must still make sense later in a run, against an enemy summoner.
2. **Neutral creatures are a themed package for the stat.** Each one must also work as a player card, and as plunder for any colour.
3. **Every location has a plundered state.** If the enemy summoner got there first, the neutral version's creatures are in the location's piles and its structures and equipment are on the board. Actions leave nothing behind.
4. **Natives are adapted to their home.** The location text affects everyone. The native's own text makes it fit. Example: the Old Boar has 5 Durability at a spring that heals 4, because a 5-Durability creature can never heal more than 4.
5. **The other side must put pressure on the player.** Combat is the most direct challenge. Natives print Force. Use Force as a requirement in more places. Force is everywhere in some amount, Tempo less so, and the other stats are niche.
6. **Beasts are agile and fast.** "Can't move" is a one-off for the Old Boar, and it can still be moved by effects.
7. **No tokens or permanent stat gains on a repeating trigger.** Free blockers every turn are much stronger than they look, and can stop a location ever being cleared.
8. **Keep text simple and elegant.** Fix a broken idea by rethinking when and why it triggers, not by adding qualifiers.
9. **Neutral creatures need a little text.** Downsides are welcome if the stats make up for them. Acquisition should be an interesting decision.
10. **When an idea is rejected, offer a different expression of the theme.** Do not keep adjusting its numbers or timing.
11. **Use only vocabulary that exists.** A new keyword or mechanic must be flagged as new, defined in full, and checked against the rules above before it is shown.
12. **Starter cards do not appear in encounters.** The user (2026-11-29): "the starting cards should not appear in the designs. you have to remember these are opportunities to grow the deck. acquiring more copies of the same card is boring... the starting cards in general should be weaker and less impactful than what the player encounters so the player can get stronger."
13. **Pitch the core interaction, not whole cards.** The user (2026-11-29): "you do not need to design entire cards to design the encounter. what matters is that you name the pieces of location and card interaction at the core of the idea, then the rest is defined around that."
14. **A location can key on the home colour's tribe.** The user (2026-11-29) on Old Battlefield: "the old implementation had goblins specifically triggering the effect. the reason this way more interesting is red has goblins to start, so they can get some free acquisition by just playing a goblin there after killing a goblin on the other side forcing it to drop its weapon it picked up on flipping in the first upkeep. kill a goblin holding a sword, then tempo time your own goblin flip to snatch it with the location text giving the tribe a free equip on flip. other colors just fight armed goblins unless they do something unexpected, like recruit goblins or get access to jy looting actions, etc."

## Where we left off

Updated 2026-12-02. Update this at the end of every session.

**Working on:** neutral encounters for the biomes. Next, the user (2026-11-29): "we should discuss the starters and biomes for the other 2 stats next, then we should work on each biome. I think some of our tempo ideas are really strong and a few things in red and blue are very promising. the issue I think is you cannot evaluate the designs without the full picture of the color pie". The other two stats are Resolve (White) and Spite (Black). On 2026-12-01 the Resolve and Spite discussion continued (curses, morning and night cards, Vigil cards, interrupting actions, history combos and the turn grid, chip and slot shapes, void creatures); see the two 2026-12-01 blocks below. On 2026-12-02: Spite's starting structure, acquisition vectors for Resolve and Spite, void creatures; see the 2026-12-02 block below. Still to do: settle Spite's starting structure, finish acquisition coverage per stat and card type, then each biome in turn.

The user (2026-11-29) on the sketches below: "we are too focused on these quick random sketches I shared. the goal is to collaborate on designs together. it's important you understand the ideas behind the sketches, so the questions are good, but the idea is to share and learn from each other, then design the real cards and locations together."

**Liked by the user:**
- Mossy Spring: "Beasts here heal 4." Old Boar (Beast, 5 Durability): "Can't move." The user (2026-11-29): "mossy spring is close but incomplete. the actual gameplay of the encounter is not interesting but we have a nice themed story and nice mechanic showcase idea here". On Claude's idea of making the spring one slot that heals the Beast standing in it: "I think it's a good addition."
- The Long Meadow (2026-11-29, details in the fourth batch below): a 3x3 meadow, a back row full of charging Beasts, "beasts grant 1f to adjacent beasts here". Charge: gains Force the turn it moves to a row "closer to the other side" (the user chose this wording). Not built.
- Bramble Thicket: "When a creature here moves, it gains 1 bleed," paired with a native that is immune to bleed or avoids it (an elusive predator or a thick-skinned beast). The user (2026-11-29): "I think it might be neat to have thorns hazard. basically the same thing as caltrops but not consumed after applying its condition. the location text could be something like each turn a thorns hazard grows here, or this location has thorns and we have random slots on each side with a thorns hazard in play".
- Stalk as a keyword idea, and Elusive as its inverse (the creature moves away from the creature that flipped up, where Stalk follows it). Neither is defined yet. My draft wrongly tied them to the creature's own move.

**Rejected:**
- Wolf Den as a token maker at end of combat (a repeating trigger: infinite blockers).
- Wolf Den triggering on a Beast going to the graveyard (death doesn't fit a family protecting its pups).
- Wolf Den stealthing adjacent Beasts on damage (trivial, and reads as wolves abandoning each other).
- Damage shared across a pack (clunky and supernatural).
- Game Trail's permanent +1 Tempo (far too strong).
- The Warren, a structure with a count of Rabbits (unrelated to anything built or designed).
- The Wolf Den concept is fine for Tempo and will be revisited.

**Batch of 2026-11-29 (no new keywords; layouts, stealth, caltrops, Pierce, deathwish):**
- Tall Grass ("When a creature here survives damage, it stealths"): rejected. The user: "prob too punishing. a slow creature gets hit first every combat and just gets locked out of the game never getting to attack/contribute anything to combat".
- Snare Line (a location that lays caltrops when a creature flips up): rejected. The user: "this is just a bad design. why would the snare line make caltrops? really poor".
- Open Meadow (one row of three) and Burrow Run (one column of three): Claude built them on a wrong row rule. See the row rule. No verdict on using a slot layout as the location's identity.
- A native with "Deathwish: create a [young] token in this slot": rejected. The user: "it's bad and we would not print it".
- No reaction yet: Hidden Trail ("The first creature to flip up here each turn stealths"); a Pierce native in a single-file layout.
- The older examples in DESIGN.md: only the Siren was the user's. The user on the other five (Missionary's Sermon, Suppression Field, Smith's Workshop, Forest Glade, Cursed Ground): "you fabricated the others and they are all nonsensical. they don't have any relationship to the game." Removed from DESIGN.md and DESIGN_LESSONS.md.

**The user's token-source sketches (2026-11-29). Not accepted. The user: "I actually don't think these are good enough to print, but they are a bit closer to something that sounds fun... these are still rough sketches as concepts like restoring durability creating a token doesn't really have any thematic backing. not that it needs to, but I want to push for elegant expressions of themes."** Quotes have spelling corrected only.
- *The trigger is on the creature and the location fulfils it.* "I think it's easier to put the token generation on a beast creature tied to some condition, then have the location designed to fulfil the condition specifically. so the simplest example would be mossy spring if the boar had a trigger to make a token when it's restored to full durability. that's fun because the mechanic is expressed by its native location where it's an easy requirement, where if the boar is added to the player deck, is harder to trigger its token creation effect, but the location where the boar lives triggers the effect by design."
- On that example: "it's a design built around explaining bleed that also is meant to offer the player a high value acquisition target in the boar and low value targets/chaff the user may want early in the low power boar tokens. the boar durability and the spring healing need to be tuned so it can be handled by a color without bleed, but it can/should be more challenging for other colors as they do not start in this biome. the user can opt not to damage the boar until they are ready to otk as the counter play."
- Its problem, and Tame Beast: "the issue is the ability for the user to manipulate the encounter to add infinite boar tokens to their deck. this may not be desirable, but it still smells of a bad design. I think the problem may actually be tame beast. it's a good candidate for the escalating cost that was removed from forage. here having \"ammo\" for beast card acquisitions per encounter capped on the amount of tempo you can put out at a location. so something like a 1t base cost and the addition of cost doubles each time played this encounter". (Claude's note: "cost" here is the user's shorthand for the Tempo requirement. Nothing is paid.)
- *Fuel in the location's graveyard.* "think of some kind of animal graveyard or scavenger pit theme where we author the location to have beast creatures in the graveyard already. then the location text says something like at the start of the day/turn, tear up a beast in the graveyard here and create a token copy of a beast here. if there's no beast in play the location would do nothing at the start of the turn. so a token of the beast in play that we author has token copies created using fuel from the gy. the player can fuel and/or disrupt that supply by adding and removing beasts from the gy here. the req to tear the cards up limits the number of tokens that can pop out"
- The user's answers (2026-11-29):
  - Tamed tokens and the deck: "no but you can add token to your deck. this is the insight acquisition vector. it does not work through tame beast specifically, but it still needs consideration"
  - Bleed and the Boar's trigger: "a bleeding creature really should not be able to reach full durability. I think bleed is a cap below max durability is an idea to consider. it's a bit more complicated, but I think it's mechanically more interesting consider the resolve mechanics of converting creatures." An idea to consider, not decided.
  - Whether a token can be the Beast that gets copied at the pit: "yes. the in play is meant to be eating the gy contents and reproducing itself. it doesn't matter if it's a token, just that a beast would scavenge to survive is the theme here"
  - Adding to and removing from the pit's graveyard: "one of spite's acquisition vectors is raising things from a gy. as for adding, the simplest version of the encounter needs 2 different beasts in play filling a 2x1 field and 1 beast in the gy when you arrive. then, you choose which to kill first, the other then consumes it to copy itself and you fight 2 of the unchosen beast, or you tame the token copy as it enters and make the encounter trivial. that's the most basic and straightforward outcome and version of this idea that I can think of"
  - Taking the Boar itself: "reroute. tame beast is much more narrow on purpose or it would be way too strong. tame beast steals something coming into play. reroute steals something after you've "defeated" it, ie it leaves play"
- The user's second round of answers (2026-11-29):
  - The pit having two cards of fuel after the first kill: "the extra fuel is by design. it's meant to challenge the player to kill the beasts or just clear the board on the same turn. if not you face additional waves"
  - Whether a graveyard Beast is torn up when the field is full: "not sure what is consistent. I want to say nothing happens but that maybe an outlier with other similar examples of fizzling effects". Not decided.
  - Bleed cap and Convert: "yes, a bleeding creature is not converted. resolve is going to get some kind of cure wounds effect to clear statuses as part of a package I think, but it is intended counter play I think"
  - Whether Tame Beast's growing requirement is still wanted: "you can tame actual beast cards too. nothing limits it to tokens so situations where you encounter a beast flipping up, say you stealthed an opponent or a location did, or just the enemy played a strong beast card, you get for free into play and keep it forever. it's strong like recruit is strong, but currently has no check beyond only targeting beasts. that does narrow the effect significantly, but I think it could still be an issue if you can play it infinite times per encounter"

**Red / Green / Blue pitches (2026-11-29).** The user asked for example neutral encounters for the three colours discussed, to "pitch ideas, then workshop them, internalize feedback, then iterate without locking into any specific concept too hard". First batch feedback: Echoing Hall (token copy of every action that flips up) "stands out as way way stronger for the player to manipulate than any of the other examples". Old Battlefield (equip from the location's junkyard on flip-up) is close to something built in the last version, and is better keyed to goblins (authoring rule 14). No reaction yet to Fighting Pit, Hidden Trail (most Tempo stealths at start of turn), Hunters' Blind, Flooded Archive.

**Fourth batch (2026-11-29): Claude pitched new mechanics, the user responded to each.** The user: "this is much more interesting! I really like how you tried to create new mechanics for the game!" and "there are ideas everywhere worth keeping." None of these is decided or built.
- *Distance as time* (Claude: a deep location where a native starts in the last row and advances a row each turn). The user: "super cool! control of distance and time are both core pillars to green tempo".
- *The Long Meadow.* The user: "a place where stampede could happen inhabited by creatures that charge. as you suggest creatures with charge gain force the turn they move, or move to a new row, or move to a row closer to the enemy. possible location text for a 3x3 meadow - beasts grant 1f to adjacent beasts here starting with a backrow full of charging rams or boars. the row charges forward as a line, disrupting the center column breaks the buff and the chargers hit your front row broken. it's a great suggestion and it feels like a strong design". The user then chose "closer to the other side".
- *The Watering Hole* (Claude: "Only the side with initiative attacks here"). The user: "really cool but it actually feels like anti green. this text might be better in blue insight, a color relying on magical control and themes of water, sea, ice, frost, cold, etc. both insight and resolve feel like better homes for this effect because it plays out as turns being asymmetrical for combat, but action oriented defensive control basically gets a location that says every turn take an extra turn. this is so strong but it's isolated to one location in the encounter so it's probably not too bad for a combat color there, but still an obvious asym design which is great, just need to be careful if it makes things not fun for some strategies. cool idea, needs to be applied in a different context"
- *The Goblin Camp* (Claude: one goblin changes to the side with more Force at end of combat). The user: "I like something like deserter camp: at the end of combat, goblins are recruited to the side with more force. for red a chance to trim cheap goblins from your deck, for others early maybe they want to add some goblins, or this is a puzzle to ensure none are added to your deck. position is important as full front row prevents the recruit side swap. kind of interesting, but maybe not fully baked yet"
- *The Mirror Pool* (Claude: an action that flips up here also takes effect for the other side). The user: "neat but maybe too predictable and therefore exploitable. maybe something like when an action flips up here, it transforms into an action from the past. more random so harder to exploit, and doesn't multiply resources via copy. not sure about how this should work, but there's definitely something here"
- Insight's lesson, the user (2026-11-29): "it's about having all the options in front of you before acting, studying the past to predict the future, power through knowledge. create draw engines to power damage outlets"
- Red's lesson, the user: "red's lesson is the most obvious and intuitive which is the big number wins the fight contained to where the muscle is present (per location). it's teaching combat and melee positioning across locations."
- Side note from the user on the Red starter: "we should revisit our tbd goblin roster in red and note that [backline?] roles could be filled by buffing melee in some way". The user confirmed the word is "backline".

**Resolve and Spite: the user's framing (2026-11-29). Idea stage, not built, not in DECISIONS.** Quotes have spelling corrected only.
- Claude's guesses, which the user called "pretty good": Resolve is what you carry into the next turn; Spite is the other side paying for acting; Resolve preserves its own things, Spite erodes the other side's.
- The user's additions: "resolve is passivity and preparation while spite is subterfuge and scheming. spite is a combat/"battlefield" stat like force and tempo. resolve is a meta stat like insight that totals over locations to impact your hand and ability to play "spell" style actions."
- Prayers: "white's most distinctive feature is the prayer action type. like all actions it sits in the action slot until the conditions for its resolution are met assuming it's designed to resolve."
- "prayers are different in that they have a devotion cost printed on them. the concept is at the start of each turn, each creature present at a location that is contributing resolve at a location begins to pray if a prayer is present. praying creatures have their force set to 0. praying is interrupted by a creature taking damage. at the end of the turn, each creature that is still praying contributes its resolve to the devotion cost. if the cost is paid, the prayer resolves, otherwise it sits and waits for the remaining cost to be paid on subsequent turns."
- "so a pack of prayers resolve a wish quicker than one alone, but all contributions are remembered and counted. one lil farmer guy can wish/pray over many turns to perform a massive miracle, or a temple full of priests or palace full of djinn can do the same in 2 turns. the payoffs scale to the devotion cost up to the most powerful effects in the game. this is divine intervention in the form of god as lightning slinger."
- Payoffs: "I am leaning to prayer resolution adding powerful lightning magic spell token actions into play with high insight requirements, not resolve at all. this is the acquisition vector in theme for blue to learn lightning spells. they copy the powers of a god. part of prayer rules text would be something like add a token action here and ignore its requirements so the insight is ignored by the fact that it is a literal miracle. these miracle payoffs to the prayer actions are not limited to lightning magic, but that is how force via elemental phenomenon is expressed by the passive side."
- Prayer follow-ups, the user (2026-11-29):
  - Interrupted creatures: "the presence of the prayer causes creatures to pray there at the start of each turn if able. they can get their force back, but we need a rule about attackers not getting a place in the attack order if they can't attack, ie 0f, at the start of the combat step in the combat phase, or something similar to prevent the interrupt from causing a prayer to attack in the same turn. same rule as waking from sleep in combat actually so we should have this guard built". As built: the orchestrator gathers the attack list once at the start of combat (`gatherSwings`), and a creature woken by damage is flagged for the rest of that phase (`wokeInPhase`).
  - Where the miracle goes: "the prayer action resolves to discard and the token enters in its place"
  - Keeping a prayer in hand to start earlier: "i don't think this matters. you could just play the action the turn prior. keeping it through discard does not help unless i am missing something". Claude's question was wrong.
  - The word for devotion: "cost is ok. devotion cost and ammo cost are both real"
- Conversion, the user (2026-11-29): "the next defining aspect of resolve is conversion. I envision a starting structure like a temple, or church, or cathedral, etc. that serves as an acquisition engine at connected locations via conversion - creatures you overhealed by their max durability switch to your side"
- Conversion follow-ups, the user (2026-11-29): praying and healing can't be done by the same creature at once: "yes intended. can't do both roles at the same time, but also a creature with resolve is not always one with a negative force". Overheal is tallied for the turn past full without raising Durability, and a wounded creature must reach full first: "that's right I think". Where a convert lands: "random slot".
- Negative combat numbers, the user (2026-11-29): "resolve as the stat of negative combat numbers - by using negative f and negative s in combat, creatures turn the other cheek and heal their attackers for the sake of conversion. conceptually we print blockers that restore the health of the enemy while protecting the back line allies that provide additional healing from range, via action casts via resolve presence, or prayer payoffs"
- A neutral Resolve location that converts the player's creatures (Claude's idea: a temple on the other side). The user (2026-11-29): "neat! I think this needs a slight refinement. it can't be the same kind of temple as the player. it would need to be something like a little more occult that causes the converted creature cards to be sacrificed, ie sent to the location graveyard rather than your pile or even maybe torn up. this matters because otherwise you may trade pacifists across the board over and over"
- Two-stat places, the user (2026-11-29): the occult framing sits between two biomes, "as do negative spite stats. similarly negative force leans f+r. we do want to express 2 color combos in places where biomes meet in the overworld. this is world gen work, but something to note... color combos for resolve are especially intriguing for some reason. I think there's a sense of this being the support color"
- Rituals (Resolve + Spite), the user (2026-11-29): "a ritual that requires a sacrifice cost. this is just an action type we will print for this color combo. sacrifice meaning creature leaving play from your side. the temple allows sacrifice costs to be paid by the opponent creature. this requires a bit of shuffling but imagine negative stat healers with the temple structure that sacrifices creatures after they are converted. then a ritual action token starts in play from the location text. the ritual action is essentially a prayer that is cast after a certain number of creatures leave play on the other side. the trigger requires a creature of yours to be stolen, but the engine is authored and ready to trigger. that's a bit vague but something in there for spite + resolve. it's conversion, to sacrifice, to raising the dead as an arc that's a core identity we want to nail in what we design"
- Ritual follow-ups, the user (2026-11-29). Whether the natives' own deaths count toward the ritual: "yes kills count and that's the intention." Whether the payoff raises the dead (Claude's suggestion): "it's the right payoff, but it's slightly missing the big reveal. the ritual specifies the demon type in what it returns. the location is a demonic tomb and the ritual token in play raises a demon from the gy"
- Spite's distinctive feature, the user (2026-11-29): "retaliation in combat, or "positioning blocks, distributing damage" to control where damage ends up to fuel masochism and retaliation effects. spite is slow as to wait to go last. s + t like negative tempos and combat triggers, like gain f for each creature that died anywhere this phase. it swings last and sees every trigger as an example synergy. another in pure black is a simple spite statted character combined with a poison effect and sacrifice trigger. as the small retaliating creature is worn down and killed, the other effects that trigger on its death and the status applied via separate action all chip away together across turns/days"
- Spite's acquisition, the user (2026-11-29): "acquisition from the graveyard is right. it can also acquire from swap effects. living nightmare is a control swap on flip effect. the idea is on flip swaps sides with the creature across, that creature falls asleep. you lose the nightmare as soon as you play it trading it for another card. that card will be asleep and take a free hit from the glass cannon nightmare. the idea is this encounter you sacrifice tempo to put a threat on the other side to add a card to your deck of your choice. this card leaves your deck after you play it, so you need a way to reacquire, but ideally the stats are a legit threat where you are putting yourself in danger to play it."
- Living Nightmare's growth, the user (2026-11-29): "escalating stats would be an interesting safeguard. not stat requirements, but printed force and durability. the idea is if you manage to reacquire this card after playing it, each time it is played its stats are increased permanently. each time you play it, it grows. that's scary because it swaps sides and starts attacking you. so this is a sketch of a different kind of cost which is stat pressure tempo for acquisition as escalating cost. possibly recurring nightmare with growing f and durability permanently when flipping up in addition to the swap. not sure if this can be exploited rather than be a downside, but the swap in general is an idea that works, it's just the exact implementation and theming that I don't have down"
- Living Nightmare follow-ups, the user (2026-11-29):
  - When it grows: "the growth is complicated because you could definitely exploit it, but you have to go through some hoops, so I think it might be a good thing. the growth should be tied to switching sides. the side switch should always happen unless the location is full. if the other side is empty, it just leaves your deck, grows, and you get nothing. this card can win you the run or kill you if you try to pump it. this is the first idea like that as permanent growth is generally off limits. the reason I like it here is the card as designed is never on your side. if you want to attack with it, you need to do something clever, so maybe this is ok. something to think about, but I like the idea of the growing repeating nightmare"
  - If the sleeping prize dies to the Nightmare's hit: "you still keep it. the threat is this encounter you might be in trouble. the nightmare is statted to punish, or it grows each time it switches sides"
  - Whether a stealthed Nightmare swapping back should exist: "sure"
  - Whether it grows on any side switch: "we can try the nightmare growing and test"
- Side note from the user: "we have inconsistent rules about action fizzling." Not yet examined.

**Resolve and Spite concepts (2026-12-01).** Claude pitched; the user's responses are quoted, spelling corrected only. Idea stage, nothing built.
- *"Kept" as a trigger* (Claude: cards that do something when kept in hand at cleanup). The user: "this is neat! I actually don't know if it makes sense totally because in practice there should be other ways for a card to enter your hand after discard but before draw, so kept might not be quite right as a frame. instead there's something about putting timing restrictions on cards that require them to be played in the morning. they are dead draws without some resolve or some off (out of color) phase draw"
- *The Altar* (Claude: a slot on the other side's ground; damage dealt to creatures on that side goes to the creature on the altar). The user: "the concept for a neutral encounter is really cool though. put a creature with a high value deathwish on the altar that buffs all their allies at the location. you wear down the creature on the altar indirectly, then it pops and buffs the survivors. this could be neat as a little puzzle depending on what creature text we print, if we add a location, or an action"
- *Curses.* The user: "curses are a core concept. they clog up the opposing action slot and have no timing condition or lasts several days. they apply debuffs or they watch for triggers happening in play"
  - How a curse works, the user (2026-12-01): "the curse idea is you play it in your action slot. the card text is something like flip up: switch sides. creatures on this side flip up poisoned. if the other side has an action filling all the action slots when the curse flip happens it gets stuck on your side debuffing you and staying in the deck. ideally the debuffs could possibly be used in very specific engines, ie you want your creatures to be poisoned (big deathwish? on durability loss triggers?), so you play the curse timed to stay on your side. curses are meant to "hit twice" as in imagine a red deck entering the spite biome. a curse hits the board, moves to your side, debuffs your side, then enters your deck. it is either an unplayable dead draw due to stat reqs you can't afford, or you play it once and it leaves your deck too"
  - Curse follow-ups, the user (2026-12-01). Whether stealth can touch an action in play, and a stealthed curse switching back: "yes, but I think we would color shift it and give a different name. something that turns all actions face down. this would "reset" prayers, move curses around, and otherwise disrupt action timings". How a curse ends: "the only outlier from this idea is actions in play at encounter end on the other side of a neutral location. I think it could either just sit there or it gets torn up". Not decided. Whether a deck with no Spite being stuck with a dead curse is intended: "it's intended, but we may not print high stat reqs on all curses either"
- *Interrupting actions*, the user (2026-12-01). On a prayer being "reset": "it was an overstatement. the idea is flip the prayer in the phase where the devotion would be counted". On Counterspell: "we should print counterspell, but how exactly it works is not clear. old design put action in the gy, but we are refraining from doing that. actions are not temporal events, not physical beings, so we send them to discard. but that is different than what we are describing. counter spell should move all actions including face down actions to the owners discard if possible, otherwise torn up (ie the action has no owner at a neutral encounter). the effect I am thinking is focused on flipping the cards face down, not taking them out of play. thematically it's a literal interruption of action... green seems like an obvious home because this is stealth for actions, but I think spreading these effects out is a good idea and thematically could make sense for other colors too." (Claude's reading: "actions are not temporal events" means actions are events in time, not physical beings. Unconfirmed.)
- Resolve themes the user liked from a thread on another device (2026-12-01): "pilgrims as a tribe for resolve is great, themes of vigils, matins, and penitents are all interesting themes".

**Second Resolve and Spite round (2026-12-01).** Names are Claude's suggestions; the user: "I think your name suggestions are great!" The user's responses are quoted, spelling corrected only. Idea stage, nothing built.
- *False Alarm* (Claude: a Tempo action, actions here turn face-down). The user: "nice! I think this is probably right and we could just say another action here is stealthed. it sort of makes sense thematically"
- *Snuff the Candles* (Claude: a Spite night action). The user: "this is interesting and would be a different use case for the same effect. something like at night, other actions here turn face down. actions here don't flip up until tomorrow. maybe too strong for a control lockdown setup where you don't let actions flip, but by design tempo should counter. black should be slow and snuff should fan on high tempo instant actions on any turn. snuff can always interact with long lingering actions like prayers, curses, and quests if we print them." ("fan" is the user's word as typed; Claude reads it as "whiff". Unconfirmed.)
- *Pilgrims counting connected structures* (Claude). The user: "it's a neat idea, but I'm not sure it would hold up in action. it would reward players for doing what they want to do anyway, so they just get stronger as the run progresses, which is fine, but I guess my point is the structures already make you stronger and this would just also scale with that. I'm not sure it feels right but I like the idea of checking the overworld for some condition."
- *History combos*, the user's idea: "I was thinking about a combo mechanic for green which would check the past to see if this action completes a row of 3 connected history chips you created. this is a test of tempo ordering and enemy plays interrupting by resolving in between your actions. something that may not come across is the history resembles a slot machine, so cards with combo could have a bonus effect to make 3 in a row in the history slot machine / tetris grid. you could even have other colors and card types check for other patterns/shapes in history, and it's possible we could include combat in the history in the same way to apply similar mechanics to the combat step, like combo meaning 3 friendly attack chips forming a row gaining a bonus effect. makes payoffs for potentially complex tempo puzzles with enemy counter play just by acting at all. kind of complicated but could be worth it."
  - The grid, the user (2026-12-01): "the rows of 3 stack on themselves though. the 4th flip is the first chip in row 2 of the turn. if 9 cards are played across both sides in 1 turn, the past has a 3x3 grid for the turn. we could check for patterns in these chip grids. each turn is its own little grid"
  - Combat chips and shapes, the user (2026-12-01). Whether combat chips join the same turn grid: "same grid. I think each card type needs to carry all the same details as the card, so things like 3 consecutive actions, 3 consecutive beast attacking, etc. are possible because card types apply to combo style effects. so for visual clarity, we could try different chip types for different card types, attacks and attack types, ie consecutive ranged attacks, consecutive attacks with [this weapon]. we could have a chip shape for creatures, actions, structures/equipment, melee attacks, ranged attacks, and anything else we could think to use. I think slot shapes for card types on board might also be a good idea and match these chips, like rectangles for creatures, short-wide rectangles for equipment, octagons for structures, circles for actions when in play. cards are still always tall rectangles, but when we design the card faces, we can use these shapes as portrait borders for artwork to demonstrate card types. cards will almost break into pieces where the art sits on the board and on hover or interaction the full card reveals with art and text"
  - Follow-ups, the user (2026-12-01). Whether a Vigil trigger puts a chip in the turn's grid: "yes, it needs to act like an action that was played". Who owns the chip when a stealthed card flips up again: "your card flips then you own the trigger".
  - Tempo combat tricks, the user (2026-12-01), on attack order being more predictable than flip order: "I do think tempo should have very simple combat trick actions that grant tempo for a phase. it would let a creature hit early out of nowhere and is a gap in expressing the stat that we can easily fill"
- *The Black Spot* (Claude: a curse that marks killers). The user: "the curse should be an action so the name is neat, but does not match. a lingering curse should still feel like an action. marks are not something we've fully realized. I don't think your suggestion is unfair, but we haven't really authored any payoffs. I think marks are a good spot for 1 or 2 colors to get targeted acquisition, like marked cards leaving play here go to your graveyard, or marked cards switch sides when they flip up here. mark is a way to target and add an additional cost to expensive effects. the balance is the double mark tear which could be applied by either side under different circumstances"
- *Vigil* (Claude pitched it as a keyword for a creature that did not attack and was not damaged). The user: "I like this for some morning action effect. it's the term that matches the game mechanic most elegantly"
  - Vigil is not a keyword for "playable only in the morning" (Claude's wrong reading). The user (2026-12-01): "no vigil is not a keyword for playable only in the morning. we would not print anything like that. as we discussed having the vigil cards in hand in the morning is the trick. the limitation is taken care of by the game's design already. the action text could read something like "if this is in your hand at the start of the day...". I'm thinking a card type you don't play, you just hold for value once you draw it. you can only hold it if you have resolve, so the trick is draw it and keep your faithful creatures alive to get the effect. passive cards you hold for value each turn gated on maintaining stats on the board"
  - Whether a held Vigil card is visible to the other side, the user (2026-12-01): "the effect of the card would be visible, so I think it would be revealed on each trigger, then it would go back to the hand like every other card"
- *Void creatures*, the user's idea: "something like a void creature type for spite. the simple design is voidling with 0f, 1 spite, and -1 durability. the idea is attacks restore void creature's negative health. any healing effect is then damage. voidling conversions are a result of force overhealing is one neat implication. it might need to consider how other colors interact, ie something like bleed caps always approaching 0 max durability, access to healing out of combat and in combat, and there's more there we could pull out if we wanted to explore this"
  - Claude's reading, confirmed by the user ("void is right"): a void creature's Durability runs backwards. Damage is healing to it and healing is damage; healing a Voidling from -1 to 0 kills it, and hitting it counts as overheal. The user (2026-12-01): "I know it's dangerous to print which is why I suggested if we did this we need to be creative about other "approaches 0" rather than adds or subtracts. do you think there's a way to convey this distinction?"
- No reaction yet: Iconoclast, Matins, Penitents, Wayside Shrine, Resurrection Men, Undertaker, Blight, Pesthouse.
- *Morning cards*, the user (2026-12-01): "morning could be either upkeep or draw, or rather morning is upkeep + draw. I think the draw step happens right before main starts, so to commit in draw requires a kept card I think"
- *Night cards* (Claude: Spite cards playable only in the cleanup window). The user (2026-12-01): "this is neat! night cards have effects powered by the events of the turn prior, "for each creature that left a graveyard this turn". similar to negative tempo but expressed through summoner actions rather than creature stats"
- No reaction yet: the Monastery, Hallowed Ground, a Crypt as Spite's starting structure, the two creature seeds (poisons whatever kills it; acts last and counts what died that phase).

**Third Resolve and Spite round (2026-12-02).** Names are Claude's suggestions unless marked. The user's words are quoted, spelling corrected only. Idea stage, nothing built.
- *Spite's starting structure.* Claude pitched the Barrow ("A creature on the other side at a connected location that dies to retaliation goes to your graveyard"). The user: "I think poison and retaliation are both interesting and plausible. I would say both could be things we print with maybe some changes to make distinctions between similar effects, but neither should be the spite starter as it's much too close to the temple idea. the structure does not have to be designed around acquisition, and probably should be something related to combat. my first thought here is a connected location that says when a creature on your side here dies, poison a creature on the other side. not sure that's any good, but I want to spread out mechanics across card types and stat types in a way that makes each feel different. academy and temple are the spell casting stats starting structures and both do acquisition, but they do it in very different ways. this is a similarity and contrast that's baked into the color pie, and I think for spite it should express its on the board combat prowess through its structure. spite does have combat prowess, it's just the inverse shape of force."
  - Claude's note, no reaction yet: the user's idea mirrors Training Grounds (flip-up vs dying, your creature vs the other side, a burst until end of turn vs poison ticking at daybreak). Names suggested: Plague Pit, Mass Grave.
- *Junkyard acquisition.* Claude suggested junkyards for Resolve and graveyards for Spite. The user: "junkyard-for-Resolve - this is right. I think there's room for a distinction between restoring scrap and bartering for trades. the current red design forces a swap from your gy to another which adds a cost and a flavor of making deals. not sure which color is better suited to which identity, but I think the idea is strong. you could also theme the restoration as heists or robbery instead to fit different stat identities". Later: "I like the idea of heists as an acquisition vector from junkyards". (The Red card is Goblin Scavenger, which swaps junkyards. Claude's mapping, not confirmed: restore = Resolve, barter = Spite, heist = Tempo.)
- *Changeling Pact* (Claude: "switch sides with a lingering action on the other side here"). The user: "I like this too! my concern here is what does the pact do after you play it exactly? does it sit on the board with no text impacting the game after flip? I think that is a little underbaked". Claude then suggested making it a curse that moves by swapping, leaving curse text in the other side's slot; it needs a lingering action there, where a normal curse gets stuck when the other side's slots are full. The user: "the changeling swap is really good too in that as a curse designed to acquire actions."
- *Acquiring actions in the game world.* The user: "think about what action acquisition means in the context of the game world. insight is the easiest as it's built on this idea. insight studies the actions of the past to learn them. you could imagine force training, practicing repetitions, tempo would be tracking, observing, watching and imitating..."
  - *Begrudge* (Claude: Spite remembers what hurt it). The user: "I think something like begrudge is really strong as an idea. something like an action that kills a creature on your side is sent to your discard pile. this is really interesting, but you might end up adding a bunch of cards to your deck you can't play and have no control over that happening. might still be a good idea, but risky." Claude's suggestion, no reaction yet: make it a one-shot lingering action, like Reroute, so it is opt-in.
  - *Resolve keeps tradition.* The user: "I think resolve keeping tradition is spot on."
  - *Shared Traditions*, the user's design: "shared traditions could be a lingering action like when another action leaves play on the other side here, create a token copy in play at another location on your side. this is not permanent acquisition by design. I think the token copies are a nice guard against acquisition triggers you don't control. they can badly mess up a single encounter, but they don't destroy your run"
  - *Seeing the Future*, the user: "an under explored vector is where the actions come from. all the ideas so far are focused on the seeing actions on the board, but for reference we have insight seeing actions in the past. there is also room for "planning ahead" seeing the future in some sense to copy cards present in the future timeline, ie face down and committed, but not yet flipped due to tempo order". Claude's flag: Archive (Blue, CARD_DESIGN) already reads the Future chip array. Which stat gets Future-copying is open.
- *Void creatures keep negative Durability.* Claude suggested pips (rejected: "it make the idea that healing would damage less intuitive because the stats themselves are still signed") and a keyword that swaps damage and healing on positive Durability (no reaction). The user: "I like the negative signs. maybe it's a bad idea, but I like the idea of the combat puzzle it creates. it reminds me of games being encouraged for kids to play because it helps them do math. like look at all the intuitive math in our game! I think the idea of the void is neat in the context of creatures from an inverted upside-down universe. I think the inverted durability is neat expression of that."
- Open from this round, no answers yet: Begrudge as a one-shot lingering action or a standing effect; which stat copies from the Future; whether heists are Tempo's; where void creatures live.

**Parked:** Rebel Hideout. The user's idea: friendly locations in the starter biome, themed to the starter's tribe, where the location text turns the location into a reward.

**Open:**
- Acquisition coverage, still to do, the user (2026-11-29): "we will have to think through each colors access to actions and each other card type as well"
- Acquisition coverage. The user (2026-11-29): "each stat needs a way to acquire cards of each type. there's a general issue acquiring actions which is an issue I think we need to consider. I think we could come up with some good themed acquisition vectors per color, but we have not solved yet"
  - Structures, the user (2026-11-29): "we will author locations that hold structures. clearing there means your structure and the other structure are both in the supply line. you get run defining "relics" through routing to and clearing locations. structures usually join the deck after being built and never leave play. the structure cards can be rerouted already, but there's no structure removal in the game yet for that to matter. blue should be able to copy structures. token structures are destroyed at encounter end so are never run defining"
  - Actions at neutral locations, the user (2026-11-29): "I think it's possible we author action plays as part of the encounter. so not only action in play, but action added to play queue as the slot is freed. actions are torn up after leaving not sure about this but could be interesting"
  - A Spite structure, the user (2026-11-29): "first idea is like a black market. something like the graveyard here includes graveyards at all connected locations. might give the player too many resources but sounds very fun"
  - Follow-ups, the user (2026-11-29). After you clear a location, the structure in the other side's slot works for you as if it were yours: "yes". On structures and the deck: "my point was they become yours and work with your deck even though they stay on the board. they join your deck, but they are not shuffled into it. structures are cards in play, and the structure card possession changes like any other". Whether Reroute or Archive can take an authored action: "yes, they are torn up the moment they can't find a discard pile to join."
- No accepted source yet for the late Beast tokens Tame Beast needs. Every source Claude proposed was rejected. The user's two sketches are above.
- Tame Beast's growing requirement, the user's suggestion: 1T, then 2T, 4T, 8T within one encounter (the user confirmed the sequence 2026-11-29). When it grows: "when you play it the cost goes up. the outcome is not relevant". Not built; Tame Beast is still a flat 2T. The user has not asked for it to be built.
- Movement between locations. The user floated a keyword (turn a face-up creature face-down, take it off the board, place it face-down elsewhere) as a suggestion only. Two such locations could still loop.
- Winding Woods with printed odds (a chance to send a creature to another location or to the other side). Interesting to the user, design not worked out.
- The attack-order change is decided but not built and not in DECISIONS.
- The authoring rules above are not in DECISIONS or DESIGN.

## Working rules for Claude

- **A new idea is welcome. An invented rule is not.** The user (2026-11-29): "there's a difference between suggesting a new idea and inventing a non existent rule and I think maybe that's what's really important to pin down". Be strict about what the game's rules are today. Be free with opinions and new ideas, label them as Claude's, and say why they would be fun. "opinions are exactly what we want at this point."
- **Every pitched idea must add something unique to the game.** The user (2026-11-29): "my point is more about ideas needing to provide something unique to the game. changing numbers and reusing text in sketches is not useful unless you are suggesting a change rather than an addition." A flat stat bonus as location text fails this. Batches are fine. (Claude wrote a "do not pitch batches" rule here earlier the same day; the user: "this is a terrible rule.")
- **Names, themes, mechanics and interactions are welcome when they emerge.** The user (2026-12-01): "please feel free to attach names and types to cards to express concepts you find fitting and interesting", then: "I didn't mean you need to name everything, only that suggestions for names, themes, mechanics, and interactions are always welcomed if you notice them emerge in thinking about our discussions." They are Claude's suggestions and are labelled as such.
- **A biome package teaches its stat's lesson through the interaction itself.** The user (2026-11-29), on the Boar and pit sketches both being about staging and striking at once: "this is literally the main point of these sketches... this is what I am referring to when I talk about seeking simple and elegant biome packages. the tempo lesson is so ingrained in the interaction that it's invisible. it's about controlling the timing of game states in your favor"
- **Do not derive consequences.** If combining two rules produces something that was never discussed, it is a question for the user, not a fact. The user (2026-11-29) on "nothing shoots from the front row": "this is exactly the kind of problem that prevents us from ever actually making progress. this is fabricated based on nothing."
- When the user corrects a rule or a design habit, add or fix the line in this file in the same reply, and show the line.
- **Record the user's ideas in the user's own words, quoted.** Do not add details, examples, numbers, names or consequences the user did not say. Anything Claude adds is labelled as Claude's and kept separate from the user's statement. The user's complaint (2026-11-29): "every time we talk and you record something, you make up additional details and assumptions that have nothing to do with conversations."
- Before showing any card or location text, check every line of it against the rules reference. Look up anything not covered, or flag it as new.
- Update *Where we left off* at the end of each session.

## Engine and tooling notes

These were kept in Claude's memory on one machine. They live here so every device has them. Claude's memory folder is not in the repo, so anything worth keeping across devices goes in this file.

- **Check before stating a rule or saying a card doesn't exist.** Grep `REBUILD_PLAN.md`, `DECISIONS.md` and `CARD_DESIGN.md`, and check the code. Treat the user's card text as authoritative and keep the user's verbs. Mistakes this prevents: "tokens enter face-up" (2026-11-27), "Tempo has no starting structure" (2026-11-29, Supply Depot is in CARD_DESIGN).
- **Face-down cards follow two separate rules.** Targetability: a face-down card is not a valid target, and an attack treats its slot as empty. Occupancy: it does occupy its slot and counts for body-count checks. Both live in `src/engine/targeting.ts`. Route every candidate search through its helpers; never write `!card.revealed` at a new site. (DECISIONS 2026-06-26)
- **Reviewing card content code (`src/data/*-content.ts`).** Strip the card-specific constants from a helper. If nothing reusable is left, it is one card's effect with an infrastructure-sounding name: inline it. Look for helpers that hardcode one defKey, and for loops that re-implement an engine primitive (`enemyCreatureTargets`, `across`, `column`, `behind`, `opponentOf`). Hand-rolled logic is where rule violations hide. (ARCHITECTURE_LESSONS #11)
- **Divergence trace.** Press backtick while playing to open it; Copy puts the transcript on the clipboard. It is a read-only subscriber on the engine event stream (`src/ui/devtrace.ts`, `src/ui/components/DevTracePanel.tsx`). When the user reports the game doing something wrong, ask for a trace before reading code.
- **Running tests on Windows.** `npm test` from Git Bash or a lowercase `c:\` path fails every file with "Vitest failed to find the runner". Run it from PowerShell with an uppercase drive letter: `Set-Location "C:\...\game"; npx vitest run`. Typecheck and build are unaffected.

## How the user prefers to work

- **Conversation over documentation.** The user enjoys talking through ideas at length and does not want preemptive doc-writing during the conversation. Patch the docs only when the user confirms an idea is ready to be captured, or at the natural close of a substantial discussion.
- **Play back ideas before capturing them.** When the user shares a new mechanic or concept, your first move is to reflect it back in your own words so the user can confirm or correct your understanding. Then flag implications, ask follow-up questions, and *only then* discuss whether/how to write it down.
- **Flag implications proactively.** The user values when you notice consequences, tensions, or design-space-openings the user didn't explicitly call out. Don't just acknowledge — *think with them*.
- **Ask sharp follow-ups.** When the user's idea has gaps or ambiguities, list specific questions rather than guessing. The user often answers in batches across messages.
- **Honor "let me sleep on it."** The user sometimes ends sessions mid-thought. Capture state quickly so the next session can pick up.
- **Stat names are locked in as Force / Tempo / Insight / Resolve / Spite** (Red / Green / Blue / White / Black). Earlier doc passes used D&D placeholders STR / DEX / INT / FAITH / VIT — those have been retired. The current names are abstract-evocative and carry color flavor directly into the stat label. The user may occasionally slip and use D&D names because of years of conditioning; treat those as the equivalent canonical name and gently use the canonical version in your reply.
- **Resolve is yellow and Spite is purple in the final presentation, and colour names are never shown.** The user (2026-11-29): "white and black make sense and are evocative, but from a design perspective I think we will use yellow and purple instead and we won't ever say the color names, just the stat names. so the white black shorthand is fine because I get it, but the final presentation is resolve with yellow visuals and spite with purple"
- **MTG is a reference point, not a template.** The user's words (2026-11-29): "mtg references are good in that they allow us to communicate some ideas quickly because it's the most common card game reference point, but we are not building an mtg clone, just a card game which shares some dna". Use an MTG term to name an idea quickly. Never use MTG to fill in how something works here. See *The main way Claude breaks this game* at the top.

## Key design principles to internalize

These are the things that most often get lost in translation. Read `DESIGN.md` for the full picture; these are the concentrated essentials:

1. **The map *is* the battlefield.** When the player triggers an encounter, adjacent overworld nodes become locations on the battle board. The shape of the encounter changes based on where the player is.
2. **Both sides are summoners who move across the map.** The user's words (2026-11-29, spelling corrected): "the enemy summoner should move across the map just like the player. when the player reaches a map node with the enemy summoner present, the player's goal is to force the enemy summoner to retreat. the falling back of the ai is the real difference. the enemy summoner retreats as it is defeated back until it is cornered at the space it initially spawned while the player loses the run if they are defeated and cannot retreat backwards". Not built yet: today the enemy summoner does not move or spread between the player's visits.
3. **No interaction, but timing matters.** Both sides commit cards face-down to a *play queue*; cards flip and resolve in Tempo order at end of phase. There is no MTG-style stack/response chain.
4. **Stats are vocabularies, not deck identities.** The player can't pre-commit to a "color." Decks are emergent multi-color blends. Cross-stat synergy is a primary design goal, not a tradeoff.
5. **Stats live on creatures.** Only creatures have stats. A location or structure adds stat presence only through its printed text. There are no terrain stats. (REBUILD_PLAN §26)
6. **Stats triple-duty:** combat math (Force/Tempo/Spite) + global economy (Insight → draw, Resolve → hand size) + local minimum requirements (a card states the stat presence its side must have at the location to be played there; nothing is paid).
7. **Requirements include comparative-vs-opponent inequalities** (e.g., "more Force here than your opponent"), not just absolute thresholds.
8. **Effects default-local; wider scope is a printed premium.** "Here" is the default scope; "supply line" / "everywhere" must be printed on the card.
9. **Three persistent-spell archetypes:** Prayer (White, multi-turn channel), Curse (Black, migrates to enemy slot on reveal), Counterspell (Blue, clears all spells in slots at this location).
10. **AI is a heuristic system, not a search-based or learned one.** Intelligence is split across three places: designer-authored deck composition (the biggest lever), per-card play hints (metadata), and a small global scoring function. The AI cheats transparently; difficulty comes from cheating, not from cleverness.
11. **Encounters are unified.** There is **one** encounter system — every overworld move triggers a multi-location simultaneous-commit encounter. Within that encounter, locations may be hostile (AI present), neutral (a pre-authored on-board puzzle), or empty, possibly mixed across the encounter's locations. **Neutral encounters are not menus** — they are puzzles solved by committing player cards to the neutral location during the encounter. Per Pillar 10 (no on-resolve targeting), the reward-selection mechanic *itself* is positional: the player's commits are the targeting. The enemy summoner spreads into neutral locations between the player's visits. The user (2026-11-29): "this is still true, just not built yet." A location the enemy summoner reached first is met in its plundered state (see *Authoring rules*). As built today, the AI plays cards only where its summoner is present.

## Working with the documents

- **`DESIGN.md`** is the large design-space document. It still contains superseded rules and AI elaboration, so check `REBUILD_PLAN.md` and `DECISIONS.md` before relying on it. When you patch it, remove what the change makes stale.
- **`DECISIONS.md`** is append-only. New entries go at the *top* (newest first). Each entry includes Decision / Why / Alternatives / Revisit-when. Don't edit past entries — supersede them with a new entry if needed.
- **`REBUILD_PLAN.md`** is the authoritative build contract. §1–§24 capture the player experience, encounter/overworld model, architecture, and the A–N phase plan; §25–§34 are the *locked design surfaces* (the binding contract for the engine). Patch it only with the user's literal, confirmed words — its capture discipline is "no AI synthesis or fill-in."
- **Open Questions in `DESIGN.md`** are tagged *(high)* / *(medium)* / *(low)* by priority for upcoming card design and prototyping. Use these tags to steer conversation toward the high-value gaps when the user asks "what should we work on?"

## When the user shares a new design idea

A repeatable pattern that's served the collaboration well:

1. **Play it back.** "Here's what I think you said: ..." Confirm or correct.
2. **Flag implications.** Point out consequences, tensions, design-space-openings the user didn't explicitly call out.
3. **List follow-up questions.** Be specific. The user often answers them in batches.
4. **Surface things to flag.** Anything that *might* be a problem later. Even if it's not blocking, it's useful for the user to know it's noticed.
5. **Propose what to write into the docs** — but don't write yet. Wait for the user's go.
6. **When the user confirms, patch carefully.** Surgical edits, not rewrites. Update DECISIONS.md if the change is a real decision.

## Things to avoid

- **Don't write planning docs** unless the user explicitly asks. The user works from conversation, not intermediate files. (DESIGN.md and DECISIONS.md are exceptions; CLAUDE.md is this file.)
- **Don't push toward implementation prematurely.** The user has been clear that design conversation is fun and valuable. The code exists and is active, but design conversation still comes first — surface build work as an option without pressuring toward it.
- **Don't commit to git on the user's behalf.** The user handles commits and pushes manually. You can stage files (write/edit them) but never run `git commit` or `git push` without an explicit request.
- **Don't try to be exhaustive in a single response.** The user prefers focused, targeted responses with sharp follow-up questions over comprehensive walls.

## Project paths and conventions

- Repo root: `C:\Users\kappa\Documents\Projects\game\` (Windows paths; bash shell uses forward slashes)
- Platform: Windows 11, Claude Code in VS Code
- The user can also work from another machine after pushing to GitHub. The docs are designed to be self-contained enough that a fresh Claude session reading `CLAUDE.md` → `REBUILD_PLAN.md` → `DECISIONS.md` (→ `DESIGN.md` for design-space depth) can pick up work coherently.
- **Tech stack:** TypeScript + React + Zustand + Framer Motion + Vite + Vitest. Engine is pure (`engine/`), the store wraps it (`store/`), React reads it (`ui/`); the engine never imports UI. Scripts: `npm run dev`, `npm test`, `npm run typecheck`, `npm run build`. See `REBUILD_PLAN.md` §23 for the directory layout and `ARCHITECTURE_LESSONS.md` for the load-bearing implementation principles.

Welcome to the project. Read the docs, and let the user steer what we work on next.
