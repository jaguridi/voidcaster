# VOIDCASTER v3 — Design & Implementation Contract

**Status:** binding spec for the v3 implementation round (2026-09-02).
**Goal:** make Voidcaster play like a Dawncaster-style deckbuilder RPG: multi-enemy tactical
combat with targeting, enemies that escalate per sector and change behaviour mid-fight,
XP → level-ups → talents, seeded procedural floors, and a healing/weapon economy that makes
fights actually threatening. Current state: bots win 100% of runs at every corruption level and
fights last ~3 turns. Target after v3: a competent bot wins roughly 35–55% at corruption 0,
normal fights last 4–6 turns, elites 6–9, bosses 8–12.

The type contract lives in `src/types/game.ts` (already updated). Everything below explains
the semantics behind those types. When this document and the code disagree, this document wins;
if you must deviate, write the reason in your final report.

Language: code, identifiers and comments in English; all player-facing strings in Spanish
(matching the existing game).

---

## 0. Principles

1. **One rule, one place.** Damage, healing, HP sacrifice, statuses, targeting and combat end
   are resolved by a single pipeline in `CombatEngine`. Cards, weapons and enemy intents all go
   through it. No behaviour keyed by `baseId` strings — use data fields
   (`hits`, `conditionalBonus`, `healOnKill`, `customEffectId`, …).
2. **Deterministic given a seed.** All gameplay randomness goes through `Rng`
   (`src/engine/rng.ts`). Never call `Math.random()` in engine, data generators or context.
   Presentation randomness (particles) may stay on `Math.random`.
3. **Text = data.** Descriptions must state exactly what the engine does. If a number is in the
   description it must equal the field that produces it.
4. **Legibility over cleverness.** Every threat must be visible before it lands: intents show
   damage × hits, pierce, statuses, summons and phase changes.

---

## 1. Combat rules

### 1.1 Turn structure

```
COMBAT START
  – apply combat-start passives (class passive, implants, talents)
  – player shield = class startingShield (+START_SHIELD passives). NOT cleared on turn 1.
  – each enemy gets its first intent (phase 0, index 0)
PLAYER TURN (round r)
  1. if r > 1: player shield → 0 (or retained % with SHIELD_RETENTION talent)
  2. player debuff decay: WEAK −1, VULNERABLE −1 (min 0)
  3. energy = maxEnergy (+FOCUS stacks, FOCUS → 0) (+LOW_HP_ENERGY if HP < 50%)
  4. weapon.currentCooldown −1 (min 0)
  5. REGENERATION: heal stacks, then stacks −1
  6. BURN on player: take stacks as HP-sacrifice-style damage (bypasses shield, not cloak
     consumption), then stacks −1
  7. CORROSION on player: take stacks as normal damage (hits shield first), then stacks −1
  8. draw 4 cards (+1 Cyber-Operative passive on turn 1; +DRAW_UP talent), hand limit 7
  9. Void Stalker passive: if HP < 50% → +6 shield
  10. player acts: playCard(cardId, targetId?), useWeapon(targetId?), selectTarget(id), endTurn()
END OF PLAYER TURN
  – UNSPENT_ENERGY_SHIELD talent: +value shield per unspent energy
  – malware-in-hand penalties (MALWARE_GLITCH: −2 HP each; MALWARE_OVERHEAT: +2 BURN each)
  – discard hand except RETAIN cards
ENEMY PHASE
  for each living enemy, in array order (summons added this phase act next round):
    a. enemy.shield → 0
    b. if STUN > 0: STUN −1, skip action, log "aturdido"
    c. resolve currentIntent (see 1.4)
    d. if the player died → combat ends immediately (no further enemies act)
  after all acted, for each living enemy:
    e. BURN: pierce damage = stacks, then −1
    f. CORROSION: normal damage = stacks (shield first), then −1
    g. WEAK −1, VULNERABLE −1
    h. phase check (1.5), then advance intentIndex and set currentIntent
  round += 1 → PLAYER TURN
```

Combat ends the moment `playerHp <= 0` (DEFEAT) or all enemies are dead (VICTORY). The
terminal event is emitted exactly once; later calls are no-ops. `onStateChange` may still be
called for rendering, but `result` never changes after it is set.

### 1.2 Targeting

- `CombatState.enemies` holds **living** enemies only, in spawn order. Dead enemies move to
  `CombatState.defeatedEnemies`.
