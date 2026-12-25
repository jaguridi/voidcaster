// ============================================================================
// VOIDCASTER v4 — content validator (SPEC-v3 §8 and SPEC-v4 §8, owner: DATA).
// Run with:  node scripts/run-ts.cjs scripts/validate-content.ts
// Exits 1 if any check fails.
// ============================================================================

import * as fs from 'node:fs';
import * as path from 'node:path';

import {
  CORRUPTION_ATTACK, CORRUPTION_ELITE_HEALTH, CORRUPTION_EXTRA_FIGHT_LEVEL, CORRUPTION_FINAL_BOSS, CORRUPTION_HEALTH, CORRUPTION_LEVELS,
  CORRUPTION_MALWARE_LEVEL
} from '../src/data/corruption';
import { CARD_DATABASE, createCardInstance, describeCard, upgradeCard } from '../src/data/cards';
import { ENEMY_DATABASE, createEnemyInstance } from '../src/data/enemies';
import {
  ENCOUNTER_DATABASE,
  getEncounter,
  getEncounterRewards,
  getEncountersForSector,
  instantiateEncounter,
  resolveEncounterVariant
} from '../src/data/encounters';
import { EXPANSION_SECTORS, SECTORS, eventSlots, generateFloorChoices } from '../src/data/sectors';
import { STORIES, inPool, isFinalEncounter, nextSectorId, storyOfSector } from '../src/data/stories';
import { SUBCLASSES, resolveClass, subclassesOf } from '../src/data/subclasses';
import { META_UPGRADES_DATABASE, labBonuses, labProgress, upgradeCost } from '../src/data/metaUpgrades';
import { hostilityOf, standardHealth } from '../src/data/hostility';
import { PROLOGUE_SECTOR_ID } from '../src/data/prologue';
import { TALENTS, XP_THRESHOLDS, MAX_LEVEL, getLevelForXp, rollTalentChoices } from '../src/data/talents';
import { generateCardRewards, generateImplantChoices, generateShopInventory } from '../src/data/rewards';
import { CHARACTER_CLASSES } from '../src/data/classes';
import { STORY_EVENTS } from '../src/data/events';
import { IMPLANTS_DATABASE } from '../src/data/implants';
import { GLOSSARY } from '../src/data/glossary';
import { WEAPONS } from '../src/data/weapons';
import {
  ENCHANTMENTS,
  ENCHANTMENT_IDS,
  applyEnchantment,
  canEnchant,
  rollEnchantmentOffers,
  transformCard
} from '../src/data/enchantments';
import {
  CHAIN_EVENTS,
  STORY_FLAG_KEYS,
  flagConditionHolds,
  getEpilogue,
  pickChainEventId
} from '../src/data/story';
import { createRng, hashSeed } from '../src/engine/rng';
import {
  Card,
  EnchantmentId,
  EnemyTemplate,
  StoryEvent,
  StoryFlags,
  StoryOutcome
} from '../src/types/game';

// ----------------------------------------------------------------------------
// Allowed effect id unions (kept explicit so a typo in data is caught here and
// not three screens deep in the engine).
// ----------------------------------------------------------------------------

const TALENT_EFFECT_IDS = [
  'MAX_ENERGY_UP',
  'DRAW_UP',
  'MAX_HP_UP',
  'WEAPON_COOLDOWN_DOWN',
  'WEAPON_POWER_UP',
  'FIRST_CARD_DISCOUNT',
  'SHIELD_RETENTION',
  'START_SHIELD',
  'UNSPENT_ENERGY_SHIELD',
  'EVADE_DRAW',
  'PIERCE_APPLY_WEAK',
  'VULNERABLE_BONUS_DAMAGE',
  'KILL_CLOAK',
  'EXECUTE_THRESHOLD_UP',
  'BURN_AMPLIFY',
  'SHIELDED_THORNS',
  'HP_DAMAGE_OVERCLOCK',
  'SHIELD_CARD_BONUS',
  'CORROSION_AMPLIFY',
  'CORROSION_SPREAD',
  'REGEN_START',
  'PROTOCOL_DRAW',
  'SIPHON_AMPLIFY',
  'SACRIFICE_OVERCLOCK',
  'LOW_HP_ENERGY',
  'SACRIFICE_DISCOUNT',
  'PRESSURE_AMPLIFY',
  'IMPLOSION_AREA',
  'ECHO_DRAW',
  'ECHO_POWER'
];

const CUSTOM_EFFECT_IDS = [
  'GLITCH_CASCADE',
  'SYSTEM_PURGE',
  'FIREWALL',
  'SCRAP_MAGNET',
  'FIREWALL_BURST',
  'IMPLODE',
  'TRANSFER_PRESSURE',
  'REWIND',
  'RECALL'
];

const CLASS_IDS = CHARACTER_CLASSES.map(c => c.id);

// ----------------------------------------------------------------------------
// Harness
// ----------------------------------------------------------------------------

let failed = 0;
let passed = 0;

function check(name: string, run: () => string[]): void {
  let errors: string[] = [];
  try {
    errors = run();
  } catch (error) {
    errors = [`excepción: ${(error as Error).message}`];
  }
  if (errors.length === 0) {
    passed++;
    console.log(`  ok   ${name}`);
  } else {
    failed++;
    console.log(`  FAIL ${name}`);
    for (const error of errors.slice(0, 12)) console.log(`         - ${error}`);
    if (errors.length > 12) console.log(`         - ...and ${errors.length - 12} more`);
  }
}

function projectRoot(): string {
  let dir = process.cwd();
  for (let i = 0; i < 6; i++) {
    if (fs.existsSync(path.join(dir, 'src', 'data'))) return dir;
    dir = path.dirname(dir);
  }
  return process.cwd();
}

const ROOT = projectRoot();
const ALL_CARDS: Card[] = Object.keys(CARD_DATABASE).map(id => CARD_DATABASE[id]);
const ALL_ENEMIES: EnemyTemplate[] = Object.keys(ENEMY_DATABASE).map(id => ENEMY_DATABASE[id]);
const ALL_ENCOUNTERS = Object.keys(ENCOUNTER_DATABASE).map(id => ENCOUNTER_DATABASE[id]);
const ALL_EVENTS: StoryEvent[] = Object.keys(STORY_EVENTS).map(id => STORY_EVENTS[id]);
const ALL_IMPLANTS = Object.keys(IMPLANTS_DATABASE).map(id => IMPLANTS_DATABASE[id]);
const ALL_SECTORS = [...SECTORS, ...EXPANSION_SECTORS];

console.log('VOIDCASTER v4 — validación de contenido\n');

// ----------------------------------------------------------------------------
// 1. Encounters reference real enemies
// ----------------------------------------------------------------------------

check('every encounter enemy id exists', () => {
  const errors: string[] = [];
  for (const encounter of ALL_ENCOUNTERS) {
    if (encounter.enemyIds.length < 1 || encounter.enemyIds.length > 3) {
      errors.push(`${encounter.id}: ${encounter.enemyIds.length} enemigos (debe ser 1..3)`);
    }
    for (const enemyId of encounter.enemyIds) {
      if (!ENEMY_DATABASE[enemyId]) errors.push(`${encounter.id}: enemigo desconocido "${enemyId}"`);
    }
  }
  return errors;
});

// The engine only ticks these on the player: on an enemy they would be a badge
// that promises something and does nothing.
check('no enemy carries a player-only status', () => {
  const playerOnly = ['THORNS', 'REGENERATION', 'FOCUS'];
  const errors: string[] = [];
  for (const enemy of ALL_ENEMIES) {
    const own = [
      ...Object.keys(enemy.statuses),
      ...(enemy.phases || []).flatMap(p => (p.onEnterStatuses || []).map(s => s.type as string)),
      ...[enemy.intentSequence, ...(enemy.phases || []).map(p => p.intentSequence)]
        .flat()
        .filter(i => i.type === 'BUFF')
        .map(i => String(i.statusType))
    ];
    for (const status of own) if (playerOnly.includes(status)) errors.push(`${enemy.id}: ${status}`);
  }
  return errors;
});

check('every SUMMON intent references a real enemy', () => {
  const errors: string[] = [];
  for (const enemy of ALL_ENEMIES) {
    const sequences = [enemy.intentSequence, ...(enemy.phases || []).map(p => p.intentSequence)];
    for (const sequence of sequences) {
      for (const intent of sequence) {
        if (intent.type === 'SUMMON' && (!intent.summonId || !ENEMY_DATABASE[intent.summonId])) {
          errors.push(`${enemy.id}: SUMMON desconocido "${intent.summonId}"`);
        }
        if (intent.type === 'MALWARE' && intent.summonId && !CARD_DATABASE[intent.summonId]) {
          errors.push(`${enemy.id}: MALWARE con carta desconocida "${intent.summonId}"`);
        }
      }
    }
  }
  return errors;
});

// ----------------------------------------------------------------------------
// 2. Effect id unions
// ----------------------------------------------------------------------------

check('every talent effectId is in the TalentEffectId union', () => {
  const errors: string[] = [];
  for (const id of Object.keys(TALENTS)) {
    const talent = TALENTS[id];
    if (TALENT_EFFECT_IDS.indexOf(talent.effectId) < 0) {
      errors.push(`${id}: effectId desconocido "${talent.effectId}"`);
    }
    if (talent.tier < 1 || talent.tier > 3) errors.push(`${id}: tier inválido ${talent.tier}`);
    if (talent.classId && CLASS_IDS.indexOf(talent.classId) < 0) {
      errors.push(`${id}: classId desconocido "${talent.classId}"`);
    }
    if (talent.stackable && talent.effectId !== 'MAX_HP_UP') {
      errors.push(`${id}: sólo MAX_HP_UP puede ser stackable`);
    }
  }
  return errors;
});

check('every card customEffectId is in the CustomEffectId union', () => {
  const errors: string[] = [];
  for (const card of ALL_CARDS) {
    if (card.customEffectId && CUSTOM_EFFECT_IDS.indexOf(card.customEffectId) < 0) {
      errors.push(`${card.baseId}: customEffectId desconocido "${card.customEffectId}"`);
    }
  }
  return errors;
});

// ----------------------------------------------------------------------------
// 3. Encounter shape per sector
// ----------------------------------------------------------------------------

check('each sector has >= 6 NORMAL, >= 2 ELITE and its bosses (2 in the original run, 1 in an expansion), the canonical one first', () => {
  const errors: string[] = [];
  for (const sector of ALL_SECTORS) {
    const normal = getEncountersForSector(sector.id, 'NORMAL').length;
    const elite = getEncountersForSector(sector.id, 'ELITE').length;
    const boss = getEncountersForSector(sector.id, 'BOSS');
    if (normal < 6) errors.push(`sector ${sector.id}: ${normal} encuentros NORMAL (mínimo 6)`);
    if (elite < 2) errors.push(`sector ${sector.id}: ${elite} encuentros ELITE (mínimo 2)`);
    const wanted = SECTORS.includes(sector) ? 2 : 1;
    if (boss.length !== wanted) errors.push(`sector ${sector.id}: ${boss.length} encuentros BOSS (deben ser ${wanted})`);
    if (boss.length > 0 && boss[0].enemyIds.indexOf(sector.bossId) < 0) {
      errors.push(`sector ${sector.id}: el encuentro BOSS no contiene ${sector.bossId}`);
    }
  }
  return errors;
});

