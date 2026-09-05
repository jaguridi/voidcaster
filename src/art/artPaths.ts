// Pure, local SVG data URLs. Preserve the candidate-array interface used by
// ArtImage so bespoke illustrations can later be added per content ID.
// The legacy art manifest and JPG files remain available as production references.
import { signalArt } from './signalArt';

/** Manifest ids are SCREAMING_SNAKE; files are the same string lowercased. */
const slug = (id: string): string => String(id || '').trim().toLowerCase();

/** One deterministic illustration; no requests to missing or remote assets. */
const candidates = (dir: string, name: string): string[] => {
  const file = slug(name);
  if (!file) return [];
  return [signalArt(dir, file)];
};

/** Card illustration (5:4). `baseId` is the card template id, not the instance id. */
export function cardArt(baseId: string): string[] {
  return candidates('cards', baseId);
}

/** Enemy / elite / boss portrait (1:1), keyed by the enemy template id. */
export function enemyArt(enemyId: string): string[] {
  return candidates('enemies', enemyId);
}

/** Wide boss scene for the boss intro overlay. */
export function bossScene(enemyId: string): string[] {
  const file = slug(enemyId);
  if (!file) return [];
  return [signalArt('events', file)];
}

/** Class avatar, keyed by `CharacterClass.avatarImage` (already snake_case). */
export function classArt(avatarImage: string): string[] {
  return candidates('classes', avatarImage);
}

/** NPC hologram, keyed by `StoryEvent.speakerAvatarId`. */
export function npcArt(speakerAvatarId: string): string[] {
  return candidates('npcs', speakerAvatarId);
}

/** Event banner (16:9), keyed by `StoryEvent.image`. */
export function eventScene(image: string): string[] {
  return candidates('events', image);
}

/** Sector backdrop (16:9), keyed by the numeric sector id. */
export function sectorBackdrop(sectorId: number): string[] {
  if (!Number.isFinite(sectorId)) return [];
  return candidates('sectors', `sector_${sectorId}`);
}

/** Weapon thumbnail, keyed by the weapon id. */
export function weaponArt(id: string): string[] {
  return candidates('weapons', id);
}

/** Implant thumbnail, keyed by the implant id. */
export function implantArt(id: string): string[] {
  return candidates('implants', id);
}