- `CombatState.selectedTargetId` is an enemy `instanceId`. It auto-selects the first living
  enemy when null or when the current target dies.
- `target: 'ENEMY'` cards and the weapon act on `targetId ?? selectedTargetId`.
- `target: 'ALL_ENEMIES'` cards resolve damage, hits and `statusesApplied` **per living enemy**
  (each enemy has its own cloak / shield / vulnerable interactions).
- `target: 'SELF'` cards ignore targets; their `statusesApplied` (if any) hit the selected
  target (this is how existing cards like `SMOKE_GRENADE` work — do not break them).

### 1.3 Damage pipeline (player → enemy)

For a card with `damage` and `hits` (default 1), for each hit:

```
dmg = card.damage
+ conditionalBonus.bonusDamage           (if condition holds)      [first hit and all hits]
× conditionalBonus.multiplier            (if condition holds)
+ OVERCLOCK stacks                        (first hit only; stacks → 0)
+ VULNERABLE_BONUS_DAMAGE talent          (if target VULNERABLE)
+ comboBonus.damage                       (if COMBO keyword and cardsPlayedThisTurn > 0 before this card)
× 1.25 if target VULNERABLE
× 1.5  if target SHOCK (1.75 with BOOST_EMP implant)       — SHOCK −1 once per card, not per hit
× 0.75 if player WEAK
× 2    if EXECUTE keyword and target hp < executeThreshold (default 0.3; 0.5 with EXECUTE_THRESHOLD_UP)
round to nearest integer, min 0
→ applyDamageToEnemy(target, dmg, { pierce })
```

`applyDamageToEnemy` (shared by cards, weapon, DoTs and thorns):

1. If target CLOAK > 0 and the damage is a *hit* (not a DoT): CLOAK −1, damage evaded, return 0.
2. If not pierce: subtract from shield first. If the shield is broken by this hit (shield was
   > 0 and reaches 0 **or below**), fire "shield break" triggers (Exo passive: +4 BURN on target).
3. Remaining damage reduces HP (min 0). Return HP damage dealt.
4. If HP reached 0 → the enemy dies now: move to `defeatedEnemies`, run on-kill effects
   (`healOnKill`, KILL_HEAL_ENERGY implant +8 HP, KILL_CLOAK talent, CORROSION_SPREAD talent),
   re-select target if needed, check victory.
5. After damage (if still alive) → phase check (1.5).

Conditions for `conditionalBonus`:
`TARGET_SHIELDED` (shield > 0 before this hit), `TARGET_BURNING` (BURN > 0), `TARGET_CORRODED`,
`TARGET_SHOCKED`, `TARGET_LOW_HP` (hp < threshold·maxHp, default 0.5),
`SELF_LOW_HP` (player hp < threshold·maxHp, default 0.5).

SIPHON: after all hits, heal `round(totalHpDamage × 0.3)` (0.5 with SIPHON_AMPLIFY), min 1 if
totalHpDamage > 0. `VOID_CORE_SIPHON` implant adds a flat +2 only when totalHpDamage > 0.

PIERCE: ignores shield (still evaded by cloak). PIERCE_APPLY_WEAK talent: each pierce hit that
deals HP damage applies 1 WEAK.

Multi-hit + overclock: overclock is added to the first hit only. Multi-hit + cloak: cloak eats
one hit. `SHRAPNEL_BURST` becomes `damage: 4, hits: 2` (no special case).

### 1.4 Enemy intents (enemy → player)