check('every sector has at least 4 enemies of its own tier', () => {
  const errors: string[] = [];
  for (const sector of ALL_SECTORS) {
    const count = ALL_ENEMIES.filter(e => e.sectorTier === sector.id).length;
    if (count < 4) errors.push(`sector ${sector.id}: sólo ${count} enemigos con sectorTier ${sector.id}`);
  }
  return errors;
});

// ----------------------------------------------------------------------------
// 4. Phases
// ----------------------------------------------------------------------------

check('phase thresholds start at 1 and strictly descend', () => {
  const errors: string[] = [];
  for (const enemy of ALL_ENEMIES) {
    if (!enemy.phases) continue;
    if (enemy.phases.length < 2) errors.push(`${enemy.id}: phases con menos de 2 entradas`);
    if (enemy.phases[0].hpThreshold !== 1) {
      errors.push(`${enemy.id}: la fase 0 debe tener hpThreshold 1 (tiene ${enemy.phases[0].hpThreshold})`);
    }
    for (let i = 1; i < enemy.phases.length; i++) {
      const previous = enemy.phases[i - 1].hpThreshold;
      const current = enemy.phases[i].hpThreshold;
      if (!(current < previous)) {
        errors.push(`${enemy.id}: fase ${i} threshold ${current} no es menor que ${previous}`);
      }
      if (current <= 0 || current >= 1) errors.push(`${enemy.id}: fase ${i} threshold fuera de (0,1)`);
    }
    for (const phase of enemy.phases) {
      if (phase.intentSequence.length === 0) errors.push(`${enemy.id}: fase "${phase.name}" sin intents`);
      if (!phase.name) errors.push(`${enemy.id}: fase sin nombre`);
    }
    if (enemy.phases.length > 1 && !enemy.phases[1].onEnterLog) {
      errors.push(`${enemy.id}: la fase 1 no tiene onEnterLog`);
    }
  }
  return errors;
});

check('every enemy has quote, portrait, rewards and a non-empty intent sequence', () => {
  const errors: string[] = [];
  for (const enemy of ALL_ENEMIES) {
    if (!enemy.quote) errors.push(`${enemy.id}: sin quote`);
    if (!enemy.portrait) errors.push(`${enemy.id}: sin portrait`);
    const dock = enemy.sectorTier === PROLOGUE_SECTOR_ID;
    if (!enemy.rewards || (dock ? enemy.rewards.xp + enemy.rewards.credits !== 0 : enemy.rewards.xp <= 0)) errors.push(`${enemy.id}: rewards.xp inválido`);
    if (!enemy.intentSequence || enemy.intentSequence.length === 0) {
      errors.push(`${enemy.id}: intentSequence vacío`);
    }
    if (enemy.sectorTier !== PROLOGUE_SECTOR_ID && !ALL_SECTORS.some(x => x.id === enemy.sectorTier)) errors.push(`${enemy.id}: sectorTier inválido`);
  }
  return errors;
});

// ----------------------------------------------------------------------------
// 5 & 6. Card text is generated from card data
// ----------------------------------------------------------------------------

check('every card description contains its damage and shield numbers', () => {
  const errors: string[] = [];
  for (const card of ALL_CARDS) {
    if (card.damage && card.description.indexOf(String(card.damage)) < 0) {
      errors.push(`${card.baseId}: falta el daño ${card.damage} en "${card.description}"`);
    }
    if (card.shield && card.description.indexOf(String(card.shield)) < 0) {
      errors.push(`${card.baseId}: falta el escudo ${card.shield} en "${card.description}"`);
    }
  }
  return errors;
});

check("every card's description equals describeCard(card)", () => {
  const errors: string[] = [];
  for (const card of ALL_CARDS) {
    if (card.description !== describeCard(card)) {
      errors.push(`${card.baseId}: "${card.description}" != "${describeCard(card)}"`);
    }
    if (card.id !== card.baseId) errors.push(`${card.baseId}: id de catálogo distinto del baseId`);
  }
  return errors;
});

/** Each level adds 2 damage and 2 shield per point of energy; several hits share the damage. */
const upgradeDamage = (card: Card) => Math.max(1, Math.round((2 * Math.max(1, card.energyCost)) / Math.max(1, card.hits ?? 1)));
const upgradeShield = (card: Card) => 2 * Math.max(1, card.energyCost);

check('upgrades grow with the energy cost, so cheap cards never outclass rare ones', () => {
  const errors: string[] = [];
  const gain = (id: string) => (upgradeCard(createCardInstance(id)).damage ?? 0) - (CARD_DATABASE[id].damage ?? 0);
  for (const [id, want] of [['KINETIC_STRIKE', 2], ['HEAVY_BASH', 4], ['SEISMIC_SLAM', 6], ['SHRAPNEL_BURST', 1]] as const)
    if (gain(id) !== want) errors.push(`${id}: la mejora suma ${gain(id)}, esperado ${want}`);
  return errors;
});

check('upgradeCard is additive, caps at level 2 and keeps the instance id', () => {
  const errors: string[] = [];
  for (const card of ALL_CARDS) {
    if (card.type === 'MALWARE') continue;
    const instance = createCardInstance(card.baseId);
    const plus1 = upgradeCard(instance);
    const plus2 = upgradeCard(plus1);
    const plus3 = upgradeCard(plus2);

    if (plus1.id !== instance.id || plus2.id !== instance.id) {
      errors.push(`${card.baseId}: upgradeCard cambió el id de instancia`);
    }
    if (plus2.level !== 2 || plus3.level !== 2) errors.push(`${card.baseId}: el nivel no se limita a 2`);
    if (card.damage && plus2.damage !== card.damage + 2 * upgradeDamage(card)) {
      errors.push(`${card.baseId}: daño +2 esperado ${card.damage + 2 * upgradeDamage(card)}, obtenido ${plus2.damage}`);
    }
    if (card.shield && plus2.shield !== card.shield + 2 * upgradeShield(card)) {
      errors.push(`${card.baseId}: escudo +2 esperado ${card.shield + 2 * upgradeShield(card)}, obtenido ${plus2.shield}`);
    }
    if (plus2.description !== describeCard(plus2)) {
      errors.push(`${card.baseId}: la descripción de +2 no se regeneró`);
    }
    if (plus2.name.indexOf('+2') < 0) errors.push(`${card.baseId}: el nombre de +2 no lleva sufijo`);
  }
  return errors;
});

check('card instance ids are unique and deterministic (no Math.random)', () => {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < 200; i++) {
    const instance = createCardInstance('KINETIC_STRIKE');
    if (seen.has(instance.id)) errors.push(`id repetido ${instance.id}`);
    seen.add(instance.id);
    if (!/^KINETIC_STRIKE#\d+$/.test(instance.id)) errors.push(`formato inesperado ${instance.id}`);
  }
  return errors;
});

// ----------------------------------------------------------------------------
// 7. Starting decks
// ----------------------------------------------------------------------------

check('starting decks reference existing cards', () => {
  const errors: string[] = [];
  for (const characterClass of CHARACTER_CLASSES) {
    if (characterClass.startingDeck.length < 5) {
      errors.push(`${characterClass.id}: mazo inicial demasiado pequeño`);
    }
    for (const baseId of characterClass.startingDeck) {
      if (!CARD_DATABASE[baseId]) errors.push(`${characterClass.id}: carta inicial desconocida "${baseId}"`);
    }
    if (!characterClass.weapon) errors.push(`${characterClass.id}: sin arma`);
  }
  return errors;
});

// ----------------------------------------------------------------------------
// 7b. Expansions, specializations and the laboratory
// ----------------------------------------------------------------------------

check('stories chain real sectors and end in a real boss of their last one', () => {
  const errors: string[] = [];
  const seen = new Set<number>();
  for (const story of STORIES) {
    for (const [i, id] of story.sectors.entries()) {
      if (seen.has(id)) errors.push(`${story.id}: el sector ${id} está en dos historias`);
      seen.add(id);
      if (!ALL_SECTORS.some(x => x.id === id)) errors.push(`${story.id}: sector desconocido ${id}`);
      if (storyOfSector(id) !== story) errors.push(`${story.id}: storyOfSector(${id}) no coincide`);
      if (nextSectorId(id) !== (story.sectors[i + 1] ?? null)) errors.push(`${story.id}: nextSectorId(${id})`);
    }
    const last = story.sectors[story.sectors.length - 1];
    for (const boss of getEncountersForSector(last, 'BOSS')) if (!isFinalEncounter(boss.id)) errors.push(`${boss.id}: jefe del último sector que no termina la historia`);
    for (const id of story.finals) if (ENCOUNTER_DATABASE[id]?.sectorId !== last || ENCOUNTER_DATABASE[id]?.tier !== 'BOSS') errors.push(`${story.id}: final inválido ${id}`);
  }
  for (const x of ALL_SECTORS) if (!seen.has(x.id)) errors.push(`sector ${x.id}: sin historia`);
  return errors;
});

check('every class has two complete specializations, one per expansion, that keep its identity', () => {
  const errors: string[] = [];
  for (const base of CHARACTER_CLASSES) {
    const subs = subclassesOf(base.id);
    if (subs.length !== 2 || new Set(subs.map(x => x.expansion)).size !== 2) errors.push(`${base.id}: ${subs.length} subclases`);
  }
  for (const sub of SUBCLASSES) {
    const cls = resolveClass(sub.classId, sub.id);
    if (cls.id !== sub.classId || cls.subclass !== sub.id) errors.push(`${sub.id}: resolveClass pierde la clase o la subclase`);
    if (sub.startingDeck.length !== 7) errors.push(`${sub.id}: ${sub.startingDeck.length} cartas iniciales`);
    for (const id of sub.startingDeck) if (!CARD_DATABASE[id]) errors.push(`${sub.id}: carta desconocida ${id}`);
    if (!sub.startingDeck.some(id => CARD_DATABASE[id]?.expansion === sub.expansion)) errors.push(`${sub.id}: sin cartas propias`);
    if (!sub.weapon || sub.weapon.expansion !== sub.expansion) errors.push(`${sub.id}: arma de otra expansión`);
    if (sub.maxHp < 68 || sub.maxHp > 92) errors.push(`${sub.id}: ${sub.maxHp} HP`);
  }
  if (resolveClass('CYBER_OPERATIVE', 'DROWNED').subclass) errors.push('una clase acepta la subclase de otra');
  return errors;
});

check('expansion content never leaks into a run that does not carry it, and does appear in one that does', () => {
  const errors: string[] = [];
  const seen = { FOSA: 0, BUCLE: 0 };
  for (let seed = 1; seed <= 150; seed++) {
    for (const only of [[], ['FOSA'], ['BUCLE']] as Array<Array<'FOSA' | 'BUCLE'>>) {
      const rng = createRng(seed);
      const shop = generateShopInventory(rng.fork('shop'), 'NANO_MANCER', [], undefined, only);
      const found = [
        ...generateCardRewards(rng.fork('cards'), 'NANO_MANCER', 'ELITE', 3, only), ...shop.cards, ...shop.implants,
        ...(shop.weapon ? [shop.weapon] : []), ...generateImplantChoices(rng.fork('implants'), [], 3, only),
        ...rollTalentChoices(rng.fork('talents'), 'NANO_MANCER', 9, [], 3, only),
        transformCard(rng.fork('transform'), createCardInstance('KINETIC_STRIKE'), 'NANO_MANCER', only)
      ];
      for (const item of found) {
        if (!inPool(item, only)) errors.push(`${item.name} aparece en una partida [${only.join()}]`);
        if (item.expansion) seen[item.expansion]++;
      }
    }
  }
  for (const id of ['FOSA', 'BUCLE'] as const) if (!seen[id]) errors.push(`${id}: su contenido no aparece nunca`);
  return errors;
});

