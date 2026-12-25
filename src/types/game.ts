// ============================================================================
// VOIDCASTER v4 — shared type contract
// See docs/SPEC-v3.md and docs/SPEC-v4.md for the semantics behind every field.
// ============================================================================

export type EnergyType = 'KINETIC' | 'PLASMA' | 'CYBER' | 'VOID' | 'NEUTRAL';

export type CardRarity = 'COMMON' | 'UNCOMMON' | 'RARE' | 'LEGENDARY';

export type CardType = 'ATTACK' | 'PROTOCOL' | 'DEPLOYABLE' | 'TACTICAL' | 'IMPLANT' | 'MALWARE';

/** ENEMY = selected target; ALL_ENEMIES = every living enemy; SELF = no target. */
export type TargetType = 'ENEMY' | 'SELF' | 'ALL_ENEMIES';

export type CardKeyword =
  | 'RETAIN'      // Stays in hand at turn end
  | 'PURGE'       // Exhausted for the rest of combat when played
  | 'OVERCHARGE'  // (declared, unused)
  | 'COMBO'       // Bonus (comboBonus) if another card was played earlier this turn
  | 'SURGE'       // (declared, unused)
  | 'EXECUTE'     // Double damage if target HP below executeThreshold (default 30%)
  | 'SIPHON'      // Heals 30% of HP damage dealt
  | 'PIERCE'      // Ignores shield
  | 'ECHO';       // Repeats itself for free at the start of the next player turn

export type StatusEffectType =
  | 'SHIELD'
  | 'BURN'          // DoT that bypasses shield; decays 1 per tick
  | 'SHOCK'         // Target takes +50% damage (enemy) / +25% (player); consumed per attack action
  | 'CORROSION'     // DoT that hits shield first; decays 1 per tick
  | 'CLOAK'         // Evades one hit per stack
  | 'OVERCLOCK'     // Added to the next attack's first hit, then reset
  | 'FOCUS'         // +1 energy next turn per stack (player only)
  | 'VULNERABLE'    // Takes +25% damage; decays 1 per round
  | 'WEAK'          // Deals -25% damage; decays 1 per round
  | 'REGENERATION'  // Player: heal stacks at turn start, then -1
  | 'STUN'          // Enemy: skips next action per stack (bosses immune)
  | 'THORNS'        // Player: attackers take this much pierce damage per connecting hit
  | 'PRESSURE';     // Never decays; at PRESSURE_LIMIT the bearer implodes (see engine/dynamics.ts)

export interface StatusEffectState {
  type: StatusEffectType;
  value: number;
}

export type ConditionType =
  | 'TARGET_SHIELDED'
  | 'TARGET_BURNING'
  | 'TARGET_CORRODED'
  | 'TARGET_SHOCKED'
  | 'TARGET_LOW_HP'
  | 'SELF_LOW_HP'
  | 'TARGET_PRESSURED'
  | 'FIRST_CARD';   // no other card was played before this one this turn

export interface ConditionalBonus {
  condition: ConditionType;
  /** For *_LOW_HP conditions: fraction of max HP (default 0.5). */
  threshold?: number;
  /** Added to each hit before multipliers. */
  bonusDamage?: number;
  /** Applied to each hit after bonusDamage (2 = double). */
  multiplier?: number;
}

export type CustomEffectId =
  | 'GLITCH_CASCADE'  // double target CORROSION and SHOCK (pre-hit values)
  | 'SYSTEM_PURGE'    // remove one negative status from the player
  | 'FIREWALL'        // +1 debuff immunity charge
  | 'SCRAP_MAGNET'    // +12 credits gained this combat
  | 'FIREWALL_BURST' // drawCards only if the player owns >= 1 implant
  | 'IMPLODE'         // spends the target's PRESSURE: pierce damage per stack
  | 'TRANSFER_PRESSURE' // moves the player's own PRESSURE to the target
  | 'REWIND'          // heals half of the HP lost since the end of the last player turn
  | 'RECALL';         // returns the last card of the discard pile to the hand

