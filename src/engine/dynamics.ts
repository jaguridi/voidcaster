// The rules added by the two expansions. Every text that quotes one of these
// numbers imports it from here, so cards, tooltips and engine cannot disagree.

/** PRESSURE never decays. Reaching the limit spends it and the bearer implodes. */
export const PRESSURE_LIMIT = 10;
export const IMPLOSION_DAMAGE = 15;
/** `IMPLODE` cards: pierce damage per point of PRESSURE spent. */
export const FORCED_IMPLOSION_PER_STACK = 2;
/** Energy left when the turn ends lets the player's own PRESSURE out. */
export const VENT_PER_ENERGY = 2;

/** Cards waiting to repeat themselves; one more drops the oldest. */
export const MAX_ECHOES = 3;

/** Every this many turns the night starts again and everyone gets back part of what they lost. */
export const ALARM_EVERY = 4;
export const ALARM_REWIND = 0.5;

/** What a story adds to every one of its fights. */
export interface CombatRules {
  /** PRESSURE the player gains at the start of each turn after the first. */
  depth?: number;
  /** Turns between alarms. */
  alarm?: number;
  /** Difficulty of this fight, for whoever is called in after it starts. */
  reinforcements?: { attack: number; health: number };
}

// Subclass passives -----------------------------------------------------------
export const TIGHT_LINE_PRESSURE = 2;
export const DOUBLE_TAKE_ATTACK = 2;
export const PRESSURE_HULL = 3;
export const ETERNAL_GUARD_SHIELD = 14;
/** Both, so the colony also feeds on the Corrosion talents of its class. */
export const SYMBIOSIS_PRESSURE = 2;
export const SYMBIOSIS_CORROSION = 2;
export const SYMBIOSIS_HEAL = 1;
export const WINDING_ENERGY = 1;
export const FLOODED_LUNGS_PRESSURE = 2;
export const PREVIOUS_DEATH = { below: 0.3, heal: 10, cloak: 1 };