check('attacks that copy the player say so, with their number', () => {
  const errors: string[] = [];
  for (const enemy of ALL_ENEMIES) for (const intent of [enemy.intentSequence, ...(enemy.phases ?? []).map(p => p.intentSequence)].flat()) {
    if (!intent.perCard) continue;
    if (intent.type !== 'ATTACK' || !intent.description.includes(`+${intent.perCard} por cada carta`) || !intent.description.includes(`(${intent.value}`)) errors.push(`${enemy.id}: ${intent.description}`);
  }
  return errors;
});

check('every laboratory level is worth more than the one before and says its number', () => {
  const errors: string[] = [];
  for (const up of META_UPGRADES_DATABASE) {
    let previous = 0;
    for (let level = 1; level <= up.maxLevel; level++) {
      const value = labBonuses({ [up.id]: level })[up.id];
      if (!(value > previous)) errors.push(`${up.id}: el nivel ${level} vale ${value}`);
      if (level > 1 && upgradeCost(up, level - 1) <= upgradeCost(up, level - 2)) errors.push(`${up.id}: el nivel ${level} no cuesta más`);
      previous = value;
    }
    if (new Set(up.levels).size !== up.maxLevel) errors.push(`${up.id}: dos niveles dicen lo mismo`);
    if (labBonuses({ [up.id]: 99 })[up.id] !== previous) errors.push(`${up.id}: un nivel fuera de rango no se limita`);
  }
  if (Object.values(labBonuses()).some(v => v !== 0)) errors.push('un laboratorio vacío da algo');
  const full = Object.fromEntries(META_UPGRADES_DATABASE.map(u => [u.id, u.maxLevel]));
  if (labProgress() !== 0 || Math.abs(labProgress(full) - 1) > 1e-9) errors.push('labProgress no va de 0 a 1');
  return errors;
});

check('expansion epilogues answer to the choice made at the bottom of each story', () => {
  const errors: string[] = [];
  for (const [final, key, values] of [['s12_boss_listener', 'fosaMicrophone', ['cut', 'spoke']], ['s22_boss_first', 'bucleDock', ['warned', 'silent']]] as const) {
    const titles = [getEpilogue({}, final), ...values.map(v => getEpilogue({ [key]: v }, final))].map(e => e.title);
    if (new Set(titles).size !== 3) errors.push(`${final}: epílogos repetidos (${titles.join(', ')})`);
    if (titles.includes(getEpilogue({}).title)) errors.push(`${final}: usa el epílogo del juego original`);
  }
  return errors;
});

// ----------------------------------------------------------------------------
// 8. No Math.random in src/data or src/engine
// ----------------------------------------------------------------------------

check('src/data and src/engine contain no Math.random(', () => {
  const errors: string[] = [];
  // `src/engine/rng.ts` is the single sanctioned exception: `randomRunSeed()`
  // needs real entropy to seed a brand new run (SPEC §6).
  const allowList = [path.join('src', 'engine', 'rng.ts')];

  const walk = (dir: string): string[] => {
    if (!fs.existsSync(dir)) return [];
    const out: string[] = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...walk(full));
      else if (/\.tsx?$/.test(entry.name)) out.push(full);
    }
    return out;
  };

  const files = [...walk(path.join(ROOT, 'src', 'data')), ...walk(path.join(ROOT, 'src', 'engine'))];
  if (files.length === 0) errors.push('no se encontró ningún archivo que revisar');

  for (const file of files) {
    const relative = path.relative(ROOT, file);
    if (allowList.indexOf(relative) >= 0) continue;
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    lines.forEach((line, index) => {
      if (line.indexOf('Math.random(') >= 0) errors.push(`${relative}:${index + 1} usa Math.random(`);
    });
  }
  return errors;
});

// ----------------------------------------------------------------------------
// 9. Map generation
// ----------------------------------------------------------------------------

check('generateFloorChoices yields unique node ids and valid references', () => {
  const errors: string[] = [];
  const seeds = [1, 7, 42, 1337, 90210];

  for (const seed of seeds) {
    for (const sector of ALL_SECTORS) {
      for (let floor = 1; floor <= sector.totalFloors; floor++) {
        for (const corruption of [0, 2, 5]) {
          const rng = createRng(hashSeed(seed, sector.id, floor, corruption));
          const nodes = generateFloorChoices(sector.id, floor, rng, corruption);
          const label = `seed ${seed} s${sector.id} f${floor} c${corruption}`;

          if (nodes.length === 0) errors.push(`${label}: sin nodos`);
          const ids = new Set<string>();
          for (const node of nodes) {
            if (ids.has(node.id)) errors.push(`${label}: id de nodo repetido ${node.id}`);
            ids.add(node.id);
            if (node.isLocked || !node.isAvailable || node.isCompleted) {
              errors.push(`${label}: ${node.id} no arranca desbloqueado/disponible`);
            }
            if (node.floor !== floor) errors.push(`${label}: ${node.id} tiene floor ${node.floor}`);
            if (node.encounterId) {
              if (!ENCOUNTER_DATABASE[node.encounterId]) {
                errors.push(`${label}: encuentro desconocido ${node.encounterId}`);
              } else if (node.enemyCount !== ENCOUNTER_DATABASE[node.encounterId].enemyIds.length) {
                errors.push(`${label}: enemyCount incorrecto en ${node.id}`);
              }
            }
            if (node.eventId && !STORY_EVENTS[node.eventId]) {
              errors.push(`${label}: evento desconocido ${node.eventId}`);
            }
            if ((node.type === 'COMBAT' || node.type === 'ELITE' || node.type === 'BOSS') && !node.encounterId) {
              errors.push(`${label}: ${node.id} es de combate y no tiene encounterId`);
            }
            if (node.type === 'EVENT' && !node.eventId) errors.push(`${label}: ${node.id} sin eventId`);
          }

          if (floor === 1) {
            const expected = corruption >= 2 ? 3 : 2;
            if (nodes.length !== expected) errors.push(`${label}: ${nodes.length} nodos (esperados ${expected})`);
            const encounters = new Set(nodes.map(n => n.encounterId));
            if (encounters.size !== nodes.length) errors.push(`${label}: encuentros repetidos en la planta 1`);
          }
          if (floor === 4 && nodes.filter(n => n.type === 'ELITE').length !== 1) {
            errors.push(`${label}: la planta 4 debe tener exactamente 1 ELITE`);
          }
          if (floor === 5) {
            if (nodes.length !== 2) errors.push(`${label}: la planta 5 debe tener 2 nodos`);
            if (!nodes.every(n => n.exclusiveGroup === 'F5')) {
              errors.push(`${label}: la planta 5 no usa exclusiveGroup "F5"`);
            }
          }
          if (floor === 6 && (nodes.length !== 1 || nodes[0].type !== 'BOSS')) {
            errors.push(`${label}: la planta 6 debe ser un único nodo BOSS`);
          }
        }
      }
    }
  }
  return errors;
});

check('every ordinary event is reachable and its sectors match its slots', () => {
  const errors: string[] = [];
  const placed = new Set<string>();
  for (const sector of ALL_SECTORS) {
    for (const eventId of eventSlots(sector.id).flat()) {
      placed.add(eventId);
      const event = STORY_EVENTS[eventId];
      if (!event) errors.push(`sector ${sector.id}: evento desconocido ${eventId}`);
      else if (event.requires) errors.push(`${eventId}: es de cadena y está en el reparto ordinario`);
      else if (event.sectorIds && !event.sectorIds.includes(sector.id)) {
        errors.push(`${eventId}: no pertenece al sector ${sector.id}`);
      }
    }
  }
  for (const event of ALL_EVENTS) {
    if (event.sectorIds?.includes(PROLOGUE_SECTOR_ID)) {
      if (placed.has(event.id)) errors.push(`${event.id}: es del prólogo y está en el reparto ordinario`);
    } else if (!event.requires && !placed.has(event.id)) errors.push(`${event.id}: no aparece en ningún sector`);
  }
  return errors;
});

check('every text that quotes the siphon rate matches the engine', () => {
  const engine = fs.readFileSync(path.join(ROOT, 'src/engine/CombatEngine.ts'), 'utf8');
  const rate = Math.round(Number(/BASE_SIPHON_RATE = ([\d.]+)/.exec(engine)?.[1]) * 100);
  const texts = [ENCHANTMENTS.ENCH_SIPHON.description, ...ALL_CARDS.filter(c => c.keywords?.includes('SIPHON')).map(c => c.description)];
  return texts.filter(text => !text.includes(`${rate}%`)).map(text => `esperado ${rate}%: "${text}"`);
});

check('event options never kill by surprise and one is always free', () => {
  const errors: string[] = [];
  for (const event of ALL_EVENTS) {
    if (!event.options.some(o => !o.check && !o.requires)) errors.push(`${event.id}: ninguna opción sin requisitos`);
    for (const option of event.options) {
      const cost = Math.max(0, ...[option.successOutcome, option.failureOutcome].map(o => -(o?.hpDelta ?? 0)));
      const price = Math.max(0, ...[option.successOutcome, option.failureOutcome].map(o => -(o?.creditsDelta ?? 0)));
      const check = option.check;
      if (cost > 0 && !(check?.type === 'HP_MIN' && check.value > cost)) errors.push(`${event.id}/${option.id}: puede costar ${cost} HP sin exigirlos`);
      if (price > 0 && !(check?.type === 'CREDITS' && check.value >= price)) errors.push(`${event.id}/${option.id}: cobra ${price} créditos sin exigirlos`);
    }
  }
  return errors;
});

check('events do not repeat inside a sector', () => {
  const errors: string[] = [];
  for (const seed of [3, 11, 99, 20260902]) {
    for (const sector of ALL_SECTORS) {
      const used: string[] = [];
      for (let floor = 1; floor <= sector.totalFloors; floor++) {
        const rng = createRng(hashSeed(seed, sector.id, floor));
        for (const node of generateFloorChoices(sector.id, floor, rng, 0)) {
          if (node.eventId) used.push(node.eventId);
        }
      }
      const unique = new Set(used);
      if (unique.size !== used.length) {
        errors.push(`seed ${seed} sector ${sector.id}: eventos repetidos [${used.join(', ')}]`);
      }
    }
  }
  return errors;
});

