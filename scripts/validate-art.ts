// ============================================================================
// VOIDCASTER 3.0 — painted art coverage.
// Run with:  node scripts/run-ts.cjs scripts/validate-art.ts [--list]
//
// Two different things are checked:
//  1. src/art/artIndex.ts and public/art agree (a mismatch is an ERROR: the UI
//     would request a missing file, or ship one it never shows).
//  2. Every content id has a painting (INFORMATIONAL: signalArt draws the rest).
// ============================================================================
import * as fs from 'node:fs';
import * as path from 'node:path';
import { ART_INDEX } from '../src/art/artIndex';
import { cardArt, classArt, enemyArt, enemyCutout, eventScene, implantArt, npcArt, operatorCutout, scene, sectorBackdrop, weaponArt } from '../src/art/artPaths';
import { CARD_DATABASE } from '../src/data/cards';
import { STORIES } from '../src/data/stories';
import { SUBCLASSES } from '../src/data/subclasses';
import { CHARACTER_CLASSES } from '../src/data/classes';
import { ENEMY_DATABASE } from '../src/data/enemies';
import { STORY_EVENTS } from '../src/data/events';
import { IMPLANTS_DATABASE } from '../src/data/implants';
import { WEAPONS } from '../src/data/weapons';

const root = path.resolve(__dirname, '..');
const artDir = path.join(root, 'public', 'art');
const listAll = process.argv.includes('--list');

const walk = (dir: string): string[] => fs.existsSync(dir)
  ? fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)])
  : [];
const files = walk(artDir);
const onDisk = new Set(files.map(f => path.relative(artDir, f).replace(/\\/g, '/').replace(/\.webp$/, '')));
const indexed = Object.keys(ART_INDEX);
const broken = indexed.filter(key => !onDisk.has(key));
const orphan = [...onDisk].filter(key => !(key in ART_INDEX));

const painted = (sources: string[] | string | undefined): boolean => (Array.isArray(sources) ? sources : [sources ?? '']).some(s => s.includes('art/') && s.endsWith('.webp'));
const events = Object.values(STORY_EVENTS);
const groups: Record<string, Array<[string, boolean]>> = {
  cartas: Object.keys(CARD_DATABASE).map(id => [id, painted(cardArt(id))]),
  enemigos: Object.keys(ENEMY_DATABASE).map(id => [id, painted(enemyArt(id)) && !!enemyCutout(id)]),
  operadores: [...CHARACTER_CLASSES, ...SUBCLASSES].map(c => [c.id, painted(classArt(c.avatarImage)) && !!operatorCutout(c.avatarImage)]),
  eventos: [...new Set(events.map(e => e.image))].map(id => [id, painted(eventScene(id))]),
  personajes: [...new Set(events.filter(e => e.speakerName).map(e => e.speakerAvatarId ?? 'ai_core'))].map(id => [id, painted(npcArt(id))]),
  implantes: Object.keys(IMPLANTS_DATABASE).map(id => [id, painted(implantArt(id))]),
  armas: Object.keys(WEAPONS).map(id => [id, painted(weaponArt(id))]),
  sectores: STORIES.flatMap(s => s.sectors).map(id => [`sector_${id}`, painted(sectorBackdrop(id))]),
  escenas: [...new Set(['title', 'rest', 'forge', 'victory', 'defeat', 'levelup', 'pact', 'lab', ...STORIES.flatMap(s => [s.scene, s.victoryScene, ...s.sectors.map(id => `map_${id}`)])])].map(id => [id, painted(scene(id))])
};

console.log('VOIDCASTER — cobertura del arte pintado');
let total = 0, done = 0;
for (const [name, items] of Object.entries(groups)) {
  const missing = items.filter(([, ok]) => !ok).map(([id]) => id);
  total += items.length; done += items.length - missing.length;
  console.log(`  ${name.padEnd(11)} ${String(items.length - missing.length).padStart(3)}/${String(items.length).padEnd(3)}  ${missing.length ? `faltan ${missing.length}: ${(listAll ? missing : missing.slice(0, 4)).join(', ')}${!listAll && missing.length > 4 ? '…' : ''}` : 'completo'}`);
}
const mb = files.reduce((sum, f) => sum + fs.statSync(f).size, 0) / 1e6;
console.log(`\n  total: ${done}/${total}. En disco: ${files.length} archivos, ${mb.toFixed(1)} MB.`);
if (done < total) console.log('  Lo que falta se dibuja con el arte vectorial de reserva (signalArt).');
if (broken.length) console.error(`  ERROR: el índice nombra archivos que no existen: ${broken.join(', ')}`);
if (orphan.length) console.error(`  ERROR: hay archivos fuera del índice: ${orphan.join(', ')}`);
process.exit(broken.length || orphan.length ? 1 : 0);