/** Content that only exists in its own story, or for the subclasses that carry it elsewhere. */
export type ExpansionId = 'FOSA' | 'BUCLE';

// ----------------------------------------------------------------------------
// v4: enchantments and deployables
// ----------------------------------------------------------------------------

/** Enchantments are baked into the card fields by data helpers; the engine has no enchantment logic. */
export type EnchantmentId =
  | 'ENCH_DAMAGE'      // +3 damage per hit
  | 'ENCH_SHIELD'      // +4 shield
  | 'ENCH_CHEAP'       // costs 1 less
  | 'ENCH_DRAW'        // +1 draw when played
  | 'ENCH_RETAIN'      // gains RETAIN
  | 'ENCH_PIERCE'      // attack gains PIERCE
  | 'ENCH_VULNERABLE'  // applies 1 VULNERABLE to its target(s)
  | 'ENCH_ENERGY'      // +1 energy when played, gains PURGE
  | 'ENCH_AREA'        // attack becomes ALL_ENEMIES at 75% damage
  | 'ENCH_SIPHON';     // attack gains SIPHON

export interface EnchantmentDefinition {
  id: EnchantmentId;
  name: string;
  description: string;
  icon: string;
}

/** A persistent unit created by a DEPLOYABLE card; acts at the start of the player's turn. */
export interface DeployableSpec {
  name: string;
  icon: string;
  /** Number of player turns the unit stays deployed. */
  turns: number;
  shieldPerTurn?: number;
  healPerTurn?: number;
  /** One hit on the selected target per turn (cloak can evade it). */
  damagePerTurn?: number;
  targetStatusPerTurn?: StatusEffectState;
  selfStatusPerTurn?: StatusEffectState;
}

export interface DeployedUnit {
  instanceId: string;
  cardBaseId: string;
  spec: DeployableSpec;
  turnsLeft: number;
}

export interface Weapon {
  expansion?: ExpansionId;
  id: string;
  name: string;
  description: string;
  energyCost: number;
  energyType: EnergyType;
  /** Turns of unavailability after use (0 = usable every turn, 1 = every other turn). */
  cooldown: number;
  currentCooldown: number;
  damage?: number;
  shield?: number;
  statusType?: StatusEffectType;
  statusValue?: number;
  pierce?: boolean;
  /** Flat self-heal on use. */
  heal?: number;
  icon: string;
  flavor: string;
  /** Forge price (default 90). */
  costInShop?: number;
}

export interface Card {
  /** Unique instance id (per copy). */
  id: string;
  baseId: string;
  name: string;
  level: number; // 0 = base, 1 = +1, 2 = +2
  energyCost: number;
  energyType: EnergyType;
  type: CardType;
  rarity: CardRarity;
  target: TargetType;
  description: string;
  keywords?: CardKeyword[];
  /** Damage PER HIT. */
  damage?: number;
  /** Number of separate hits (default 1). */
  hits?: number;
  shield?: number;
  /** Applied to the target (each living enemy for ALL_ENEMIES). */
  statusesApplied?: StatusEffectState[];
  selfStatusesApplied?: StatusEffectState[];
  drawCards?: number;
  energyGain?: number;
  /** > 0 heals; < 0 is an HP sacrifice that bypasses shield and cloak. */
  heal?: number;
  /** Heal applied only when the player is below 50% HP. */
  healOnlyWhenLowHp?: boolean;
  /** Heal when this card's hits kill an enemy. */
  healOnKill?: number;
  /** Removes this much of the player's own PRESSURE. */
  vent?: number;
  expansion?: ExpansionId;
  conditionalBonus?: ConditionalBonus;
  /** EXECUTE threshold as a fraction of max HP (default 0.3). */
  executeThreshold?: number;
  /** Applied when the COMBO keyword condition holds. */
  comboBonus?: { damage?: number; shield?: number; draw?: number };
  customEffectId?: CustomEffectId;
  /** v4: deploys a persistent unit in addition to the instant effects. */
  deployable?: DeployableSpec;
  /** v4: the enchantment baked into this instance (display/validation only). */
  enchantment?: EnchantmentId;
  flavorText?: string;
  icon?: string;
  costInShop?: number;
}