check('generateFloorChoices is deterministic for a given seed', () => {
  const errors: string[] = [];
  for (const sector of ALL_SECTORS) {
    for (let floor = 1; floor <= sector.totalFloors; floor++) {
      const a = generateFloorChoices(sector.id, floor, createRng(hashSeed(555, sector.id, floor)), 0);
      const b = generateFloorChoices(sector.id, floor, createRng(hashSeed(555, sector.id, floor)), 0);
      if (JSON.stringify(a) !== JSON.stringify(b)) {
        errors.push(`s${sector.id} f${floor}: dos llamadas con la misma semilla difieren`);
      }
    }
  }
  return errors;
});

// ----------------------------------------------------------------------------
// 10. Talents
// ----------------------------------------------------------------------------

check('XP thresholds and levels match the spec', () => {
  const errors: string[] = [];
  const expected = [0, 70, 160, 280, 430, 610, 820, 1060, 1330, 1640];
  if (JSON.stringify(XP_THRESHOLDS) !== JSON.stringify(expected)) {
    errors.push(`XP_THRESHOLDS = ${JSON.stringify(XP_THRESHOLDS)}`);
  }
  if (MAX_LEVEL !== 10) errors.push(`MAX_LEVEL = ${MAX_LEVEL}`);
  if (getLevelForXp(0) !== 1) errors.push('getLevelForXp(0) != 1');
  if (getLevelForXp(69) !== 1) errors.push('getLevelForXp(69) != 1');
  if (getLevelForXp(70) !== 2) errors.push('getLevelForXp(70) != 2');
  if (getLevelForXp(1639) !== 9) errors.push('getLevelForXp(1639) != 9');
  if (getLevelForXp(99999) !== MAX_LEVEL) errors.push('getLevelForXp(99999) != MAX_LEVEL');
  return errors;
});

check('rollTalentChoices respects tiers, ownership and distinctness', () => {
  const errors: string[] = [];
  for (const classId of CLASS_IDS) {
    for (let level = 2; level <= MAX_LEVEL; level++) {
      const maxTier = level >= 6 ? 3 : level >= 4 ? 2 : 1;
      for (let seed = 0; seed < 40; seed++) {
        const rng = createRng(hashSeed(seed, classId, level));
        const pool = Object.keys(TALENTS).map(id => TALENTS[id]);
        const owned = rng.shuffle(pool).slice(0, 6).map(t => t.id);
        const choices = rollTalentChoices(createRng(hashSeed(seed, 'roll', level)), classId, level, owned);

        const ids = new Set(choices.map(c => c.id));
        if (ids.size !== choices.length) errors.push(`${classId} nivel ${level}: talentos repetidos`);
        if (choices.length === 0) errors.push(`${classId} nivel ${level}: sin opciones`);
        for (const talent of choices) {
          if (talent.tier > maxTier) errors.push(`${classId} nivel ${level}: tier ${talent.tier} demasiado alto`);
          if (talent.classId && talent.classId !== classId) {
            errors.push(`${classId} nivel ${level}: talento de otra clase ${talent.id}`);
          }
          if (owned.indexOf(talent.id) >= 0 && !talent.stackable) {
            errors.push(`${classId} nivel ${level}: repite el talento no acumulable ${talent.id}`);
          }
        }
      }
    }
  }
  return errors;
});

check('at least 3 talent options exist at every unlock level', () => {
  const errors: string[] = [];
  for (const classId of CLASS_IDS) {
    for (const level of [2, 4, 6]) {
      const choices = rollTalentChoices(createRng(hashSeed(classId, level)), classId, level, []);
      if (choices.length < 3) errors.push(`${classId} nivel ${level}: sólo ${choices.length} opciones`);
    }
  }
  return errors;
});

// ----------------------------------------------------------------------------
// 11. Rewards, shop and implants
// ----------------------------------------------------------------------------

check('generateCardRewards returns distinct baseIds and never MALWARE', () => {
  const errors: string[] = [];
  for (const classId of CLASS_IDS) {
    for (const tier of ['NORMAL', 'ELITE', 'BOSS'] as const) {
      for (let seed = 0; seed < 60; seed++) {
        const rewards = generateCardRewards(createRng(hashSeed(seed, classId, tier)), classId, tier);
        if (rewards.length !== 3) errors.push(`${classId}/${tier} semilla ${seed}: ${rewards.length} cartas`);
        const baseIds = new Set(rewards.map(c => c.baseId));
        if (baseIds.size !== rewards.length) errors.push(`${classId}/${tier} semilla ${seed}: baseIds repetidos`);
        const ids = new Set(rewards.map(c => c.id));
        if (ids.size !== rewards.length) errors.push(`${classId}/${tier} semilla ${seed}: ids de instancia repetidos`);
        for (const card of rewards) {
          if (card.type === 'MALWARE') errors.push(`${classId}/${tier} semilla ${seed}: MALWARE en recompensas`);
          if (!CARD_DATABASE[card.baseId]) errors.push(`${classId}/${tier}: baseId desconocido ${card.baseId}`);
        }
      }
    }
  }
  return errors;
});

check('generateShopInventory gives 5 cards with a RARE+ and 2 unowned implants', () => {
  const errors: string[] = [];
  for (const classId of CLASS_IDS) {
    for (let seed = 0; seed < 40; seed++) {
      const owned = seed % 3 === 0 ? ['NANITE_SUB_DERMAL', 'PIRATE_DATA_SNIFFER'] : [];
      const inventory = generateShopInventory(createRng(hashSeed(seed, classId, 'shop')), classId, owned);
      if (inventory.cards.length !== 5) errors.push(`${classId} semilla ${seed}: ${inventory.cards.length} cartas`);
      const baseIds = new Set(inventory.cards.map(c => c.baseId));
      if (baseIds.size !== inventory.cards.length) errors.push(`${classId} semilla ${seed}: cartas repetidas`);
      if (!inventory.cards.some(c => c.rarity === 'RARE' || c.rarity === 'LEGENDARY')) {
        errors.push(`${classId} semilla ${seed}: sin cartas RARE o LEGENDARY`);
      }
      if (inventory.cards.some(c => c.type === 'MALWARE')) {
        errors.push(`${classId} semilla ${seed}: MALWARE en la tienda`);
      }
      if (inventory.implants.length !== 2) errors.push(`${classId} semilla ${seed}: ${inventory.implants.length} implantes`);
      for (const implant of inventory.implants) {
        if (owned.indexOf(implant.id) >= 0) errors.push(`${classId} semilla ${seed}: implante ya poseído`);
      }
    }
  }
  return errors;
});

check('generateImplantChoices never repeats owned implants', () => {
  const errors: string[] = [];
  const owned = ['NANITE_SUB_DERMAL', 'TACTICAL_AUTO_LOADER', 'PLASMA_RECIRCULATOR'];
  for (let seed = 0; seed < 60; seed++) {
    const choices = generateImplantChoices(createRng(hashSeed(seed, 'implants')), owned);
    if (choices.length !== 2) errors.push(`semilla ${seed}: ${choices.length} implantes`);
    const ids = new Set(choices.map(c => c.id));
    if (ids.size !== choices.length) errors.push(`semilla ${seed}: implantes repetidos`);
    for (const implant of choices) {
      if (owned.indexOf(implant.id) >= 0) errors.push(`semilla ${seed}: devuelve un implante ya poseído`);
    }
  }
  return errors;
});

// ----------------------------------------------------------------------------
// 12. Instancing and corruption scaling
// ----------------------------------------------------------------------------

check('createEnemyInstance builds a clean, isolated instance', () => {
  const errors: string[] = [];
  for (const template of ALL_ENEMIES) {
    const a = createEnemyInstance(template.id, 1);
    const b = createEnemyInstance(template.id, 2);
    if (a.instanceId !== `${template.id}#1` || b.instanceId !== `${template.id}#2`) {
      errors.push(`${template.id}: instanceId inesperado (${a.instanceId} / ${b.instanceId})`);
    }
    if (a.hp !== template.maxHp) errors.push(`${template.id}: hp != maxHp`);
    if (a.currentPhase !== 0 || a.intentIndex !== 0) errors.push(`${template.id}: estado inicial incorrecto`);
    const expected = template.phases ? template.phases[0].intentSequence : template.intentSequence;
    if (a.intentSequence.length !== expected.length) {
      errors.push(`${template.id}: intentSequence inicial incorrecto`);
    }
    if (a.currentIntent !== a.intentSequence[0]) errors.push(`${template.id}: currentIntent != intentSequence[0]`);
    a.statuses.BURN = 99;
    if (template.statuses.BURN === 99) errors.push(`${template.id}: statuses compartidos con la plantilla`);
  }
  return errors;
});

check('every difficulty level is strictly harder than the one before', () => {
  const errors: string[] = [];
  for (let level = 1; level < CORRUPTION_LEVELS.length; level++) {
    if (CORRUPTION_ATTACK[level] <= CORRUPTION_ATTACK[level - 1]) errors.push(`nivel ${level}: no añade daño`);
    if (CORRUPTION_HEALTH[level] < CORRUPTION_HEALTH[level - 1]) errors.push(`nivel ${level}: la salud baja`);
    if (/malware/i.test(CORRUPTION_LEVELS[level].description) !== (level === CORRUPTION_MALWARE_LEVEL)) errors.push(`nivel ${level}: el texto no sitúa bien el malware`);
    if (/tercer combate/.test(CORRUPTION_LEVELS[level].description) && level < CORRUPTION_EXTRA_FIGHT_LEVEL) errors.push(`nivel ${level}: anuncia un combate que no hay`);
    const shown = `+${Math.round((CORRUPTION_ATTACK[level] - 1) * 100)}% de daño`;
    if (!CORRUPTION_LEVELS[level].description.includes(shown)) errors.push(`nivel ${level}: el texto no dice ${shown}`);
  }
  return errors;
});

