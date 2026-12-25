// Single place that turns content ids into image URLs.
// Every function returns ordered candidates for ArtImage: the painted raster
// (only when it exists, see artIndex.ts) and the code-native SVG as a fallback.
import { ART_INDEX } from './artIndex';
import { signalArt } from './signalArt';

/** Encounter variants reuse the painting of the enemy they derive from. */
const ENEMY_ALIAS: Record<string, string> = {
  sentinel_mech_escort: 'sentinel_mech',
  warlord_malakor_hacked: 'warlord_malakor',
  singularity_core_mapped: 'singularity_core',
  hull_hatchling: 'vent_crawler',
  choir_voice: 'void_wraith',
  lamprey_fry: 'hull_lamprey',
  learned_voice: 'drowned_echo'
};
const slug = (id: string): string => String(id || '').trim().toLowerCase();
const enemySlug = (id: string): string => ENEMY_ALIAS[slug(id)] ?? slug(id);
const url = (key: string): string => `${import.meta.env?.BASE_URL ?? '/'}art/${key}.webp`;

/** URL of a painted asset, or undefined when that file does not exist. */
export function raster(key: string): string | undefined {
  return ART_INDEX[key] ? url(key) : undefined;
}
/** Width divided by height of a painted asset (1 when unknown). */
export function aspect(key: string): number {
  const size = ART_INDEX[key];
  return size ? size[0] / size[1] : 1;
}
const candidates = (dir: string, id: string): string[] => {
  const name = slug(id);
  if (!name) return [];
  const painted = raster(`${dir}/${name}`);
  return painted ? [painted, signalArt(dir, name)] : [signalArt(dir, name)];
};

export const cardArt = (baseId: string): string[] => candidates('cards', baseId);
export const enemyArt = (enemyId: string): string[] => candidates('enemies', enemySlug(enemyId));
export const classArt = (avatarImage: string): string[] => candidates('classes', avatarImage);
export const npcArt = (speakerAvatarId: string): string[] => candidates('npcs', speakerAvatarId);
export const eventScene = (image: string): string[] => candidates('events', image);
export const weaponArt = (id: string): string[] => candidates('weapons', id);
export const implantArt = (id: string): string[] => candidates('implants', id);
export const sectorBackdrop = (sectorId: number): string[] =>
  Number.isFinite(sectorId) ? candidates('sectors', `sector_${sectorId}`) : [];

/** Cut-out figure for the combat stage; undefined means "use the framed fallback". */
export const enemyCutout = (enemyId: string): string | undefined => raster(`enemies/${enemySlug(enemyId)}`);
export const enemyAspect = (enemyId: string): number => aspect(`enemies/${enemySlug(enemyId)}`);
export const operatorCutout = (avatarImage: string): string | undefined => raster(`operators/${slug(avatarImage)}`);
/** Full-screen scenes: title, map_<sector>, story_<expansion>, victory, defeat, rest, forge, lab, levelup, pact. */
export const scene = (name: string): string | undefined => raster(`scenes/${slug(name)}`);