export interface CharacterClass {
  /** Base class. Subclasses keep it, so talents, affinities and class options still apply. */
  id: string;
  /** Set when a specialization replaces the passive, the weapon and the starting deck. */
  subclass?: string;
  name: string;
  title: string;
  archetype: string;
  description: string;
  maxHp: number;
  startingShield: number;
  primaryEnergy: EnergyType;
  weapon: Weapon;
  startingDeck: string[]; // Card baseIds
  passiveName: string;
  passiveDescription: string;
  icon: string;
  avatarImage: string;
  themeColor: string;
  glowColor: string;
}

// ----------------------------------------------------------------------------
// Enemies & encounters
// ----------------------------------------------------------------------------

export type IntentType =
  | 'ATTACK'
  | 'DEFEND'
  | 'BUFF'
  | 'DEBUFF'
  | 'CHARGE'
  | 'SUMMON'
  | 'HEAL'
  | 'STUN'
  | 'MALWARE';

export interface EnemyIntent {
  type: IntentType;
  /** ATTACK: damage per hit; DEFEND: shield; HEAL: HP; MALWARE: copies. */
  value?: number;
  /** ATTACK only, default 1. */
  hits?: number;
  /** ATTACK ignores player shield. */
  pierce?: boolean;
  /** ATTACK: extra damage per hit for every card the player played this turn. */
  perCard?: number;
  /** ATTACK/DEBUFF: applied to the player. BUFF/CHARGE: applied to self (and allies if buffAllies). */
  statusType?: StatusEffectType;
  statusValue?: number;
  /** SUMMON: enemy template id. MALWARE: card baseId (default MALWARE_GLITCH). */
  summonId?: string;
  /** DEFEND/BUFF/CHARGE/HEAL also affect living allies. */
  buffAllies?: boolean;
  description: string;
  icon: string;
  color: string;
}

export interface EnemyPhase {
  name: string;
  /** Phase activates when hp <= hpThreshold * maxHp. Phase 0 uses 1. */
  hpThreshold: number;
  intentSequence: EnemyIntent[];
  onEnterLog?: string;
  onEnterShield?: number;
  onEnterStatuses?: StatusEffectState[];
}

export interface EnemyTemplate {
  id: string;
  name: string;
  title: string;
  maxHp: number;
  shield: number;
  /** Starting statuses (e.g. CLOAK 1). */
  statuses: Partial<Record<StatusEffectType, number>>;
  intentSequence: EnemyIntent[];
  phases?: EnemyPhase[];
  portrait: string;
  isElite?: boolean;
  isBoss?: boolean;
  isSummon?: boolean;
  rewards: { credits: number; xp: number };
  quote?: string;
  /** Sector the enemy is designed for. */
  sectorTier: number;
  tags?: string[];
}

export interface Enemy extends EnemyTemplate {
  /** Unique within a combat, e.g. "SECURITY_DRONE#1". */
  instanceId: string;
  hp: number;
  currentIntent: EnemyIntent;
  intentIndex: number;
  currentPhase: number;
}

export type EncounterTier = 'NORMAL' | 'ELITE' | 'BOSS';

export interface EncounterDefinition {
  id: string;
  sectorId: number;
  tier: EncounterTier;
  name: string;
  description: string;
  /** 1..3 enemy template ids, left to right. */
  enemyIds: string[];
  weight?: number;
  minFloor?: number;
  /** v4: this encounter replaces `variantOf` when `requires` holds for the run's story flags. */
  variantOf?: string;
  requires?: FlagCondition;
}

// ----------------------------------------------------------------------------
// Implants, talents, passives
// ----------------------------------------------------------------------------

export interface CyberwareImplant {
  resonanceRules?: import('../data/resonances').ResonanceRule[];
  id: string;
  name: string;
  description: string;
  rarity: CardRarity;
  icon: string;
  trigger: 'COMBAT_START' | 'TURN_START' | 'ON_CARD_PLAY' | 'ON_KILL' | 'ON_SHIELD_BREAK' | 'ON_TAKE_DAMAGE';
  value?: number;
  effectId: string;
  costInShop?: number;
  expansion?: ExpansionId;
}

