export type EnergyType = 'KINETIC' | 'PLASMA' | 'CYBER' | 'VOID' | 'NEUTRAL';

export type CardRarity = 'COMMON' | 'UNCOMMON' | 'RARE' | 'LEGENDARY';

export type CardType = 'ATTACK' | 'PROTOCOL' | 'DEPLOYABLE' | 'TACTICAL' | 'IMPLANT' | 'MALWARE';

export type TargetType = 'ENEMY' | 'SELF' | 'ALL_ENEMIES';

export type CardKeyword = 
  | 'RETAIN'      // Stays in hand at turn end
  | 'PURGE'       // Removed from deck for the rest of combat when played
  | 'OVERCHARGE'  // Bonus effect if player has full or extra energy
  | 'COMBO'       // Bonus effect if an attack was played previously this turn
  | 'SURGE'       // Triggers an extra effect and refunds energy
  | 'EXECUTE'     // Deals double damage if enemy HP is below 30%
  | 'SIPHON'      // Restores HP or Shields equal to damage dealt
  | 'PIERCE';     // Ignores shield and deals direct HP damage

export type StatusEffectType = 
  | 'SHIELD'        // Absorbs damage before HP
  | 'BURN'          // Plasma burn: deals damage at start of turn, then reduces by 1
  | 'SHOCK'         // EMP shock: increases incoming damage by 50%, consumed when hit
  | 'CORROSION'     // Nanite swarm: deals damage whenever target acts or card is played
  | 'CLOAK'         // Stealth: 100% evasion against the next attack
  | 'OVERCLOCK'     // Increases next attack damage by this flat amount
  | 'FOCUS'         // Gain extra energy on next turn
  | 'VULNERABLE'    // Takes 25% increased damage
  | 'WEAK'          // Deals 25% reduced damage
  | 'REGENERATION'; // Restores HP at end of turn

export interface StatusEffectState {
  type: StatusEffectType;
  value: number;
}

export interface Weapon {
  id: string;
  name: string;
  description: string;
  energyCost: number;
  energyType: EnergyType;
  cooldown: number; // Max cooldown turns
  currentCooldown: number; // Turns left
  damage?: number;
  shield?: number;
  statusType?: StatusEffectType;
  statusValue?: number;
  icon: string;
  flavor: string;
}

export interface Card {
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
  damage?: number;
  shield?: number;
  statusesApplied?: { type: StatusEffectType; value: number }[];
  selfStatusesApplied?: { type: StatusEffectType; value: number }[];
  drawCards?: number;
  energyGain?: number;
  heal?: number;
  customEffectId?: string;
  flavorText?: string;
  icon?: string;
  costInShop?: number;
}

export interface CharacterClass {
  id: string;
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
  themeColor: string; // Tailwind color or hex
  glowColor: string;
}

export type IntentType = 'ATTACK' | 'DEFEND' | 'BUFF' | 'DEBUFF' | 'CHARGE' | 'MALWARE' | 'STUN';

export interface EnemyIntent {
  type: IntentType;
  value?: number;
  statusType?: StatusEffectType;
  statusValue?: number;
  description: string;
  icon: string;
  color: string;
}

export interface Enemy {
  id: string;
  name: string;
  title: string;
  maxHp: number;
  hp: number;
  shield: number;
  statuses: Partial<Record<StatusEffectType, number>>;
  currentIntent: EnemyIntent;
  intentSequence: EnemyIntent[];
  intentIndex: number;
  portrait: string;
  isElite?: boolean;
  isBoss?: boolean;
  rewards: {
    credits: number;
    xp: number;
  };
  quote?: string;
  onTurnStart?: (enemy: Enemy, playerStats: any) => void;
}

export interface CyberwareImplant {
  id: string;
  name: string;
  description: string;
  rarity: CardRarity;
  icon: string;
  trigger: 'COMBAT_START' | 'TURN_START' | 'ON_CARD_PLAY' | 'ON_KILL' | 'ON_SHIELD_BREAK' | 'ON_TAKE_DAMAGE';
  value?: number;
  effectId: string;
  costInShop?: number;
}

export interface StoryOutcome {
  storyText: string;
  creditsDelta?: number;
  hpDelta?: number;
  gainCardId?: string;
  gainImplantId?: string;
  removeCardPrompt?: boolean;
}

export interface StoryEventOption {
  id: string;
  text: string;
  requirementText?: string;
  check?: {
    type: 'CREDITS' | 'HP_MIN' | 'CLASS';
    value: any;
  };
  successRate?: number; // 0 to 1, default 1 (guaranteed)
  successOutcome: StoryOutcome;
  failureOutcome?: StoryOutcome;
}

export interface StoryEvent {
  id: string;
  title: string;
  location: string;
  description: string;
  speakerName?: string;
  speakerTitle?: string;
  speakerQuote?: string;
  speakerAvatarId?: 'ai_core' | 'smuggler' | 'ripperdoc' | 'med_android' | 'void_entity' | 'broker';
  speakerColor?: string;
  image: string;
  options: StoryEventOption[];
}

export type NodeType = 'COMBAT' | 'ELITE' | 'EVENT' | 'MERCHANT' | 'REST' | 'BOSS';

export interface SectorNode {
  id: string;
  floor: number;
  type: NodeType;
  name: string;
  description: string;
  enemyId?: string;
  eventId?: string;
  isCompleted: boolean;
  isAvailable: boolean;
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

export interface RunStatistics {
  damageDealt: number;
  cardsPlayed: number;
  enemiesDefeated: number;
  creditsEarned: number;
  turnsTaken: number;
  implantsCollected: number;
}

export type GameScreen = 
  | 'CLASS_SELECT' 
  | 'SECTOR_MAP' 
  | 'COMBAT' 
  | 'EVENT' 
  | 'MERCHANT' 
  | 'REST' 
  | 'REWARD' 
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
}

export interface CorruptionModifier {
  level: number;
  name: string;
  description: string;
  shardMultiplier: number;
}

export interface ActiveRunSaveData {
  screen: GameScreen;
  classId: string;
  sectorId: number;
  floor: number;
  deck: Card[];
  playerHp: number;
  playerMaxHp: number;
  credits: number;
  implants: CyberwareImplant[];
  corruptionLevel: number;
  floorChoices: SectorNode[];
  currentEnemy?: Enemy;
  stats: RunStatistics;
}
