// Stage presence of each enemy: height as a percentage of the combat stage, and
// whether it hovers instead of standing on the floor.
import type { EnemyTemplate } from '../types/game';

interface Figure { height: number; float?: boolean }
const FIGURES: Record<string, Figure> = {
  DOCK_LOADER: { height: 66 },
  DOCK_WELDER: { height: 34 },
  EMPTY_SUIT: { height: 60 },
  MAINTENANCE_BOT: { height: 42 },
  SECURITY_DRONE: { height: 25, float: true },
  SECURITY_DRONE_MK2: { height: 30, float: true },
  RUST_TURRET: { height: 44 },
  VENT_CRAWLER: { height: 48 },
  NEXUS_SENTRY: { height: 40, float: true },
  SCRAP_MEDIC: { height: 54 },
  VOID_WRAITH: { height: 60, float: true },
  SINGULARITY_CORE: { height: 74, float: true },
  SINGULARITY_CORE_MAPPED: { height: 74, float: true },
  HULL_HATCHLING: { height: 30 },
  CHOIR_VOICE: { height: 46, float: true },
  NEON_RONIN: { height: 60 },
  ECLIPSE_SERAPH: { height: 74, float: true },
  HULL_MATRIARCH: { height: 70 },
  CREW_CHOIR: { height: 80 }
};
export function figureOf(enemy: EnemyTemplate): Figure {
  return FIGURES[enemy.id] ?? { height: enemy.isBoss ? 76 : enemy.isElite ? 66 : enemy.isSummon ? 42 : 56 };
}