check('instantiateEncounter gives unique instance ids and applies corruption', () => {
  const template = JSON.stringify(ENEMY_DATABASE.OVERSEER_NEXUS);
  const errors: string[] = [];
  const rng = createRng(hashSeed('encounters'));

  for (const encounter of ALL_ENCOUNTERS) {
    const enemies = instantiateEncounter(encounter.id, 0, rng);
    if (enemies.length !== encounter.enemyIds.length) errors.push(`${encounter.id}: número de enemigos incorrecto`);
    const ids = new Set(enemies.map(e => e.instanceId));
    if (ids.size !== enemies.length) errors.push(`${encounter.id}: instanceId repetido`);

    const rewards = getEncounterRewards(encounter.id);
    if (encounter.sectorId !== PROLOGUE_SECTOR_ID && (rewards.xp <= 0 || rewards.credits <= 0)) errors.push(`${encounter.id}: recompensas vacías`);
  }

  // Duplicated templates must get 1, 2, 3.
  const malakor = instantiateEncounter('s2_boss_malakor', 0, rng);
  if (malakor.filter(e => e.id === 'MALAKOR_GUARD').length !== 2) {
    errors.push('s2_boss_malakor: faltan los dos guardaespaldas');
  }
  if (malakor.map(e => e.instanceId).indexOf('MALAKOR_GUARD#2') < 0) {
    errors.push('s2_boss_malakor: los duplicados no reciben índices 1 y 2');
  }

  // Corruption 1: attack values follow the shared table in every phase.
  // Every value is rounded once, from the template: sector x difficulty.
  const base = ENEMY_DATABASE.OVERSEER_NEXUS, bossRoom = hostilityOf(1, true), freight = hostilityOf(1), core = hostilityOf(3, true);
  const scaled = instantiateEncounter('s1_boss_nexus', 1, rng)[0];
  const baseAttack = base.intentSequence.filter(i => i.type === 'ATTACK');
  const scaledAttack = scaled.intentSequence.filter(i => i.type === 'ATTACK');
  baseAttack.forEach((intent, index) => {
    const want = Math.round((intent.value || 0) * (bossRoom.attack * CORRUPTION_ATTACK[1]));
    if (scaledAttack[index].value !== want) {
      errors.push(`corrupción 1: ${intent.value} -> ${scaledAttack[index].value} (esperado ${want})`);
    }
  });
  const basePhase2 = (base.phases || [])[1];
  const scaledPhase2 = (scaled.phases || [])[1];
  if (basePhase2 && scaledPhase2) {
    basePhase2.intentSequence.forEach((intent, index) => {
      if (intent.type !== 'ATTACK') return;
      const want = Math.round((intent.value || 0) * (bossRoom.attack * CORRUPTION_ATTACK[1]));
      if (scaledPhase2.intentSequence[index].value !== want) {
        errors.push(`corrupción 1 (fase 2): esperado ${want}`);
      }
    });
  }
  if (JSON.stringify(ENEMY_DATABASE.OVERSEER_NEXUS) !== template) {
    errors.push('la escala de corrupción mutó la plantilla compartida');
  }

  // Corruption 4: elites use their own health bonus. OVERCLOCK only
  // arrives at level 5.
  const elite = instantiateEncounter('s1_e_sentinel', 4, rng)[0];
  if (elite.maxHp !== Math.round(ENEMY_DATABASE.SENTINEL_MECH.maxHp * (freight.health * CORRUPTION_ELITE_HEALTH))) {
    errors.push(`corrupción 4: HP de élite ${elite.maxHp}`);
  }
  if (elite.statuses.OVERCLOCK) errors.push('corrupción 4: la élite no debe tener Sobrecarga todavía');
  const elite5 = instantiateEncounter('s1_e_sentinel', 5, rng)[0];
  if (elite5.statuses.OVERCLOCK !== 5) errors.push('corrupción 5: élite sin OVERCLOCK 5');

  // Corruption 5: final boss +50 HP, +25 shield.
  const finalBoss = instantiateEncounter('s3_boss_singularity', 5, rng)[0];
  if (finalBoss.maxHp !== Math.round(ENEMY_DATABASE.SINGULARITY_CORE.maxHp * (core.health * CORRUPTION_HEALTH[5])) + CORRUPTION_FINAL_BOSS.hp) {
    errors.push(`corrupción 5: HP del jefe final ${finalBoss.maxHp}`);
  }
  if (finalBoss.shield !== ENEMY_DATABASE.SINGULARITY_CORE.shield + CORRUPTION_FINAL_BOSS.shield) {
    errors.push(`corrupción 5: escudo del jefe final ${finalBoss.shield}`);
  }

  if (getEncounter('does_not_exist').sectorId !== 1) errors.push('getEncounter no cae en un encuentro del sector 1');
  return errors;
});

// ============================================================================
// v4 — enchantments, deployables, story chain, boss variants, alert, weapons
// (SPEC-v4 §8)
// ============================================================================

// ----------------------------------------------------------------------------
// 13. Enchantments
// ----------------------------------------------------------------------------

/** The EnchantmentId union, spelled out so a missing definition fails here. */
const ENCHANTMENT_UNION: EnchantmentId[] = [
  'ENCH_DAMAGE',
  'ENCH_SHIELD',
  'ENCH_CHEAP',
  'ENCH_DRAW',
  'ENCH_RETAIN',
  'ENCH_PIERCE',
  'ENCH_VULNERABLE',
  'ENCH_ENERGY',
  'ENCH_AREA',
  'ENCH_SIPHON'
];

function keywordsOf(card: Card): string[] {
  return card.keywords ? [...card.keywords] : [];
}

check('every EnchantmentId has a definition with name, description and icon', () => {
  const errors: string[] = [];
  for (const id of ENCHANTMENT_UNION) {
    const definition = ENCHANTMENTS[id];
    if (!definition) {
      errors.push(`${id}: sin definición en ENCHANTMENTS`);
      continue;
    }
    if (definition.id !== id) errors.push(`${id}: definition.id = "${definition.id}"`);
    if (!definition.name) errors.push(`${id}: sin nombre`);
    if (!definition.description) errors.push(`${id}: sin descripción`);
    if (!definition.icon || !/^[A-Z]/.test(definition.icon)) errors.push(`${id}: icono inválido "${definition.icon}"`);
  }
  for (const id of Object.keys(ENCHANTMENTS)) {
    if (ENCHANTMENT_UNION.indexOf(id as EnchantmentId) < 0) errors.push(`${id}: encantamiento fuera de la unión`);
  }
  if (ENCHANTMENT_IDS.length !== ENCHANTMENT_UNION.length) {
    errors.push(`ENCHANTMENT_IDS tiene ${ENCHANTMENT_IDS.length} entradas, la unión ${ENCHANTMENT_UNION.length}`);
  }
  const names = new Set(ENCHANTMENT_UNION.map(id => ENCHANTMENTS[id] && ENCHANTMENTS[id].name));
  if (names.size !== ENCHANTMENT_UNION.length) errors.push('hay nombres de encantamiento repetidos');
  return errors;
});

check('applyEnchantment keeps description === describeCard and stamps the id', () => {
  const errors: string[] = [];
  for (const card of ALL_CARDS) {
    for (const id of ENCHANTMENT_UNION) {
      if (!canEnchant(card, id)) continue;
      const instance = createCardInstance(card.baseId);
      const result = applyEnchantment(instance, id);

      if (result === instance) errors.push(`${card.baseId}/${id}: applyEnchantment devolvió la misma instancia`);
      if (result.enchantment !== id) errors.push(`${card.baseId}/${id}: enchantment = "${result.enchantment}"`);
      if (result.id !== instance.id) errors.push(`${card.baseId}/${id}: cambió el id de instancia`);
      if (result.baseId !== card.baseId) errors.push(`${card.baseId}/${id}: cambió el baseId`);
      if (result.description !== describeCard(result)) {
        errors.push(`${card.baseId}/${id}: "${result.description}" != "${describeCard(result)}"`);
      }
      if (result.description.indexOf(`Encantamiento: ${ENCHANTMENTS[id].name}.`) < 0) {
        errors.push(`${card.baseId}/${id}: la descripción no cierra con el encantamiento`);
      }
      if (!result.description.endsWith(`Encantamiento: ${ENCHANTMENTS[id].name}.`)) {
        errors.push(`${card.baseId}/${id}: el encantamiento no es la última frase`);
      }
      if (canEnchant(result, id)) errors.push(`${card.baseId}/${id}: se puede encantar dos veces`);
      // The original instance must not be mutated.
      if (instance.enchantment) errors.push(`${card.baseId}/${id}: mutó la carta original`);

      // The transform of the SPEC-v4 §1 table.
      switch (id) {
        case 'ENCH_DAMAGE':
          if (result.damage !== (card.damage || 0) + 3) errors.push(`${card.baseId}: ENCH_DAMAGE no suma 3`);
          break;
        case 'ENCH_SHIELD':
          if (result.shield !== (card.shield || 0) + 4) errors.push(`${card.baseId}: ENCH_SHIELD no suma 4`);
          break;
        case 'ENCH_CHEAP':
          if (result.energyCost !== card.energyCost - 1) errors.push(`${card.baseId}: ENCH_CHEAP no resta 1`);
          break;
        case 'ENCH_DRAW':
          if (result.drawCards !== (card.drawCards || 0) + 1) errors.push(`${card.baseId}: ENCH_DRAW no suma 1 robo`);
          break;
        case 'ENCH_RETAIN':
          if (keywordsOf(result).indexOf('RETAIN') < 0) errors.push(`${card.baseId}: ENCH_RETAIN sin RETAIN`);
          break;
        case 'ENCH_PIERCE':
          if (keywordsOf(result).indexOf('PIERCE') < 0) errors.push(`${card.baseId}: ENCH_PIERCE sin PIERCE`);
          break;
        case 'ENCH_VULNERABLE': {
          const applied = (result.statusesApplied || []).filter(s => s.type === 'VULNERABLE');
          const before = (card.statusesApplied || []).filter(s => s.type === 'VULNERABLE');
          const beforeValue = before.length > 0 ? before[0].value : 0;
          if (applied.length !== 1 || applied[0].value !== beforeValue + 1) {
            errors.push(`${card.baseId}: ENCH_VULNERABLE no aplica 1 Vulnerable extra`);
          }
          break;
        }
        case 'ENCH_ENERGY':
          if (result.energyGain !== (card.energyGain || 0) + 1) errors.push(`${card.baseId}: ENCH_ENERGY sin +1 energía`);
          if (keywordsOf(result).indexOf('PURGE') < 0) errors.push(`${card.baseId}: ENCH_ENERGY sin PURGE`);
          break;
        case 'ENCH_AREA':
          if (result.target !== 'ALL_ENEMIES') errors.push(`${card.baseId}: ENCH_AREA no cambia el objetivo`);
          if (result.damage !== Math.round((card.damage || 0) * 0.75)) {
            errors.push(`${card.baseId}: ENCH_AREA daño ${result.damage}, esperado ${Math.round((card.damage || 0) * 0.75)}`);
          }
          break;
        case 'ENCH_SIPHON':
          if (keywordsOf(result).indexOf('SIPHON') < 0) errors.push(`${card.baseId}: ENCH_SIPHON sin SIPHON`);
          break;
        default:
          break;
      }
    }
  }
  return errors;
});

check('canEnchant respects the SPEC-v4 §1 table and never allows MALWARE', () => {
  const errors: string[] = [];
  for (const card of ALL_CARDS) {
    for (const id of ENCHANTMENT_UNION) {
      const allowed = canEnchant(card, id);
      if (card.type === 'MALWARE' && allowed) errors.push(`${card.baseId}: MALWARE encantable con ${id}`);
      if (card.type === 'MALWARE') continue;

      const keywords = keywordsOf(card);
      let expected = true;
      if (id === 'ENCH_DAMAGE') expected = !!card.damage;
      if (id === 'ENCH_SHIELD') expected = !!card.shield;
      if (id === 'ENCH_CHEAP') expected = card.energyCost >= 1;
      if (id === 'ENCH_RETAIN') expected = keywords.indexOf('RETAIN') < 0;
      if (id === 'ENCH_PIERCE') expected = card.type === 'ATTACK' && keywords.indexOf('PIERCE') < 0;
      if (id === 'ENCH_VULNERABLE') expected = card.target === 'ENEMY' || card.target === 'ALL_ENEMIES';
      if (id === 'ENCH_ENERGY') expected = keywords.indexOf('PURGE') < 0;
      if (id === 'ENCH_AREA') expected = card.type === 'ATTACK' && card.target === 'ENEMY' && (card.damage || 0) >= 6;
      if (id === 'ENCH_SIPHON') expected = card.type === 'ATTACK' && keywords.indexOf('SIPHON') < 0;
      if (allowed !== expected) errors.push(`${card.baseId}/${id}: canEnchant ${allowed}, esperado ${expected}`);
    }
  }

  // Every non-MALWARE card must have at least one applicable enchantment.
  for (const card of ALL_CARDS) {
    if (card.type === 'MALWARE') continue;
    const offers = rollEnchantmentOffers(createRng(hashSeed(card.baseId, 'offers')), createCardInstance(card.baseId));
    if (offers.length === 0) errors.push(`${card.baseId}: sin ofertas de encantamiento`);
    if (offers.length > 3) errors.push(`${card.baseId}: ${offers.length} ofertas (máximo 3)`);
    const ids = new Set(offers.map(o => o.id));
    if (ids.size !== offers.length) errors.push(`${card.baseId}: ofertas repetidas`);
    for (const offer of offers) {
      if (!canEnchant(CARD_DATABASE[card.baseId], offer.id)) {
        errors.push(`${card.baseId}: oferta inaplicable ${offer.id}`);
      }
    }
  }
  return errors;
});