```
ATTACK : value per hit, hits (default 1), optional statusType/statusValue applied to player after
         the hits (even if all hits were evaded — debuffs are "gas", they are blocked only by
         FIREWALL immunity). pierce: true ignores player shield.
         per hit: dmg = value; × 0.75 if enemy WEAK; + OVERCLOCK (first hit only, stacks → 0);
         × 1.25 if player SHOCK (consumed once per ATTACK action, not per hit);
         then applyDamageToPlayer(dmg, { pierce }) which handles CLOAK (one hit per stack),
         VULNERABLE ×1.25, shield, THORNS (attacker takes THORNS damage per connecting hit,
         pierce), REACTIVE_ARMOR implant (+5 shield on HP damage), HP_DAMAGE_OVERCLOCK talent,
         EMERGENCY_CLOAK implant (once per combat at ≤30% HP or lethal → survive at 1 HP,
         +1 CLOAK, +12 shield).
DEFEND : +value shield to self (+ all living allies if buffAllies)
BUFF   : +statusValue of statusType to self (+ allies if buffAllies). value is ignored.
CHARGE : same as BUFF (kept for data readability; typically OVERCLOCK)
DEBUFF : apply statusType/statusValue to player (subject to FIREWALL immunity)
HEAL   : +value HP to self (+ allies if buffAllies), capped at maxHp
SUMMON : spawn `summonId` (createEnemyInstance) if living enemies < 3; otherwise the enemy
         gains 6 shield instead (log it). Summons have isSummon = true, give 0 rewards, and act
         from the next enemy phase.
STUN   : apply STUN statusValue to the player? — NOT USED on the player in v3. Reserved.
MALWARE: add `statusValue` copies of the card `summonId ?? 'MALWARE_GLITCH'` to the player's
         discard pile.
```

Player-side statuses: `applyStatusToPlayer` respects `debuffImmunity` charges (FIREWALL):
one charge blocks one negative application (WEAK, VULNERABLE, CORROSION, SHOCK, BURN, STUN).

### 1.5 Phases

`Enemy.phases` (optional) is an ordered list. `phases[0].hpThreshold` is 1 and its
`intentSequence` is the opening sequence. After any damage, while
`currentPhase + 1 < phases.length` and `hp <= phases[currentPhase+1].hpThreshold × maxHp`:
`currentPhase++`, `intentSequence = phase.intentSequence`, `intentIndex = 0`,
`currentIntent = intentSequence[0]`, apply `onEnterShield` / `onEnterStatuses`, log
`onEnterLog`. Phases only move forward. The UI shows the phase name for bosses/elites.

### 1.6 Weapon

- `useWeapon(targetId?)` costs `energyCost`, requires `currentCooldown === 0`.
- After use: `currentCooldown = cooldown + 1`; it decrements at the start of each player turn.
  So `cooldown: 1` = usable every other turn, `cooldown: 0` = every turn, `cooldown: 2` = every
  third turn. (This is the fix for the old "cooldown 1 = every turn" bug.)
- WEAPON_COOLDOWN_DOWN talent reduces `cooldown` by value (min 0). WEAPON_POWER_UP adds value
  to `damage` and to `shield` (whichever the weapon has). Meta upgrade WEAPON_OVERCLOCK is
  applied by GameContext on the class weapon at run start (already the case).
- Weapon damage goes through the same pipeline as a 1-hit attack card (overclock, vulnerable,
  shock, weak). `weapon.pierce` and `weapon.heal` are data fields (no id special-cases).

### 1.7 Statuses (all numeric stacks)

| Status | On enemy | On player |
|---|---|---|
| BURN | end of enemy phase: pierce damage = stacks, −1 | start of player turn: HP damage (bypasses shield), −1 |
| CORROSION | end of enemy phase: normal damage = stacks, −1 | start of player turn: normal damage, −1 |
| SHOCK | player hits ×1.5 (×1.75 BOOST_EMP); −1 per attacking card/weapon | enemy attack ×1.25; −1 per enemy ATTACK action |
| VULNERABLE | takes ×1.25; −1 per round | takes ×1.25; −1 per round |
| WEAK | deals ×0.75; −1 per round | deals ×0.75; −1 per round |
| CLOAK | evades one hit per stack | evades one hit per stack |
| OVERCLOCK | + to next attack (first hit), then 0 | same |
| FOCUS | — | +1 energy next turn per stack, then 0 |
| REGENERATION | (unused) | heal stacks at turn start, then −1 |
| STUN | skips its next action per stack; **bosses are immune** (log "inmune") | reserved |
| THORNS | — | each connecting enemy hit deals THORNS pierce damage to the attacker; lasts the combat |

### 1.8 Keywords

RETAIN, PURGE (exhaust), PIERCE, SIPHON, EXECUTE as above. **COMBO**: if
`cardsPlayedThisTurn > 0` before this card, apply `comboBonus` (`damage` added to each hit,
`shield`, `draw`). OVERCHARGE and SURGE remain declared but unused in v3 (do not implement).

### 1.9 Custom effects (`customEffectId`)