export type TalentEffectId =
  // generic
  | 'MAX_ENERGY_UP'
  | 'DRAW_UP'
  | 'MAX_HP_UP'
  | 'WEAPON_COOLDOWN_DOWN'
  | 'WEAPON_POWER_UP'
  | 'FIRST_CARD_DISCOUNT'
  | 'SHIELD_RETENTION'
  | 'START_SHIELD'
  | 'UNSPENT_ENERGY_SHIELD'
  // Cyber-Operativo
  | 'EVADE_DRAW'
  | 'PIERCE_APPLY_WEAK'
  | 'VULNERABLE_BONUS_DAMAGE'
  | 'KILL_CLOAK'
  | 'EXECUTE_THRESHOLD_UP'
  // Exo-Dreadnought
  | 'BURN_AMPLIFY'
  | 'SHIELDED_THORNS'
  | 'HP_DAMAGE_OVERCLOCK'
  | 'SHIELD_CARD_BONUS'
  // Nano-Mancer
  | 'CORROSION_AMPLIFY'
  | 'CORROSION_SPREAD'
  | 'REGEN_START'
  | 'PROTOCOL_DRAW'
  // Acechador del Vacío
  | 'SIPHON_AMPLIFY'
  | 'SACRIFICE_OVERCLOCK'
  | 'LOW_HP_ENERGY'
  | 'SACRIFICE_DISCOUNT'
  // La Fosa
  | 'PRESSURE_AMPLIFY'
  | 'IMPLOSION_AREA'
  // Turno de guardia
  | 'ECHO_DRAW'
  | 'ECHO_POWER';

export interface Talent {
  id: string;
  name: string;
  description: string;
  icon: string;
  /** undefined = generic (any class). */
  classId?: string;
  effectId: TalentEffectId;
  value?: number;
  /** 1 from level 2, 2 from level 4, 3 from level 6. */
  tier: 1 | 2 | 3;
  stackable?: boolean;
  expansion?: ExpansionId;
}

// ----------------------------------------------------------------------------
// Story events and flags (v4)
// ----------------------------------------------------------------------------

export type StoryFlagValue = string | number | boolean;
export type StoryFlags = Record<string, StoryFlagValue>;

/**
 * `{ key, equals }` holds when flags[key] === equals; `{ key, absent: true }` holds when the
 * key is missing; a bare `{ key }` holds when the key is present.
 */
export interface FlagCondition {
  key: string;
  equals?: StoryFlagValue;
  absent?: boolean;
}

export interface StoryOutcome {
  storyText: string;
  creditsDelta?: number;
  hpDelta?: number;
  gainCardId?: string;
  gainImplantId?: string;
  removeCardPrompt?: boolean;
  /** v4: flags merged into the run's story flags. */
  setFlags?: StoryFlags;
  /** v4: permanent weapon damage bonus for the run (Echo overclock). */
  weaponDamageDelta?: number;
}

export interface StoryEventOption {
  id: string;
  text: string;
  check?: {
    type: 'CREDITS' | 'HP_MIN' | 'CLASS';
    value: any;
  };
  successRate?: number; // 0 to 1, default 1 (guaranteed)
  successOutcome: StoryOutcome;
  failureOutcome?: StoryOutcome;
  /** v4: the option is hidden unless the condition holds. */
  requires?: FlagCondition;
}

export interface StoryEvent {
  id: string;
  title: string;
  location: string;
  description: string;
  speakerName?: string;
  speakerTitle?: string;
  speakerQuote?: string;
  speakerAvatarId?: 'ai_core' | 'smuggler' | 'ripperdoc' | 'med_android' | 'void_entity' | 'broker' | 'dock_control' | 'returned_diver' | 'canteen_cook' | 'dock_officer';
  speakerColor?: string;
  image: string;
  options: StoryEventOption[];
  /** v4: chain events are only drawn when the condition holds. */
  requires?: FlagCondition;
  /** v4: sectors where the event may appear (default: any). */
  sectorIds?: number[];
}

