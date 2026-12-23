# Simulator spec — `scripts/simulate.ts`

Purpose: a seeded, headless full-run simulator with a competent tactical bot, used to
measure difficulty after the v3 rules landed. It must NOT import React or `GameContext`;
it re-implements the run loop with the same data functions and the same seeding scheme
(`hashSeed(seed, sectorId, floor)` for floors, `hashSeed(seed, sectorId, floor, nodeId)`
forked per use for encounters/rewards/shop/talents), so its numbers describe the real game.

Run with `node scripts/run-ts.cjs scripts/simulate.ts [--runs 100] [--classes all|A,B]
[--corruption 0,2,5] [--policy prudent,sweep] [--seed 1000] [--json path] [--verbose]`.

## Run controller (per run)

1. Start: class, deck from `startingDeck`, hp = maxHp, credits 45, no implants/talents, xp 0,
   level 1. Corruption ≥ 2 adds MALWARE_GLITCH to the deck (same as the game).
2. For sector 1..3, floor 1..6: `generateFloorChoices(sector, floor, rng, corruption)`.
   Node policy:
   - `sweep`: visit every node on the floor (respecting exclusive groups: on floor 5 pick REST
     if hp < 70% of max else MERCHANT).
   - `prudent`: floor 1 one combat (lowest `enemyCount`); floor 2 the EVENT if present else
     the combat; floor 3 the EVENT; floor 4 the ELITE only if hp ≥ 60% and level ≥ 3, else
     the EVENT; floor 5 as above; floor 6 boss.
3. Combat: `instantiateEncounter` → `new CombatEngine({... rng: nodeRng.fork('combat'),
   onStateChange: () => {} })`, bot plays, `endTurn(true)`, loop until `isCombatOver` or 60
   rounds (count as loss, flag `censored`).
4. Victory: credits/xp from `getEncounterRewards` (+creditsGained, ×1.4 with BONUS_CREDITS),
   level-ups via `getLevelForXp`, each level-up → `rollTalentChoices` → pick by the class
   priority list below; card reward via `generateCardRewards(tier)` → pick with the utility
   function (skip if the best option's utility < 0.9 × deck average or deck ≥ 16 cards);
   ELITE/BOSS → `generateImplantChoices(2)` → pick by implant priority; Titanium → +18 max HP
   and +18 HP. Max HP talent applied immediately.
5. Events: fixed choices — DERELICT_AI_CORE: salvage (30 credits); CYBER_BLACK_MARKET: buy
   SUPERNOVA if credits ≥ 50 else leave; ABANDONED_MED_BAY: heal if hp < 80% else purge if
   deck has MALWARE else stims; CYBER_DOC: armor if credits ≥ 60 and not owned, else heal if
   hp < max−15 and credits ≥ 20, else leave; QUANTUM_ANOMALY: implant option.
   Apply outcomes like GameContext does (hpDelta capped at max, credits ≥ 0, gainCard,
   gainImplant, removeCardPrompt removes a MALWARE else the weakest starter).
6. Rest: heal 30% if hp < 65% else upgrade the highest-utility card with level < 2.
   Merchant: `generateShopInventory`; upgrade one card (35 credits) if affordable, buy an
   implant by priority if affordable, buy a card if utility > 1.1 × deck average and
   affordable and deck < 16.
7. Run ends on death (record killer encounter id, sector, floor, hp trajectory) or after the
   sector-3 boss (victory).

## Bot (per player turn)

Inputs: `state`, `engine.getIntentPreview(e)` for each enemy.

1. `threat = Σ preview.hpLoss` over enemies (already accounts for shield/cloak).
2. Target priority: enemies whose current intent is HEAL/SUMMON or has `buffAllies` first;
   then lowest `hp + (pierce available ? 0 : shield)`; ties → highest `preview.total`.
3. Lethal check per enemy (in priority order): greedy sum of affordable attack damage
   (cards sorted by damage per energy, plus weapon if ready) vs `hp + shield` (pierce ignores
   shield). If lethal on the priority target, execute it now (target it, play those cards).
4. Otherwise: play energy-gain cards (`energyGain > 0`) first; if `threat > playerShield`
   play shield cards (cheapest shield per energy first) until `threat ≤ playerShield` or none
   left; play debuffs whose target attacks this turn (WEAK) or which we will attack
   (VULNERABLE, SHOCK); then attacks on the priority target by damage per energy (prefer
   ALL_ENEMIES cards when ≥ 2 enemies alive); weapon when ready and energy remains; then any
   playable card except HP-sacrifice cards when hp < 35% of max.
5. Never keep a MALWARE_OVERHEAT in hand if energy allows purging it. End turn.

## Decks and player skill (3.1)

`node scripts/deck-matrix.cjs` (`npm run sim:decks --`) runs the simulator in several processes and prints the win
rate per deck plan and difficulty level. Same seed, same result, whatever the number of processes.

| Option | Values | Meaning |
|---|---|---|
| `--bot` | `casual`, `expert` | `casual` follows the fixed rules above. `expert` tries whole turns on copies of the fight, enemy phase included, and keeps the best (`scripts/planner.ts`). It reshuffles the draw pile of every copy, so it never sees the next card. |
| `--draft` | `score`, `trial` | How cards are chosen. `score` is a formula. `trial` tests each option in practice fights before taking it. The expert always uses `trial`. |
| `--decks` | `all` or ids | Deck plans from `scripts/archetypes.ts`: 3 per class, plus `balanced` and `thin` (8 cards at most). Controls: `random` (any offered card) and `none` (never adds a card). |
| `--policy` | `adaptive`… | `adaptive` takes optional fights only while healthy. |
| `--meta` | 0–1 | Share of the permanent Laboratory upgrades owned at the start. |
| `--runs`, `--corruption`, `--seed`, `--workers`, `--out` | | Runs per cell, levels, base seed, processes, JSON file. |

Deck plans must beat both controls. If `random` or `none` win as often, cards have stopped mattering.

Until 3.1 the casual bot ended its turn after any card that left the hand the same size (play one, draw one). It
under-rated every class with cheap draw, Nano-Mancer above all. Figures published before 3.1 carry that error.

## Output

Console table + optional JSON: per class × corruption × policy → runs, wins, win rate with
95% Wilson interval, average floor reached, average level at end, deck size, turns per fight
by tier (NORMAL/ELITE/BOSS), HP lost per fight by tier (% of max), top 5 killer encounters,
censored count. Print a per-run one-liner in `--verbose`. Assert determinism: run seed 1000
twice at start and compare the result hash (fail loudly if different).