`GLITCH_CASCADE` (double target CORROSION and SHOCK as they are *before* this card's hit),
`SYSTEM_PURGE` (remove one negative status from the player, priority CORROSION, BURN, SHOCK,
WEAK, VULNERABLE, STUN), `FIREWALL` (+1 debuff immunity charge), `SCRAP_MAGNET`
(+12 `creditsGained`), `FIREWALL_BURST` (its `drawCards` only if the player owns ≥1 implant).
Anything else must be expressed with data fields.

### 1.10 Passives = implants + talents

`CombatEngine` receives `implants: CyberwareImplant[]` and `talents: Talent[]`. Helper
`hasPassive(effectId)` / `passiveValue(effectId)` check both lists (talent values stack if
`stackable`). Existing implant effect ids stay: START_SHIELD, FIRST_ATTACK_DISCOUNT,
BURN_TO_SHIELD, BOOST_EMP, KILL_HEAL_ENERGY, DAMAGE_TO_SHIELD, SIPHON_BONUS, BONUS_CREDITS
(context), EMERGENCY_CLOAK, STARTING_ENERGY. **MAX_HP_BOOST is no longer a combat effect**:
GameContext applies +18 max HP and +18 HP once when the implant is acquired.

Class passives (unchanged in spirit, now exact):
- Cyber-Operativo: +1 CLOAK at combat start; +1 card on turn 1.
- Exo-Dreadnought: when a hit of yours breaks an enemy shield → +4 BURN on that enemy; when you
  take HP damage from an enemy attack → +2 BURN on the attacker.
- Nano-Mancer: each PROTOCOL or DEPLOYABLE card you play applies 1 CORROSION to the selected
  target.
- Acechador del Vacío: while HP < 50%: +3 shield at turn start and your attacks heal +1 per
  card that dealt HP damage.

Talent effect semantics (values are the defaults in `data/talents.ts`):

| effectId | class | semantics |
|---|---|---|
| MAX_ENERGY_UP (1) | any | maxEnergy +1 |
| DRAW_UP (1) | any | draw +1 each turn |
| MAX_HP_UP (10) | any | +10 max HP and +10 HP when chosen (GameContext; stackable) |
| WEAPON_COOLDOWN_DOWN (1) | any | weapon cooldown −1 (min 0) |
| WEAPON_POWER_UP (3) | any | weapon damage/shield +3 |
| FIRST_CARD_DISCOUNT | any | the first card each turn costs 1 less (min 0) |
| SHIELD_RETENTION (50) | any | keep 50% (rounded down) of shield at turn start instead of 0 |
| START_SHIELD (8) | any | +8 shield at combat start (same id as the implant effect) |
| UNSPENT_ENERGY_SHIELD (3) | any | at end of turn +3 shield per unspent energy |
| EVADE_DRAW (1) | Cyber | when CLOAK evades a hit, draw 1 |
| PIERCE_APPLY_WEAK (1) | Cyber | pierce hits that deal HP damage apply 1 WEAK |
| VULNERABLE_BONUS_DAMAGE (3) | Cyber | +3 damage per hit vs VULNERABLE targets |
| KILL_CLOAK (1) | Cyber | on kill +1 CLOAK |
| EXECUTE_THRESHOLD_UP | Cyber | EXECUTE threshold becomes 0.5 |
| BURN_AMPLIFY (1) | Exo | BURN you apply +1 per application (cards, weapon, passive) |
| SHIELDED_THORNS (3) | Exo | while your shield > 0, THORNS 3 applies (attacker takes 3 per connecting hit) |
| HP_DAMAGE_OVERCLOCK (4) | Exo | when you take HP damage from an attack, +4 OVERCLOCK |
| SHIELD_CARD_BONUS (3) | Exo | cards that grant shield grant +3 |
| CORROSION_AMPLIFY (1) | Nano | CORROSION you apply +1 per application |
| CORROSION_SPREAD | Nano | when an enemy dies, its remaining CORROSION moves to the next living enemy |
| REGEN_START (2) | Nano | start each combat with 2 REGENERATION |
| PROTOCOL_DRAW (1) | Nano | the first PROTOCOL/DEPLOYABLE card each turn draws 1 |
| SIPHON_AMPLIFY (0.2) | Void | SIPHON heals 50% instead of 30% |
| SACRIFICE_OVERCLOCK (3) | Void | when a card makes you pay HP, +3 OVERCLOCK |
| LOW_HP_ENERGY (1) | Void | +1 energy at turn start while HP < 50% |
| SACRIFICE_DISCOUNT (1) | Void | cards with `heal < 0` cost 1 less (min 0) |

---

## 2. Enemies and encounters

### 2.1 Data shape

`ENEMY_DATABASE: Record<string, EnemyTemplate>` where a template is an `Enemy` without
`instanceId`/`hp` state (see `EnemyTemplate` in types). `createEnemyInstance(id, instanceIndex)`
returns a fresh `Enemy` with `instanceId = `${id}#${instanceIndex}``, `hp = maxHp`,
`currentPhase = 0`, `intentSequence = phases?.[0].intentSequence ?? template.intentSequence`,
`currentIntent = intentSequence[0]`.

`ENCOUNTER_DATABASE: Record<string, EncounterDefinition>`; `instantiateEncounter(encounterId,
corruptionLevel, rng): Enemy[]` applies corruption scaling and gives each enemy a unique
instanceIndex. Scaling (each HP rule is computed from the template value, never stacked):
levels 1–2 attack ×1.15, levels 3–4 ×1.25, level 5 ×1.32; level ≥3 every enemy +15% max HP;
level ≥4 elites use +25% max HP instead of the +15%; at level 5 elites also start with
OVERCLOCK 5 and the final boss uses base HP +50 instead of the +15%, plus +25 shield. `getEncounterRewards(encounterId)` sums credits/xp of the
listed enemies (summons give nothing).

### 2.2 Design targets

Player reference: 70–82 HP, 3 energy, 4 cards/turn, weapon every other turn (~5–8 dmg or 7
shield), attack cards ≈ 6–8 dmg per energy, shield cards ≈ 6–9 per energy. Realistic player
output ≈ 15–20 damage/turn all-in, or ≈ 7 dmg + 10 shield balanced.

Balance pass 2026-09-02 (simulator-tuned): the numbers below are the shipped values. Normal
encounters run 25–35% more HP than the first v3 draft so fights last 4+ turns instead of 3, and
sectors 2–3 carry the pressure because a run that clears every node arrives over-levelled.

| Sector | Normal encounter (total HP / incoming dmg per round) | Elite | Boss |
|---|---|---|---|
| 1 Tártaro | 50–88 HP / 7–14 | 96 HP, 12 shield, 9–15/round, phase at 50% | NEXUS-9 124 HP + 18 shield, 2 phases, summons 2 NEXUS_SENTRY (20 HP) at ≤60% |
| 2 Nova | 92–142 HP / 12–18 | 165 HP, 14 shield, 11–24/round | Malakor 205 HP + 22 shield + 2 MALAKOR_GUARD (28 HP, 4×2); round-1 burst 28; rage phase at 50% |
| 3 Dyson | 118–186 HP / 15–24 | 215 HP, 25 shield, 14–27/round | Singularity 375 HP + 30 shield, 3 phases, telegraphed 35-dmg pierce collapse |

Encounter shapes per sector: at least 6 NORMAL encounters mixing 1 strong / 2 medium / 3 weak
enemies, 1–2 ELITE, 1 BOSS. Every enemy must have a distinct **role** the player can read:
striker (single big hit), swarm (multi-hit 3×3), tank (defend + counter), support (heals or
buffs allies — kill first), controller (debuffs, cloak), summoner. Reuse the good existing
ids (SECURITY_DRONE, SCAVENGER_RAIDER, CORRUPTED_CYBORG, SENTINEL_MECH, OVERSEER_NEXUS,
WAR_CHIMERA, SYNTH_ASSASSIN, WARLORD_MALAKOR, STELLAR_COLOSSUS, SINGULARITY_CORE) — rebalance
them — and add ≥ 4 new enemies per sector. Sector 2/3 must not reuse sector-1 enemies at
sector-1 stats: create tier variants (e.g. `SECURITY_DRONE_MK2`) or new roles.

Enemy XP: S1 normal 18–30, elite 70, boss 150; S2 normal 30–45, elite 100, boss 220; S3
normal 45–60, elite 130, boss 300. Credits roughly as today. Boss escorts are worth less than
normal enemies of their sector (MALAKOR_GUARD 20 XP / 12 credits); summons (NEXUS_SENTRY)
give nothing, as they are never listed in an encounter.

Boss behaviours must be legible: phase names in Spanish, `onEnterLog` explaining the change,
and the collapse of the Singularity telegraphed as CHARGE ×2 → 35 pierce attack.

---

## 3. Map generation (`data/sectors.ts`)

`generateFloorChoices(sectorId, floor, rng): SectorNode[]` — seeded, varies per run.

| Floor | Nodes | Notes |
|---|---|---|
| 1 | 2 NORMAL combats (different encounters) | sweepable |
| 2 | 1 NORMAL combat + 1 EVENT (or MERCHANT 30%) | sweepable |
| 3 | 1 EVENT + 1 NORMAL combat, 25% a third node REST | sweepable |
| 4 | 1 ELITE + 1 EVENT | sweepable; elite grants implant choice |
| 5 | REST + MERCHANT | **exclusive group "F5"**: completing one locks the other |
| 6 | BOSS | |

Events are drawn from `STORY_EVENTS` without repeating within a sector; sector-flavoured ids
first (existing mapping), then others. Node `name`/`description` come from the encounter or
event. `enemyCount` is set for combat nodes. Corruption ≥ 2 adds a third NORMAL encounter on
floor 1 (optional loot pressure). All nodes start `isLocked: false`.

---

## 4. Rewards, XP, levels, talents

### 4.1 Card rewards (`data/rewards.ts`)

`generateCardRewards(rng, classId, tier: 'NORMAL'|'ELITE'|'BOSS', count = 3): Card[]`
Weights: same energy as `class.primaryEnergy` ×3, NEUTRAL ×1.5, other affinities ×0.35.
Rarity weights NORMAL 55/32/11/2, ELITE 30/40/25/5, BOSS 10/40/40/10
(COMMON/UNCOMMON/RARE/LEGENDARY). Distinct baseIds, no MALWARE.

`generateShopInventory(rng, classId, ownedImplantIds): ShopInventory` — 5 cards (affinity
weighted, at least one RARE+), 2 implants not owned. Generated once per merchant visit by
GameContext and persisted, so reloading does not reroll.

`generateImplantChoices(rng, ownedImplantIds, count = 2)` for elite/boss victories: the player
picks one (or none).

### 4.2 XP and levels

`XP_THRESHOLDS = [0, 70, 160, 280, 430, 610, 820, 1060, 1330, 1640]` — level n requires
`XP_THRESHOLDS[n-1]` total XP (level 1 at 0 XP, level 2 at 70…). Max level 10. XP comes from
encounter rewards on victory. Each level gained adds one pending level-up; after the REWARD
screen the game shows `LEVEL_UP` once per pending level, offering 3 talents from
`rollTalentChoices(rng, classId, level, ownedTalentIds)`:
pool = generic + class talents; tier 1 from level 2, tier 2 from level 4, tier 3 from level 6;
exclude owned unless `stackable`. Player must pick one (no skip).

### 4.3 Talent list (`data/talents.ts`)

Implement exactly the effect ids of section 1.10, ~26 talents: 9 generic, 4–5 per class,
each with tier, icon (lucide name), Spanish name + description.

---

## 5. Healing and economy changes

- REGENERATION decays (1.7). DEFENSE_DRONE 1 regen, FORTIFY_EXO 2 regen keep their values.
- Titanium implant: one-time +18 max HP at acquisition; no per-combat heal.
- Rest: heal 30% max HP **or** upgrade one card (unchanged choice). Med bay: 20 HP.
- Weapon cooldown fix (1.6) halves weapon output.
- Card upgrades keep the +1/+2 model but `upgradeCard` must use **explicit per-card upgrade
  deltas**: damage +3 per level (per hit for multi-hit), shield +3, heal +2, statuses +1,
  draw +1 (max 3), never multiplicative. Description regenerated from the data
  (`describeCard(card)` helper in `data/cards.ts` used for all generated text).
- Purge/upgrade/shop prices unchanged.

---

## 6. GameContext responsibilities (save schema v2)

- `startRun` creates `seed` (from `Date.now()` XOR random), stores it, derives
  `rng = createRng(hashSeed(seed, sectorId, floor))` for floor generation and
  `hashSeed(seed, sectorId, floor, nodeId)` for combat / rewards / shop.
- `selectNode` for combat nodes: `instantiateEncounter` → `new CombatEngine({...})`.
- Victory: credits/XP from `getEncounterRewards` (+ `creditsGained` from combat, ×1.4 with
  BONUS_CREDITS), card rewards by tier, implant choices for ELITE/BOSS, level-up detection.
- Flow: COMBAT → REWARD → (LEVEL_UP ×n) → map/advance. Events/rest/shop unchanged except the
  exclusive-group locking and persisted shop inventory.
- Exclusive groups: completing a node locks siblings with the same `exclusiveGroup`
  (`isLocked = true`). A floor is "done" when every node is completed or locked.
- Save key `voidcaster_saved_run_v2`; `version: 2`. Old v1 saves are removed on load.
- Meta upgrades unchanged. Titanium / MAX_HP_UP applied in context when acquired.
- Stats: add `xpEarned`, `highestLevel`.

---

## 7. UI requirements

- **CombatScreen**: enemies rendered in a horizontal row (1–3), each an `EnemyView` with
  `isTargeted` ring, tap to select target, intent pill showing icon + `value×hits`
  (e.g. `⚔ 6×3`), pierce/status/summon glyphs, and predicted damage from
  `combatEngine.getIntentPreview(enemy)` (single source of truth). Phase name for elites/bosses.
  ALL_ENEMIES cards show an "ÁREA" tag. Victory modal lists defeated enemies and XP/credits.
  Everything must fit a 390×844 viewport with three enemies without vertical scrolling of the
  enemy row.
- **LevelUpModal** (screen `LEVEL_UP`): title "NIVEL {n} ALCANZADO", 3 talent cards, one
  must be chosen.
- **SectorMapView**: XP bar + level in the header, node cards show enemy count and "RUTA
  CERRADA" state for locked nodes, exclusive floors show a hint ("Elegir uno cierra el otro").
- **RewardModal**: implant choice (2) when present; skip allowed.
- **CyberForgeModal**: uses persisted `shopInventory` from context (no local rerolls).
- **ImplantsModal**: adds a "Talentos" section.
- Glossary: add STUN, THORNS, COMBO entries; fix EXECUTE (×2 below 30%), SIPHON (40%).

---

## 8. Testing and acceptance

Scripts run with `node scripts/run-ts.cjs <file.ts>` (esbuild bundle, headless stubs).

- `scripts/engine-tests.ts` (owner: CORE): assertions for multi-enemy targeting, ALL_ENEMIES,
  multi-hit vs cloak (2×4 vs 1 cloak = 4 damage), pierce, summons cap (3), phase transition,
  weapon cooldown (use turn 1 → unavailable turn 2 → available turn 3), regen decay, every
  talent effect id, STUN/THORNS, EXECUTE threshold, COMBO, conditional bonuses, SIPHON maths,
  terminal result emitted once, and seeded determinism (same seed → same log).
- `scripts/validate-content.ts` (owner: DATA): every encounter enemy id exists; every
  talent/custom effect id is in the allowed union; each sector has ≥ 6 NORMAL, ≥ 1 ELITE,
  1 BOSS encounters; boss phases thresholds descending; card descriptions contain the card's
  damage/shield numbers; no `Math.random` in `src/data`, `src/engine` (grep).
- `scripts/simulate.ts` (later phase): seeded full-run simulator with a tactical bot.
- `npm run typecheck` must pass at the end of integration; `npm run build` must succeed.

---

## 9. File ownership (parallel work)

| Agent | Owns (may edit) | Must not edit |
|---|---|---|
| CORE | `src/engine/CombatEngine.ts`, `src/engine/GameContext.tsx`, `scripts/engine-tests.ts`, `src/types/game.ts` (additive only, report changes) | `src/data/*`, `src/components/*` |
| DATA | `src/data/*` (cards, enemies, encounters, sectors, talents, rewards, glossary, classes, weapons, implants, events), `scripts/validate-content.ts` | `src/engine/*`, `src/components/*` |
| UI | `src/components/*`, `src/App.tsx`, `src/index.css`, `index.html` | `src/engine/*`, `src/data/*` |

Shared, already written by the coordinator: `src/types/game.ts`, `src/engine/rng.ts`,
`scripts/run-ts.cjs`, `package.json` scripts. If you need a change in a file you do not own,
write the exact request in your final report instead of editing it.