// ----------------------------------------------------------------------------
// Map
// ----------------------------------------------------------------------------

export type NodeType = 'COMBAT' | 'ELITE' | 'EVENT' | 'MERCHANT' | 'REST' | 'BOSS';

export interface SectorNode {
  id: string;
  floor: number;
  type: NodeType;
  name: string;
  description: string;
  /** COMBAT / ELITE / BOSS nodes. */
  encounterId?: string;
  /** EVENT nodes. */
  eventId?: string;
  /** Completing this node locks siblings that share the group. */
  exclusiveGroup?: string;
  /** Number of enemies (for map display). */
  enemyCount?: number;
  isCompleted: boolean;
  isAvailable: boolean;
  isLocked: boolean;
  icon: string;
}

export interface Sector {
  id: number;
  name: string;
  subtitle: string;
  description: string;
  bossId: string;
  currentFloor: number;
  totalFloors: number;
}

// ----------------------------------------------------------------------------
// Run / meta state
// ----------------------------------------------------------------------------

export interface RunStatistics {
  damageDealt: number;
  cardsPlayed: number;
  enemiesDefeated: number;
  creditsEarned: number;
  turnsTaken: number;
  implantsCollected: number;
  xpEarned: number;
  highestLevel: number;
  /** v4: highest alert level reached. */
  highestAlert?: number;
}

export type GameScreen =
  | 'CLASS_SELECT'
  | 'SECTOR_MAP'
  | 'COMBAT'
  | 'EVENT'
  | 'MERCHANT'
  | 'REST'
  | 'REWARD'
  | 'LEVEL_UP'
  | 'GAME_OVER'
  | 'VICTORY';

export interface MetaUpgrade {
  id: string;
  name: string;
  description: string;
  cost: number;
  level: number;
  maxLevel: number;
  icon: string;
  effect: string;
}

export interface MetaProgressionState {
  voidShards: number;
  totalShardsEarned: number;
  upgrades: Record<string, number>; // upgradeId -> level
  /** Times each story has been finished. The first victory opens the expansions. */
  completed?: Record<string, number>;
  /** Runs started since 4.0. */
  attempts?: number;
}

export interface CorruptionModifier {
  level: number;
  name: string;
  description: string;
  shardMultiplier: number;
}

export interface ShopInventory {
  cards: Card[];
  implants: CyberwareImplant[];
  /** v4: one weapon offer (null = none this visit). */
  weapon?: Weapon | null;
  /** v4: enchantment offers rolled per deck card id, persisted so reloads do not reroll. */
  enchantOffers?: Record<string, EnchantmentId[]>;
}

export interface ActiveRunSaveData {
  version: 2;
  /** Optional additive extension: older v2 saves restart their encounter once. */
  combatSnapshot?: import('../engine/CombatEngine').CombatSnapshot | null;
  restActionTaken?: boolean;
  /** Laboratory levels the run left with; buying more never changes a run in progress. */
  lab?: Record<string, number>;
  rerollsUsed?: number;
  lastBreathUsed?: boolean;
  screen: GameScreen;
  classId: string;
  selectedClass: CharacterClass;
  seed: number;
  sectorId: number;
  floor: number;
  deck: Card[];
  playerHp: number;
  playerMaxHp: number;
  credits: number;
  implants: CyberwareImplant[];
  corruptionLevel: number;
  floorChoices: SectorNode[];
  xp: number;
  level: number;
  talents: Talent[];
  pendingLevelUps: number;
  talentChoices: Talent[];
  currentEncounterId?: string | null;
  currentEvent?: StoryEvent | null;
  eventOutcome?: string | null;
  activeNodeId?: string | null;
  shopInventory?: ShopInventory | null;
  cardRewardChoices?: Card[];
  implantRewardChoices?: CyberwareImplant[];
  stats: RunStatistics;
  /** v4 */
  storyFlags?: StoryFlags;
  alert?: number;
}
