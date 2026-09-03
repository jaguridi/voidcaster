// ============================================================================
// VOIDCASTER v4 — art path helpers (SPEC-v4 §6 / §10, owner: UI).
// ----------------------------------------------------------------------------
// Pure functions: they only build URLs, they never touch the network or the
// filesystem. Every helper returns an ORDERED list of candidate URLs; the first
// one that actually loads wins (see `components/common/ArtImage.tsx`). The
// order is always `.webp` first (the format the art bible generates) and then
// `.jpg`, so the three hand-made JPGs shipped since v2 keep working while the
// generated webp set is still missing.
//
// Paths mirror `docs/art-bible/art-manifest.json`, where the `file` field is a
// project-relative path under `public/`; Vite serves `public/images/x.webp` as
// `/images/x.webp`, so the manifest path minus the `public` prefix is the URL.
// ============================================================================

/** `public/images/cards/kinetic_strike.webp` -> `/images/cards/kinetic_strike.webp`. */
const BASE = '/images';

/** Manifest ids are SCREAMING_SNAKE; files are the same string lowercased. */
const slug = (id: string): string => String(id || '').trim().toLowerCase();

/** webp first (generated art), jpg second (legacy hand-made assets). */
const candidates = (dir: string, name: string, extras: string[] = []): string[] => {
  const file = slug(name);
  if (!file) return [];
  return [`${BASE}/${dir}/${file}.webp`, `${BASE}/${dir}/${file}.jpg`, ...extras];
};

/** Card illustration (5:4). `baseId` is the card template id, not the instance id. */
export function cardArt(baseId: string): string[] {
  return candidates('cards', baseId);
}

/** Enemy / elite / boss portrait (1:1), keyed by the enemy template id. */
export function enemyArt(enemyId: string): string[] {
  return candidates('enemies', enemyId);
}

/**
 * Wide boss scene (16:9) for the boss intro overlay. Falls back to the square
 * boss portrait so a boss with only a portrait still gets an intro image.
 */
export function bossScene(enemyId: string): string[] {
  const file = slug(enemyId);
  if (!file) return [];
  return [
    `${BASE}/enemies/${file}_wide.webp`,
    `${BASE}/enemies/${file}_wide.jpg`,
    ...enemyArt(enemyId)
  ];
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