check('upgradeCard keeps the enchantment and regenerates the text on top of it', () => {
  const errors: string[] = [];
  for (const card of ALL_CARDS) {
    if (card.type === 'MALWARE') continue;
    const id: EnchantmentId = canEnchant(card, 'ENCH_DAMAGE') ? 'ENCH_DAMAGE' : 'ENCH_DRAW';
    if (!canEnchant(card, id)) continue;
    const enchanted = applyEnchantment(createCardInstance(card.baseId), id);
    const upgraded = upgradeCard(enchanted);
    if (upgraded.enchantment !== id) errors.push(`${card.baseId}: la mejora perdió el encantamiento`);
    if (upgraded.description !== describeCard(upgraded)) errors.push(`${card.baseId}: descripción desincronizada tras mejorar`);
    if (id === 'ENCH_DAMAGE' && upgraded.damage !== (card.damage || 0) + 3 + upgradeDamage(card)) {
      errors.push(`${card.baseId}: la mejora no es aditiva sobre el encantamiento (${upgraded.damage})`);
    }
  }
  return errors;
});

check('transformCard returns a different, non-MALWARE card of the same rarity', () => {
  const errors: string[] = [];
  const pool = ALL_CARDS.filter(card => card.type !== 'MALWARE');
  const rng = createRng(hashSeed('transform', 4));

  for (let trial = 0; trial < 200; trial++) {
    const source = rng.pick(pool);
    const classId = rng.pick(CLASS_IDS);
    const instance = createCardInstance(source.baseId, trial % 3 === 0 ? 1 : 0);
    const result = transformCard(rng, instance, classId);

    if (result.baseId === source.baseId) errors.push(`intento ${trial}: ${source.baseId} se transformó en sí misma`);
    if (result.type === 'MALWARE') errors.push(`intento ${trial}: ${source.baseId} -> MALWARE`);
    if (result.rarity !== source.rarity) {
      errors.push(`intento ${trial}: rareza ${source.rarity} -> ${result.rarity}`);
    }
    if (!CARD_DATABASE[result.baseId]) errors.push(`intento ${trial}: baseId desconocido ${result.baseId}`);
    if (result.level !== 0) errors.push(`intento ${trial}: la transformación conservó el nivel`);
    if (result.enchantment) errors.push(`intento ${trial}: la transformación conservó el encantamiento`);
    if (result.id === instance.id) errors.push(`intento ${trial}: no es una instancia nueva`);
  }

  // Deterministic for a given seed.
  const a = transformCard(createRng(99), createCardInstance('KINETIC_STRIKE'), 'cyber_operative');
  const b = transformCard(createRng(99), createCardInstance('KINETIC_STRIKE'), 'cyber_operative');
  if (a.baseId !== b.baseId) errors.push('transformCard no es determinista con la misma semilla');
  return errors;
});

// ----------------------------------------------------------------------------
// 14. Deployables
// ----------------------------------------------------------------------------

check('deployable cards describe their unit and carry a valid spec', () => {
  const errors: string[] = [];
  const withUnit = ALL_CARDS.filter(card => !!card.deployable);
  if (withUnit.length < 4) errors.push(`sólo ${withUnit.length} cartas con desplegable (mínimo 4)`);

  for (const card of withUnit) {
    const spec = card.deployable!;
    if (card.type !== 'DEPLOYABLE') errors.push(`${card.baseId}: tiene desplegable pero no es de tipo DEPLOYABLE`);
    if (!spec.name) errors.push(`${card.baseId}: unidad sin nombre`);
    if (!spec.icon || !/^[A-Z]/.test(spec.icon)) errors.push(`${card.baseId}: icono de unidad inválido "${spec.icon}"`);
    if (spec.turns < 1) errors.push(`${card.baseId}: turnos inválidos (${spec.turns})`);
    if (card.description.indexOf(spec.name) < 0) {
      errors.push(`${card.baseId}: la descripción no menciona "${spec.name}"`);
    }
    if (card.description.indexOf(`Despliega ${spec.name} (${spec.turns} turnos)`) < 0) {
      errors.push(`${card.baseId}: formato de despliegue inesperado en "${card.description}"`);
    }
    const acts =
      !!spec.shieldPerTurn ||
      !!spec.healPerTurn ||
      !!spec.damagePerTurn ||
      !!spec.targetStatusPerTurn ||
      !!spec.selfStatusPerTurn;
    if (!acts) errors.push(`${card.baseId}: la unidad no hace nada por turno`);

    // The instance must not share the spec object with the catalogue.
    const instance = createCardInstance(card.baseId);
    if (instance.deployable === spec) errors.push(`${card.baseId}: la instancia comparte el spec con la plantilla`);
  }

  for (const baseId of ['DEFENSE_DRONE', 'SWARM_REPLICATION', 'NANITE_TURRET', 'REPAIR_BEACON']) {
    if (!CARD_DATABASE[baseId] || !CARD_DATABASE[baseId].deployable) {
      errors.push(`${baseId}: falta la carta desplegable del SPEC-v4 §2`);
    }
  }
  if (CARD_DATABASE.DEFENSE_DRONE && (CARD_DATABASE.DEFENSE_DRONE.selfStatusesApplied || []).length > 0) {
    errors.push('DEFENSE_DRONE conserva el añadido de REGENERACIÓN (la unidad lo reemplaza)');
  }
  return errors;
});

check('the glossary documents the v4 mechanics', () => {
  const errors: string[] = [];
  for (const id of ['DEPLOYABLE', 'ENCHANTMENT', 'ALERT']) {
    const entry = GLOSSARY[id];
    if (!entry) {
      errors.push(`falta la entrada de glosario ${id}`);
      continue;
    }
    if (entry.id !== id) errors.push(`${id}: entry.id = "${entry.id}"`);
    if (entry.category !== 'MECHANIC') errors.push(`${id}: categoría ${entry.category}`);
    if (!entry.description || entry.description.length < 40) errors.push(`${id}: descripción demasiado corta`);
  }
  return errors;
});

// ----------------------------------------------------------------------------
// 15. Story flags, the Echo-4 chain and the epilogues
// ----------------------------------------------------------------------------

const FLAG_KEYS: string[] = [...STORY_FLAG_KEYS];

function outcomesOf(event: StoryEvent): StoryOutcome[] {
  const outcomes: StoryOutcome[] = [];
  for (const option of event.options) {
    outcomes.push(option.successOutcome);
    if (option.failureOutcome) outcomes.push(option.failureOutcome);
  }
  return outcomes;
}

check('every story event references existing cards, implants and flag keys', () => {
  const errors: string[] = [];
  for (const event of ALL_EVENTS) {
    if (event.id !== event.id.toUpperCase()) errors.push(`${event.id}: id no canónico`);
    if (event.options.length < 2) errors.push(`${event.id}: menos de 2 opciones`);
    const optionIds = new Set(event.options.map(o => o.id));
    if (optionIds.size !== event.options.length) errors.push(`${event.id}: ids de opción repetidos`);
    if (event.requires && FLAG_KEYS.indexOf(event.requires.key) < 0) {
      errors.push(`${event.id}: requires con clave desconocida "${event.requires.key}"`);
    }
    for (const option of event.options) {
      if (option.requires && FLAG_KEYS.indexOf(option.requires.key) < 0) {
        errors.push(`${event.id}/${option.id}: requires con clave desconocida "${option.requires.key}"`);
      }
      if (!option.text) errors.push(`${event.id}/${option.id}: sin texto`);
    }
    for (const outcome of outcomesOf(event)) {
      if (!outcome.storyText) errors.push(`${event.id}: outcome sin storyText`);
      if (outcome.gainCardId && !CARD_DATABASE[outcome.gainCardId]) {
        errors.push(`${event.id}: carta desconocida "${outcome.gainCardId}"`);
      }
      if (outcome.gainImplantId && !IMPLANTS_DATABASE[outcome.gainImplantId]) {
        errors.push(`${event.id}: implante desconocido "${outcome.gainImplantId}"`);
      }
      for (const key of Object.keys(outcome.setFlags || {})) {
        if (FLAG_KEYS.indexOf(key) < 0) errors.push(`${event.id}: setFlags con clave desconocida "${key}"`);
      }
    }
    if (event.sectorIds) {
      for (const sectorId of event.sectorIds) {
        if (sectorId !== PROLOGUE_SECTOR_ID && !ALL_SECTORS.some(s => s.id === sectorId)) errors.push(`${event.id}: sectorIds con sector ${sectorId}`);
      }
    }
  }
  return errors;
});

