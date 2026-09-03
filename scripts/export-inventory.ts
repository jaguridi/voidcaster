// Exports the full content inventory (cards, enemies, classes, weapons, implants,
// talents, events, sectors) as JSON for documentation tooling such as the art bible.
// Usage: node scripts/run-ts.cjs scripts/export-inventory.ts [outfile.json]

import { writeFileSync } from 'node:fs';
import { CARD_DATABASE } from '../src/data/cards';
import { ENEMY_DATABASE } from '../src/data/enemies';
import { ENCOUNTER_DATABASE } from '../src/data/encounters';
import { CHARACTER_CLASSES } from '../src/data/classes';
import { WEAPONS } from '../src/data/weapons';
import { IMPLANTS_DATABASE } from '../src/data/implants';
import { TALENTS } from '../src/data/talents';
import { STORY_EVENTS } from '../src/data/events';
import { SECTORS } from '../src/data/sectors';

const cards = Object.values(CARD_DATABASE).map(c => ({
  baseId: c.baseId,
  name: c.name,
  energyType: c.energyType,
  type: c.type,
  rarity: c.rarity,
  target: c.target,
  energyCost: c.energyCost,
  damage: c.damage,
  hits: c.hits,
  shield: c.shield,
  heal: c.heal,
  keywords: c.keywords,
  statusesApplied: c.statusesApplied,
  selfStatusesApplied: c.selfStatusesApplied,
  description: c.description,
  flavorText: c.flavorText
}));

const enemies = Object.values(ENEMY_DATABASE).map(e => ({
  id: e.id,
  name: e.name,
  title: e.title,
  sectorTier: e.sectorTier,
  portrait: e.portrait,
  isElite: !!e.isElite,
  isBoss: !!e.isBoss,
  maxHp: e.maxHp,
  shield: e.shield,
  tags: e.tags,
  quote: e.quote,
  intents: (e.phases?.flatMap(p => p.intentSequence) ?? e.intentSequence).map(i => i.description),
  phases: e.phases?.map(p => p.name)
}));

const encounters = Object.values(ENCOUNTER_DATABASE).map(e => ({
  id: e.id,
  sectorId: e.sectorId,
  tier: e.tier,
  name: e.name,
  description: e.description,
  enemyIds: e.enemyIds
}));

const classes = CHARACTER_CLASSES.map(c => ({
  id: c.id,
  name: c.name,
  title: c.title,
  archetype: c.archetype,
  description: c.description,
  primaryEnergy: c.primaryEnergy,
  weapon: c.weapon.name,
  passiveName: c.passiveName,
  passiveDescription: c.passiveDescription,
  avatarImage: c.avatarImage,
  themeColor: c.themeColor
}));

const weapons = Object.values(WEAPONS).map(w => ({
  id: w.id,
  name: w.name,
  description: w.description,
  energyType: w.energyType,
  flavor: w.flavor
}));

const implants = Object.values(IMPLANTS_DATABASE).map(i => ({
  id: i.id,
  name: i.name,
  description: i.description,
  rarity: i.rarity,
  icon: i.icon
}));

const talents = Object.values(TALENTS).map(t => ({
  id: t.id,
  name: t.name,
  description: t.description,
  classId: t.classId,
  tier: t.tier,
  icon: t.icon
}));

const events = Object.values(STORY_EVENTS).map(ev => ({
  id: ev.id,
  title: ev.title,
  location: ev.location,
  speakerName: ev.speakerName,
  speakerTitle: ev.speakerTitle,
  speakerAvatarId: ev.speakerAvatarId,
  image: ev.image,
  description: ev.description
}));

const sectors = SECTORS.map(s => ({
  id: s.id,
  name: s.name,
  subtitle: s.subtitle,
  description: s.description,
  bossId: s.bossId
}));

const inventory = { cards, enemies, encounters, classes, weapons, implants, talents, events, sectors };
const out = process.argv[2] || 'content-inventory.json';
writeFileSync(out, JSON.stringify(inventory, null, 2));
console.log(
  `cards ${cards.length}, enemies ${enemies.length}, encounters ${encounters.length}, classes ${classes.length}, ` +
    `weapons ${weapons.length}, implants ${implants.length}, talents ${talents.length}, events ${events.length}, sectors ${sectors.length} -> ${out}`
);