check('the Echo-4 chain is wired, gated and cannot repeat', () => {
  const errors: string[] = [];
  const expected = ['ECHO_SIGNAL', 'ECHO_BUYBACK', 'ECHO_REBOOT', 'ECHO_HORIZON'];
  for (const id of expected) {
    if (!CHAIN_EVENTS.some(chain => chain.id === id)) errors.push(`falta el evento de cadena ${id}`);
  }

  for (const chain of CHAIN_EVENTS) {
    const event = STORY_EVENTS[chain.id];
    if (!event) {
      errors.push(`${chain.id}: no existe en STORY_EVENTS`);
      continue;
    }
    if (!event.requires) errors.push(`${chain.id}: el evento no declara requires`);
    if (chain.requires.length < 2) errors.push(`${chain.id}: necesita condición de estado y de "ya visto"`);
    for (const condition of chain.requires) {
      if (FLAG_KEYS.indexOf(condition.key) < 0) errors.push(`${chain.id}: condición con clave desconocida "${condition.key}"`);
    }
    if (event.requires && !chain.requires.some(c => c.key === event.requires!.key && c.equals === event.requires!.equals)) {
      errors.push(`${chain.id}: el requires del evento no está en la cadena`);
    }
    if (JSON.stringify(chain.sectorIds) !== JSON.stringify(event.sectorIds || [])) {
      errors.push(`${chain.id}: sectorIds distintos entre evento y cadena`);
    }

    // Every outcome must make the chain condition false again: no repeats.
    for (const outcome of outcomesOf(event)) {
      const after: StoryFlags = { ...(outcome.setFlags || {}) };
      // Start from the flags that made the event eligible in the first place.
      for (const condition of chain.requires) {
        if (condition.equals !== undefined && after[condition.key] === undefined) {
          after[condition.key] = condition.equals;
        }
      }
      const stillEligible = chain.requires.every(condition => flagConditionHolds(after, condition));
      if (stillEligible) {
        errors.push(`${chain.id}: un desenlace deja el evento disponible otra vez (${JSON.stringify(outcome.setFlags)})`);
      }
    }
  }

  // Chain events never enter the ordinary pool, in any sector or floor.
  const chainIds = CHAIN_EVENTS.map(chain => chain.id);
  for (const seed of [5, 77, 4242]) {
    for (const sector of ALL_SECTORS) {
      for (let floor = 1; floor <= sector.totalFloors; floor++) {
        const nodes = generateFloorChoices(sector.id, floor, createRng(hashSeed(seed, sector.id, floor)), 0, {});
        for (const node of nodes) {
          if (node.eventId && chainIds.indexOf(node.eventId) >= 0) {
            errors.push(`seed ${seed} s${sector.id} f${floor}: evento de cadena ${node.eventId} sin flags`);
          }
        }
      }
    }
  }

  // With the right flags the chain event owns the event slot on floors 2–4.
  const cases: { sectorId: number; flags: StoryFlags; eventId: string }[] = [
    { sectorId: 2, flags: { echo: 'hosted' }, eventId: 'ECHO_SIGNAL' },
    { sectorId: 2, flags: { echo: 'sold' }, eventId: 'ECHO_BUYBACK' },
    { sectorId: 2, flags: { echo: 'isolated' }, eventId: 'ECHO_REBOOT' },
    { sectorId: 3, flags: { echo: 'hosted' }, eventId: 'ECHO_HORIZON' }
  ];
  for (const testCase of cases) {
    if (pickChainEventId(testCase.sectorId, testCase.flags) !== testCase.eventId) {
      errors.push(`s${testCase.sectorId} ${JSON.stringify(testCase.flags)}: no elige ${testCase.eventId}`);
    }
    for (let floor = 2; floor <= 4; floor++) {
      const nodes = generateFloorChoices(
        testCase.sectorId,
        floor,
        createRng(hashSeed(31, testCase.sectorId, floor)),
        0,
        testCase.flags
      );
      const eventNodes = nodes.filter(n => n.type === 'EVENT');
      for (const node of eventNodes) {
        if (node.eventId !== testCase.eventId) {
          errors.push(`s${testCase.sectorId} f${floor}: el hueco de evento es ${node.eventId}`);
        }
      }
    }
  }
  // Sector 1 and the wrong sector never show a chain event.
  if (pickChainEventId(1, { echo: 'hosted' })) errors.push('el sector 1 ofrece un evento de cadena');
  if (pickChainEventId(3, { echo: 'sold' })) errors.push('el sector 3 ofrece ECHO_BUYBACK');

  // The opening decision writes exactly the three documented values.
  const opening = STORY_EVENTS.DERELICT_AI_CORE;
  const echoValues = new Set(
    outcomesOf(opening)
      .map(outcome => (outcome.setFlags || {}).echo)
      .filter(value => value !== undefined)
  );
  for (const value of ['hosted', 'sold', 'isolated']) {
    if (!echoValues.has(value)) errors.push(`DERELICT_AI_CORE: ninguna opción escribe echo = "${value}"`);
  }
  if (!opening.options.some(option => option.id === 'opt_hack')) {
    errors.push('DERELICT_AI_CORE: se perdió la opción de hackeo');
  }
  if (JSON.stringify(opening.sectorIds) !== JSON.stringify([1])) {
    errors.push('DERELICT_AI_CORE: debe quedar restringido al sector 1');
  }
  return errors;
});

check('the ECHO_HOST implant exists and never appears as loot or shop stock', () => {
  const errors: string[] = [];
  const echoHost = IMPLANTS_DATABASE.ECHO_HOST;
  if (!echoHost) {
    errors.push('falta el implante ECHO_HOST');
  } else {
    if (echoHost.effectId !== 'ECHO_HOST') errors.push(`ECHO_HOST: effectId "${echoHost.effectId}"`);
    if (echoHost.rarity !== 'RARE') errors.push(`ECHO_HOST: rareza ${echoHost.rarity}`);
    if (echoHost.name !== 'Echo-4 alojada') errors.push(`ECHO_HOST: nombre "${echoHost.name}"`);
    if (!echoHost.description) errors.push('ECHO_HOST: sin descripción');
  }

  const storyImplants = ALL_IMPLANTS.filter(implant => implant.id.indexOf('ECHO') === 0).map(i => i.id);
  for (let seed = 0; seed < 80; seed++) {
    for (const implant of generateImplantChoices(createRng(hashSeed(seed, 'echo-loot')), [])) {
      if (storyImplants.indexOf(implant.id) >= 0) errors.push(`semilla ${seed}: ${implant.id} en las recompensas`);
    }
    const inventory = generateShopInventory(createRng(hashSeed(seed, 'echo-shop')), CLASS_IDS[seed % CLASS_IDS.length], []);
    for (const implant of inventory.implants) {
      if (storyImplants.indexOf(implant.id) >= 0) errors.push(`semilla ${seed}: ${implant.id} en la tienda`);
    }
  }
  return errors;
});

check('getEpilogue returns non-empty text for every documented flag combination', () => {
  const errors: string[] = [];
  const combinations: StoryFlags[] = [
    {},
    { echo: 'hosted' },
    { echo: 'hosted', malakorHacked: true },
    { echo: 'hosted', singularityMapped: true },
    { echo: 'hosted', malakorHacked: true, singularityMapped: true },
    { echo: 'sold' },
    { echo: 'sold', echoBuybackSeen: true },
    { echo: 'isolated' },
    { echo: 'isolated', echoRebootSeen: true },
    { echoSignalSeen: true },
    { malakorHacked: true }
  ];
  const titles = new Set<string>();
  for (const flags of combinations) {
    const epilogue = getEpilogue(flags);
    const label = JSON.stringify(flags);
    if (!epilogue || !epilogue.title) errors.push(`${label}: sin título`);
    if (!epilogue || !epilogue.paragraphs || epilogue.paragraphs.length < 2) {
      errors.push(`${label}: menos de 2 párrafos`);
      continue;
    }
    if (epilogue.paragraphs.length > 3) errors.push(`${label}: más de 3 párrafos`);
    for (const paragraph of epilogue.paragraphs) {
      if (!paragraph || paragraph.length < 40) errors.push(`${label}: párrafo demasiado corto`);
    }
    titles.add(epilogue.title);
  }
  if (titles.size < 5) errors.push(`sólo ${titles.size} epílogos distintos (esperados 5)`);
  if (getEpilogue({ echo: 'hosted', malakorHacked: true }).title === getEpilogue({ echo: 'hosted' }).title) {
    errors.push('el epílogo con Malakor hackeado no se distingue del normal');
  }
  return errors;
});

// ----------------------------------------------------------------------------
// 16. Boss variants
// ----------------------------------------------------------------------------

check('every encounter variant points at a real base and uses a real template', () => {
  const errors: string[] = [];
  const variants = ALL_ENCOUNTERS.filter(encounter => !!encounter.variantOf);
  if (variants.length < 2) errors.push(`sólo ${variants.length} variantes de encuentro`);

  for (const variant of variants) {
    const base = ENCOUNTER_DATABASE[variant.variantOf!];
    if (!base) {
      errors.push(`${variant.id}: variantOf desconocido "${variant.variantOf}"`);
      continue;
    }
    if (base.variantOf) errors.push(`${variant.id}: variante de otra variante`);
    if (base.sectorId !== variant.sectorId) errors.push(`${variant.id}: sector distinto al de su base`);
    if (base.tier !== variant.tier) errors.push(`${variant.id}: tier distinto al de su base`);
    if (!variant.requires) errors.push(`${variant.id}: variante sin requires`);
    if (variant.requires && FLAG_KEYS.indexOf(variant.requires.key) < 0) {
      errors.push(`${variant.id}: requires con clave desconocida "${variant.requires.key}"`);
    }
    if (getEncountersForSector(variant.sectorId, variant.tier).some(e => e.id === variant.id)) {
      errors.push(`${variant.id}: la variante se sortea como encuentro normal`);
    }

    for (const enemyId of variant.enemyIds) {
      const template = ENEMY_DATABASE[enemyId];
      if (!template) {
        errors.push(`${variant.id}: plantilla desconocida "${enemyId}"`);
        continue;
      }
      if (!template.phases) continue;
      if (template.phases[0].hpThreshold !== 1) errors.push(`${enemyId}: la fase 0 no arranca en 1`);
      for (let i = 1; i < template.phases.length; i++) {
        if (!(template.phases[i].hpThreshold < template.phases[i - 1].hpThreshold)) {
          errors.push(`${enemyId}: los umbrales de fase no descienden`);
        }
      }
    }
  }

  // The two variants of SPEC-v4 §3, in detail.
  const hacked = ENEMY_DATABASE.WARLORD_MALAKOR_HACKED;
  const malakor = ENEMY_DATABASE.WARLORD_MALAKOR;
  if (!hacked) {
    errors.push('falta la plantilla WARLORD_MALAKOR_HACKED');
  } else {
    if (hacked.statuses.VULNERABLE !== 2) errors.push('WARLORD_MALAKOR_HACKED: sin VULNERABLE 2 inicial');
    if (hacked.shield !== 12) errors.push(`WARLORD_MALAKOR_HACKED: escudo ${hacked.shield} (esperado 12)`);
    if (hacked.maxHp !== malakor.maxHp) errors.push('WARLORD_MALAKOR_HACKED: HP distinto del base');
    if (malakor.shield !== 22 || malakor.statuses.VULNERABLE) errors.push('la variante mutó la plantilla base de Malakor');
  }
  const hackedEncounter = ENCOUNTER_DATABASE.s2_boss_malakor_hacked;
  if (!hackedEncounter) {
    errors.push('falta el encuentro s2_boss_malakor_hacked');
  } else if (hackedEncounter.enemyIds.filter(id => id === 'MALAKOR_GUARD').length !== 1) {
    errors.push('s2_boss_malakor_hacked: debe llevar exactamente 1 MALAKOR_GUARD');
  }

  const mapped = ENEMY_DATABASE.SINGULARITY_CORE_MAPPED;
  if (!mapped) {
    errors.push('falta la plantilla SINGULARITY_CORE_MAPPED');
  } else {
    const phases = mapped.phases || [];
    const last = phases[phases.length - 1];
    const base = (ENEMY_DATABASE.SINGULARITY_CORE.phases || []).slice(-1)[0];
    if (!last) {
      errors.push('SINGULARITY_CORE_MAPPED: sin fases');
    } else {
      const charges = last.intentSequence.filter(intent => intent.type === 'CHARGE').length;
      const baseCharges = base ? base.intentSequence.filter(intent => intent.type === 'CHARGE').length : 0;
      if (charges !== 3) errors.push(`SINGULARITY_CORE_MAPPED: ${charges} cargas en la fase final (esperadas 3)`);
      if (charges <= baseCharges) errors.push('SINGULARITY_CORE_MAPPED: no telegrafía más que el jefe base');
      if (!last.intentSequence.some(intent => intent.type === 'ATTACK' && intent.pierce && (intent.value || 0) >= 35)) {
        errors.push('SINGULARITY_CORE_MAPPED: falta el colapso perforante');
      }
    }
    if (mapped.maxHp !== ENEMY_DATABASE.SINGULARITY_CORE.maxHp) {
      errors.push('SINGULARITY_CORE_MAPPED: HP distinto del base');
    }
  }
  return errors;
});

check('resolveEncounterVariant swaps the boss only when the flags say so', () => {
  const errors: string[] = [];
  if (resolveEncounterVariant('s2_boss_malakor', {}).id !== 's2_boss_malakor') {
    errors.push('sin flags: Malakor no devuelve el encuentro base');
  }
  if (resolveEncounterVariant('s2_boss_malakor', { malakorHacked: true }).id !== 's2_boss_malakor_hacked') {
    errors.push('malakorHacked: no devuelve la variante hackeada');
  }
  if (resolveEncounterVariant('s2_boss_malakor', { malakorHacked: false }).id !== 's2_boss_malakor') {
    errors.push('malakorHacked=false: devuelve la variante');
  }
  if (resolveEncounterVariant('s3_boss_singularity', {}).id !== 's3_boss_singularity') {
    errors.push('sin flags: la Singularidad no devuelve el encuentro base');
  }
  if (resolveEncounterVariant('s3_boss_singularity', { singularityMapped: true }).id !== 's3_boss_singularity_mapped') {
    errors.push('singularityMapped: no devuelve la variante cartografiada');
  }
  if (resolveEncounterVariant('s1_boss_nexus', { malakorHacked: true }).id !== 's1_boss_nexus') {
    errors.push('NEXUS-9 no debe tener variantes');
  }
  if (resolveEncounterVariant('s1_n_patrol', { malakorHacked: true }).id !== 's1_n_patrol') {
    errors.push('un encuentro normal no debe cambiar con los flags');
  }

  // Both bosses of a sector are reachable from the seed alone, and hosting
  // Echo-4 pins the one her story is about.
  for (const sector of SECTORS) {
    const free = new Set<string>();
    const hosted = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
      const draw = (flags: StoryFlags) =>
        generateFloorChoices(sector.id, 6, createRng(hashSeed(seed, sector.id, 6)), 0, flags)[0].encounterId!;
      free.add(draw({}));
      hosted.add(draw({ echo: 'hosted' }));
    }
    if (free.size !== 2) errors.push(`sector ${sector.id}: 40 semillas sólo dan ${[...free].join(', ')}`);
    if (sector.id > 1 && hosted.size !== 1) errors.push(`sector ${sector.id}: Echo-4 alojada no fija el jefe`);
  }

  // The boss node of floor 6 uses the resolved variant.
  const plain = generateFloorChoices(2, 6, createRng(hashSeed(8, 2, 6)), 0, { echo: 'hosted' })[0];
  const swapped = generateFloorChoices(2, 6, createRng(hashSeed(8, 2, 6)), 0, { malakorHacked: true })[0];
  if (plain.encounterId !== 's2_boss_malakor') errors.push('la planta 6 sin flags no usa el jefe base');
  if (swapped.encounterId !== 's2_boss_malakor_hacked') errors.push('la planta 6 no aplica la variante');
  if (swapped.enemyCount !== 2) errors.push(`la variante hackeada muestra ${swapped.enemyCount} enemigos (esperados 2)`);
  return errors;
});

// ----------------------------------------------------------------------------
// 17. Alert scaling and weapons
// ----------------------------------------------------------------------------

check('instantiateEncounter scales attack and HP by 3% per alert level', () => {
  const errors: string[] = [];
  const rng = createRng(hashSeed('alert'));
  const templateHp = ENEMY_DATABASE.OVERSEER_NEXUS.maxHp;
  const ids = ['s1_n_patrol', 's1_boss_nexus', 's2_boss_malakor', 's3_boss_singularity', 's1_e_sentinel'];

  for (const id of ids) {
    const room = getEncounter(id), base = room.enemyIds.map(e => ENEMY_DATABASE[e]), sector = hostilityOf(room.sectorId, room.tier === 'BOSS');
    for (const alert of [0, 1, 3, 5]) {
      const factor = sector.attack * (1 + 0.03 * alert), healthFactor = sector.health * (1 + 0.03 * alert);
      const scaled = instantiateEncounter(id, 0, rng, alert);
      scaled.forEach((enemy, index) => {
        const want = Math.round(base[index].maxHp * healthFactor);
        if (enemy.maxHp !== want) errors.push(`${id} alerta ${alert}: HP ${enemy.maxHp}, esperado ${want}`);
        if (enemy.hp !== enemy.maxHp) errors.push(`${id} alerta ${alert}: hp != maxHp`);
        base[index].intentSequence.forEach((intent, i) => {
          if (intent.type !== 'ATTACK') return;
          const expected = Math.round((intent.value || 0) * factor);
          if (enemy.intentSequence[i].value !== expected) {
            errors.push(`${id} alerta ${alert}: daño ${enemy.intentSequence[i].value}, esperado ${expected}`);
          }
          if ((enemy.intentSequence[i].description || '').indexOf(String(expected)) < 0) {
            errors.push(`${id} alerta ${alert}: la descripción del intent no muestra ${expected}`);
          }
        });
        (base[index].phases || []).forEach((phase, phaseIndex) => {
          phase.intentSequence.forEach((intent, i) => {
            if (intent.type !== 'ATTACK') return;
            const expected = Math.round((intent.value || 0) * factor);
            const got = ((enemy.phases || [])[phaseIndex] || phase).intentSequence[i].value;
            if (got !== expected) errors.push(`${id} alerta ${alert} fase ${phaseIndex}: ${got} != ${expected}`);
          });
        });
      });
    }
  }

  // Alert 5 = +15% HP exactly (v4 balance pass, was +20%), level clamped 0..5.
  const nexus = instantiateEncounter('s1_boss_nexus', 0, rng, 0)[0];
  const nexus5 = instantiateEncounter('s1_boss_nexus', 0, rng, 5)[0];
  const nexus9 = instantiateEncounter('s1_boss_nexus', 0, rng, 9)[0];
  const nexusNegative = instantiateEncounter('s1_boss_nexus', 0, rng, -3)[0];
  if (nexus5.maxHp !== Math.round(templateHp * (hostilityOf(1, true).health * 1.15))) {
    errors.push(`alerta 5: HP ${nexus5.maxHp}, esperado ${Math.round(templateHp * (hostilityOf(1, true).health * 1.15))}`);
  }
  if (nexus9.maxHp !== nexus5.maxHp) errors.push('la alerta no se limita a 5');
  if (nexusNegative.maxHp !== nexus.maxHp) errors.push('una alerta negativa no debe escalar nada');

  // Alert is applied on top of corruption, and never mutates the templates.
  const corrupted = instantiateEncounter('s1_boss_nexus', 3, rng, 0)[0];
  const both = instantiateEncounter('s1_boss_nexus', 3, rng, 5)[0];
  if (Math.abs(both.maxHp - corrupted.maxHp * 1.15) > 1) {
    errors.push(`corrupción 3 + alerta 5: HP ${both.maxHp}, esperado ${Math.round(corrupted.maxHp * 1.15)}`);
  }
  if (ENEMY_DATABASE.OVERSEER_NEXUS.maxHp !== templateHp) errors.push('la escala de alerta mutó la plantilla compartida');
  return errors;
});

check('every weapon has a forge price and the shop offers a different one', () => {
  const errors: string[] = [];
  const expectedPrices: Record<string, number> = {
    GAUSS_SIDEARM: 90,
    PLASMA_CLAYMORE: 90,
    NANITE_INJECTOR: 90,
    VOID_HARVESTER: 90,
    RAILGUN_SNIPER: 110,
    TESLA_DISRUPTOR: 100
  };
  for (const id of Object.keys(WEAPONS)) {
    const weapon = WEAPONS[id];
    if (weapon.id !== id) errors.push(`${id}: weapon.id = "${weapon.id}"`);
    if (typeof weapon.costInShop !== 'number' || weapon.costInShop <= 0) {
      errors.push(`${id}: costInShop inválido (${weapon.costInShop})`);
    } else if (expectedPrices[id] && weapon.costInShop !== expectedPrices[id]) {
      errors.push(`${id}: costInShop ${weapon.costInShop}, esperado ${expectedPrices[id]}`);
    }
  }
  for (const characterClass of CHARACTER_CLASSES) {
    if (!WEAPONS[characterClass.weapon.id]) errors.push(`${characterClass.id}: arma fuera del catálogo`);
  }

  let offered = 0;
  const trials = 400;
  for (let seed = 0; seed < trials; seed++) {
    const classId = CLASS_IDS[seed % CLASS_IDS.length];
    const current = 'GAUSS_SIDEARM';
    const inventory = generateShopInventory(createRng(hashSeed(seed, 'weapon')), classId, [], current);
    if (inventory.enchantOffers === undefined) errors.push(`semilla ${seed}: sin enchantOffers`);
    if (inventory.enchantOffers && Object.keys(inventory.enchantOffers).length !== 0) {
      errors.push(`semilla ${seed}: enchantOffers no arranca vacío`);
    }
    if (inventory.weapon === undefined) errors.push(`semilla ${seed}: weapon undefined (debe ser Weapon | null)`);
    if (inventory.weapon) {
      offered++;
      if (inventory.weapon.id === current) errors.push(`semilla ${seed}: ofrece el arma que ya llevas`);
      if (!WEAPONS[inventory.weapon.id]) errors.push(`semilla ${seed}: arma desconocida ${inventory.weapon.id}`);
    }
  }
  const noneRate = 1 - offered / trials;
  if (noneRate < 0.2 || noneRate > 0.4) errors.push(`visitas sin arma: ${(noneRate * 100).toFixed(1)}% (esperado ~30%)`);
  return errors;
});

// ----------------------------------------------------------------------------
// Summary + balance table
// ----------------------------------------------------------------------------

console.log('');
for (const sector of ALL_SECTORS) {
  const normals = getEncountersForSector(sector.id, 'NORMAL');
  const hp = normals.map(e => e.enemyIds.reduce((sum, id) => sum + (ENEMY_DATABASE[id]?.maxHp || 0), 0));
  const enemies = ALL_ENEMIES.filter(e => e.sectorTier === sector.id);
  console.log(
    `  sector ${sector.id}: ${enemies.length} enemigos, ` +
      `${normals.length} NORMAL (HP ${Math.min(...hp)}–${Math.max(...hp)}), ` +
      `${getEncountersForSector(sector.id, 'ELITE').length} ELITE, ` +
      `${getEncountersForSector(sector.id, 'BOSS').length} BOSS`
  );
}
console.log(
  `  catálogo: ${ALL_CARDS.length} cartas ` +
    `(${ALL_CARDS.filter(c => c.target === 'ALL_ENEMIES').length} de área, ` +
    `${ALL_CARDS.filter(c => (c.keywords || []).indexOf('COMBO') >= 0).length} combo), ` +
    `${Object.keys(TALENTS).length} talentos, ${ALL_ENEMIES.length} enemigos, ` +
    `${ALL_ENCOUNTERS.length} encuentros`
);

console.log(`\n${passed} comprobaciones ok, ${failed} fallidas`);
process.exit(failed > 0 ? 1 : 0);
