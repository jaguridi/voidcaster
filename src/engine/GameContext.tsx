// ============================================================================
// VOIDCASTER v4 — GameContext (save schema v2)
// ----------------------------------------------------------------------------
// Owns the run: seed, sector/floor navigation, XP/levels/talents, rewards,
// shop inventory, saves. All procedural generation is seeded (SPEC 6):
//   floor rng  = createRng(hashSeed(seed, sectorId, floor))
//   node rng   = createRng(hashSeed(seed, sectorId, floor, nodeId)).fork(label)
// so a reload reproduces exactly the same encounter / rewards / shop.
//
// v4 additions (SPEC-v4 §1, §3, §4, §5):
//   - `storyFlags`: the Echo-4 chain state; drives floor generation, encounter
//     variants and event option availability. Persisted, reset on `startRun`.
//   - `alert`: 0..5, raised by completing a second-or-later COMBAT/ELITE/EVENT
//     node on the same floor; scales enemies through `instantiateEncounter`.
//     Persisted, reset on `startRun` and on every new sector.
//   - Forge actions: enchant, transform and weapon purchase.
// Every mutation keeps the ref-first discipline: refs are updated synchronously
// and `persistActiveRun` then writes the resulting state to the save.
// ============================================================================

import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  GameScreen,
  CharacterClass,
  Card,
  Enemy,
  EncounterDefinition,
  CyberwareImplant,
  StoryEvent,
  SectorNode,
  RunStatistics,
  StoryEventOption,
  MetaProgressionState,
  ActiveRunSaveData,
  ShopInventory,
  Talent,
  StoryFlags,
  EnchantmentId,
  EnchantmentDefinition,
  Weapon
} from '../types/game';
import { CHARACTER_CLASSES } from '../data/classes';
import { blockedReason, visibleOptions } from '../data/eventText';
import { createCardInstance, upgradeCard, reserveCardInstanceIds } from '../data/cards';
import { IMPLANTS_DATABASE } from '../data/implants';
import { STORY_EVENTS } from '../data/events';
import { canLeaveFloor, generateFloorChoices } from '../data/sectors';
import { StoryId, combatRulesFor, isFinalEncounter, nextSectorId, runExpansions, storyById, storyOfSector } from '../data/stories';
import { resolveClass, subclassById } from '../data/subclasses';
import { LOAN_CARDS, PROLOGUE_FLOORS, PROLOGUE_SECTOR_ID, isPrologue, prologueOpening } from '../data/prologue';
import {
  getEncounter,
  instantiateEncounter,
  getEncounterRewards,
  enemyFactors,
  resolveEncounterVariant
} from '../data/encounters';
import {
  ENCHANTMENTS,
  ENCHANT_PRICE,
  TRANSFORM_PRICE,
  canEnchant,
  applyEnchantment,
  rollEnchantmentOffers,
  transformCard
} from '../data/enchantments';
import { flagConditionHolds, PACT_STORY_FLAG_FOR_DEVICE } from '../data/story';
import { WEAPONS } from '../data/weapons';
import { XP_THRESHOLDS, MAX_LEVEL, getLevelForXp, rollTalentChoices } from '../data/talents';
import { generateCardRewards, generateShopInventory, generateImplantChoices } from '../data/rewards';
import { CombatEngine, CombatState, CombatSnapshot } from './CombatEngine';
import { Rng, createRng, hashSeed, randomRunSeed } from './rng';
import { SoundFX } from '../audio/SoundFX';
import { getExposure, pactOffers as rollPacts, Resonance } from '../data/resonances';
import { setPreferences } from './preferences';
import { META_STORAGE_KEY, expansionsUnlocked, loadMetaState } from './metaProgress';
import { recordRun } from './runHistory';
import { parseRunSave } from './saveValidation';
import { LabLevels, META_UPGRADES_DATABASE, labBonuses, upgradeCost } from '../data/metaUpgrades';
import { START_CREDITS, ShardReport, equipClass, lastBreathHp, openingOffers, openingXp, overclockWeapon, shardReport, startingDeck, startingImplants } from './runRules';

interface RunStart { prologue?: boolean; flags?: StoryFlags; story?: StoryId; subclass?: string | null }

interface GameContextType {
  screen: GameScreen;
  selectedClass: CharacterClass | null;
  currentSectorId: number;
  currentFloor: number;
  deck: Card[];
  playerHp: number;
  playerMaxHp: number;
  credits: number;
  implants: CyberwareImplant[];
  corruptionLevel: number;
  setCorruptionLevel: (level: number) => void;

  /** Run seed: every procedural roll of this run derives from it. */
  seed: number;
  voidExposure: number;
  pactChoices: Resonance[];
  resolvePact: (implantId: string | null) => void;

  /** v4 (SPEC §3): persistent story state of the Echo-4 chain. */
  storyFlags: StoryFlags;
  /** v4 (SPEC §4): 0..5; enemies gain +4% attack and maxHp per point. */
  alert: number;

  // Progression
  xp: number;
  level: number;
  talents: Talent[];
  pendingLevelUps: number;
  talentChoices: Talent[];
  /** Progress inside the current level; null at MAX_LEVEL. */
  xpToNextLevel: { current: number; required: number } | null;

  // Active states
  currentEncounter: EncounterDefinition | null;
  currentEnemies: Enemy[];
  /** Credits/XP a victory will award (BONUS_CREDITS included); set the moment combat is won. */
  combatRewards: { credits: number; xp: number } | null;
  currentEvent: StoryEvent | null;
  eventOutcome: string | null;
  combatEngine: CombatEngine | null;
  combatState: CombatState | null;
  floorChoices: SectorNode[];
  cardRewardChoices: Card[];
  implantRewardChoices: CyberwareImplant[];
  shopInventory: ShopInventory | null;

  // Modals
  isDeckModalOpen: boolean;
  isImplantsModalOpen: boolean;
  isQuantumModalOpen: boolean;
  inspectedCard: Card | null;
  openDeckModal: () => void;
  closeDeckModal: () => void;
  openImplantsModal: () => void;
  closeImplantsModal: () => void;
  openQuantumModal: () => void;
  closeQuantumModal: () => void;
  openCardInspector: (card: Card) => void;
  closeCardInspector: () => void;

  // Audio
  isMuted: boolean;
  toggleMute: () => void;

  // Run Stats & Meta
  stats: RunStatistics;
  metaState: MetaProgressionState;
  buyMetaUpgrade: (upgradeId: string) => boolean;
  /** What the run that just ended left behind. */
  lastShards: ShardReport | null;
  /** True while choosing what the laboratory offers before setting out. */
  isOpening: boolean;
  /** Card rewards this run may still swap for others. */
  rerollsLeft: number;
  rerollCardReward: () => void;

  // Auto-Save / Resume
  hasSavedRun: boolean;
  savedRunData: ActiveRunSaveData | null;
  saveWarning: string | null;
  resumeSavedRun: () => void;
  abandonSavedRun: () => void;

  // Actions
  startRun: (classId: string, level?: number, customSeed?: number, options?: RunStart) => void;
  /** Leaves the dock and begins the run proper, exactly as if it had started there. */
  skipPrologue: () => void;
  /** Times the dock has put you back on your feet in this session. */
  dockRetries: number;
  selectNode: (node: SectorNode) => void;
  advanceToNextFloor: () => void;
  selectTarget: (instanceId: string) => void;
  playCard: (cardId: string, targetId?: string) => void;
  useWeapon: (targetId?: string) => void;
  endTurn: () => void;
  proceedAfterCombat: () => void;
  claimImplantReward: (implantId: string | null) => void;
  claimCardReward: (card: Card) => void;
  skipReward: () => void;
  chooseTalent: (talentId: string) => void;
  resolveEventChoice: (option: StoryEventOption) => void;
  closeEventModal: () => void;

  // Shop & Rest actions
  upgradeCardInDeck: (cardId: string, isFree?: boolean) => boolean;
  removeCardFromDeck: (cardId: string) => boolean;
  buyCardInShop: (card: Card) => boolean;
  buyImplantInShop: (implant: CyberwareImplant) => boolean;
  restHeal: () => void;
  leaveRestOrShop: () => void;
  restartRun: () => void;

  // Forge actions (v4, SPEC §1 and §5)
  /** Offers for a deck card; rolled once and persisted so a reload never rerolls. */
  getEnchantmentOffers: (cardId: string) => EnchantmentDefinition[];
  enchantCardInDeck: (cardId: string, enchantmentId: EnchantmentId) => boolean;
  transformCardInDeck: (cardId: string) => boolean;
  buyWeaponInShop: (weaponId: string) => boolean;
}

const SAVE_RUN_STORAGE_KEY = 'voidcaster_saved_run_v2';
const LEGACY_SAVE_RUN_STORAGE_KEY = 'voidcaster_saved_run_v1';
const REST_HEAL_FRACTION = 0.3;
/**
 * Recovery granted when a sector boss falls and the next sector begins.
 * v4 balance pass: 0.15 -> 0.10 (SPEC-v4 §7). Only runs that actually reach
 * sector 2/3 collect it, so trimming it costs the strongest routes about 10 HP
 * per transition without touching the runs that already die inside sector 1.
 * `scripts/simulate.ts` mirrors this constant.
 */
const SECTOR_TRANSITION_HEAL_FRACTION = 0.1;
const TITANIUM_EFFECT_ID = 'MAX_HP_BOOST';

/** v4 SPEC §4: the alert level never exceeds this. */
const MAX_ALERT = 5;
/** Node types whose completion can raise the alert level. */
const ALERT_NODE_TYPES: SectorNode['type'][] = ['COMBAT', 'ELITE', 'EVENT'];
/**
 * v4 SPEC §5: fallback forge price for a weapon offer without `costInShop`.
 * The enchant/transform prices come from `data/enchantments` so the forge UI and
 * the context always charge and display the same number.
 */
const DEFAULT_WEAPON_COST = 90;
/** Every forge price is multiplied by 1.3 from this corruption level up. */
const PRICE_SURCHARGE_LEVEL = 3;
const PRICE_SURCHARGE = 1.3;

const emptyStats = (startingCredits: number): RunStatistics => ({
  damageDealt: 0,
  cardsPlayed: 0,
  enemiesDefeated: 0,
  creditsEarned: startingCredits,
  turnsTaken: 0,
  implantsCollected: 0,
  xpEarned: 0,
  highestLevel: 1,
  highestAlert: 0
});

const GameContext = createContext<GameContextType | undefined>(undefined);

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [screen, setScreen] = useState<GameScreen>('CLASS_SELECT');
  const [selectedClass, setSelectedClass] = useState<CharacterClass | null>(null);
  const [currentSectorId, setCurrentSectorId] = useState<number>(1);
  const [currentFloor, setCurrentFloor] = useState<number>(1);
  const [deck, setDeck] = useState<Card[]>([]);
  const [playerHp, setPlayerHp] = useState<number>(70);
  const [playerMaxHp, setPlayerMaxHp] = useState<number>(70);
  const [credits, setCredits] = useState<number>(45);
  const [implants, setImplants] = useState<CyberwareImplant[]>([]);
  const [corruptionLevel, setCorruptionLevel] = useState<number>(0);
  const [seed, setSeed] = useState<number>(0);

  // v4 run state
  const [storyFlags, setStoryFlags] = useState<StoryFlags>({});
  const [alert, setAlert] = useState<number>(0);

  // Progression
  const [xp, setXp] = useState<number>(0);
  const [level, setLevel] = useState<number>(1);
  const [talents, setTalents] = useState<Talent[]>([]);
  const [pendingLevelUps, setPendingLevelUps] = useState<number>(0);
  const [talentChoices, setTalentChoices] = useState<Talent[]>([]);

  // Navigation & Encounters
  const [floorChoices, setFloorChoices] = useState<SectorNode[]>([]);
  const [currentEncounter, setCurrentEncounter] = useState<EncounterDefinition | null>(null);
  const [currentEnemies, setCurrentEnemies] = useState<Enemy[]>([]);
  const [currentEvent, setCurrentEvent] = useState<StoryEvent | null>(null);
  const [eventOutcome, setEventOutcome] = useState<string | null>(null);

  // Combat State
  const [combatEngine, setCombatEngine] = useState<CombatEngine | null>(null);
  const [combatState, setCombatState] = useState<CombatState | null>(null);

  // Rewards & shop
  const [cardRewardChoices, setCardRewardChoices] = useState<Card[]>([]);
  const [implantRewardChoices, setImplantRewardChoices] = useState<CyberwareImplant[]>([]);
  const [shopInventory, setShopInventory] = useState<ShopInventory | null>(null);
  const [combatRewards, setCombatRewards] = useState<{ credits: number; xp: number } | null>(null);
  const [dockRetries, setDockRetries] = useState<number>(0);

  // Modals & Audio
  const [isDeckModalOpen, setIsDeckModalOpen] = useState<boolean>(false);
  const [isImplantsModalOpen, setIsImplantsModalOpen] = useState<boolean>(false);
  const [isQuantumModalOpen, setIsQuantumModalOpen] = useState<boolean>(false);
  const [inspectedCard, setInspectedCard] = useState<Card | null>(null);
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(() => SoundFX.getMuted());

  // Meta-Progression
  const [metaState, setMetaState] = useState<MetaProgressionState>(loadMetaState);

  // Saved Run (v1 saves are dropped on load)
  const [saveWarning, setSaveWarning] = useState<string | null>(null);
  const [savedRunData, setSavedRunData] = useState<ActiveRunSaveData | null>(() => {
    try {
      localStorage.removeItem(LEGACY_SAVE_RUN_STORAGE_KEY);
      const saved = localStorage.getItem(SAVE_RUN_STORAGE_KEY);
      if (!saved) return null;
      return parseRunSave(saved);
    } catch (error) {
      setSaveWarning(error instanceof Error ? error.message : 'No se pudo leer la partida guardada.');
      return null;
    }
  });

  const [stats, setStats] = useState<RunStatistics>(emptyStats(45));

  // Refs to avoid stale closures in saves and async operations
  const selectedClassRef = useRef<CharacterClass | null>(selectedClass);
  const deckRef = useRef<Card[]>(deck);
  const playerHpRef = useRef<number>(playerHp);
  const playerMaxHpRef = useRef<number>(playerMaxHp);
  const creditsRef = useRef<number>(credits);
  const implantsRef = useRef<CyberwareImplant[]>(implants);
  const corruptionLevelRef = useRef<number>(corruptionLevel);
  const seedRef = useRef<number>(seed);
  const storyFlagsRef = useRef<StoryFlags>(storyFlags);
  const alertRef = useRef<number>(alert);
  const sectorIdRef = useRef<number>(currentSectorId);
  const floorRef = useRef<number>(currentFloor);
  const floorChoicesRef = useRef<SectorNode[]>(floorChoices);
  const currentEncounterRef = useRef<EncounterDefinition | null>(currentEncounter);
  const currentEventRef = useRef<StoryEvent | null>(currentEvent);
  const eventOutcomeRef = useRef<string | null>(eventOutcome);
  const activeNodeIdRef = useRef<string | null>(activeNodeId);
  const xpRef = useRef<number>(xp);
  const levelRef = useRef<number>(level);
  const talentsRef = useRef<Talent[]>(talents);
  const pendingLevelUpsRef = useRef<number>(pendingLevelUps);
  const talentChoicesRef = useRef<Talent[]>(talentChoices);
  const cardRewardChoicesRef = useRef<Card[]>(cardRewardChoices);
  const implantRewardChoicesRef = useRef<CyberwareImplant[]>(implantRewardChoices);
  const shopInventoryRef = useRef<ShopInventory | null>(shopInventory);
  const statsRef = useRef<RunStatistics>(stats);
  const screenRef = useRef<GameScreen>(screen);
  const combatEngineRef = useRef<CombatEngine | null>(null);
  const runOverProcessedRef = useRef<boolean>(false);
  const hasRestActionTakenRef = useRef<boolean>(false);
  const victoryProcessedRef = useRef<boolean>(false);
  const combatRewardsRef = useRef<{ credits: number; xp: number } | null>(null);
  const metaStateRef = useRef(metaState);
  useEffect(() => { metaStateRef.current = metaState; }, [metaState]);
  const [lastShards, setLastShards] = useState<ShardReport | null>(null);
  /** Laboratory levels this run left with. */
  const labRef = useRef<LabLevels>({});
  const lastBreathUsedRef = useRef(false);
  const [rerollsUsed, setRerollsUsed] = useState(0);
  const rerollsUsedRef = useRef(0);
  const markRerolls = (used: number) => { rerollsUsedRef.current = used; setRerollsUsed(used); };
  /** Expansion content this run may find in rewards, shops and talents. */
  const poolExpansions = (sectorId: number = sectorIdRef.current) =>
    runExpansions(sectorId, subclassById(selectedClassRef.current?.subclass)?.expansion);

  useEffect(() => { selectedClassRef.current = selectedClass; }, [selectedClass]);
  useEffect(() => { deckRef.current = deck; }, [deck]);
  useEffect(() => { playerHpRef.current = playerHp; }, [playerHp]);
  useEffect(() => { playerMaxHpRef.current = playerMaxHp; }, [playerMaxHp]);
  useEffect(() => { creditsRef.current = credits; }, [credits]);
  useEffect(() => { implantsRef.current = implants; }, [implants]);
  useEffect(() => { corruptionLevelRef.current = corruptionLevel; }, [corruptionLevel]);
  useEffect(() => { seedRef.current = seed; }, [seed]);
  useEffect(() => { storyFlagsRef.current = storyFlags; }, [storyFlags]);
  useEffect(() => { alertRef.current = alert; }, [alert]);
  useEffect(() => { sectorIdRef.current = currentSectorId; }, [currentSectorId]);
  useEffect(() => { floorRef.current = currentFloor; }, [currentFloor]);
  useEffect(() => { floorChoicesRef.current = floorChoices; }, [floorChoices]);
  useEffect(() => { currentEncounterRef.current = currentEncounter; }, [currentEncounter]);
  useEffect(() => { currentEventRef.current = currentEvent; }, [currentEvent]);
  useEffect(() => { eventOutcomeRef.current = eventOutcome; }, [eventOutcome]);
  useEffect(() => { activeNodeIdRef.current = activeNodeId; }, [activeNodeId]);
  useEffect(() => { xpRef.current = xp; }, [xp]);
  useEffect(() => { levelRef.current = level; }, [level]);
  useEffect(() => { talentsRef.current = talents; }, [talents]);
  useEffect(() => { pendingLevelUpsRef.current = pendingLevelUps; }, [pendingLevelUps]);
  useEffect(() => { talentChoicesRef.current = talentChoices; }, [talentChoices]);
  useEffect(() => { cardRewardChoicesRef.current = cardRewardChoices; }, [cardRewardChoices]);
  useEffect(() => { implantRewardChoicesRef.current = implantRewardChoices; }, [implantRewardChoices]);
  useEffect(() => { shopInventoryRef.current = shopInventory; }, [shopInventory]);
  useEffect(() => { statsRef.current = stats; }, [stats]);
  useEffect(() => { screenRef.current = screen; }, [screen]);
  useEffect(() => { combatEngineRef.current = combatEngine; }, [combatEngine]);

  // Save meta state to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(META_STORAGE_KEY, JSON.stringify(metaState));
    } catch (e) {
      console.warn('Could not save meta state:', e);
    }
  }, [metaState]);

  const toggleMute = () => {
    const muted = SoundFX.toggleMute();
    setPreferences({ muted });
    setIsMuted(muted);
  };

  // --------------------------------------------------------------------------
  // Seeded generators
  // --------------------------------------------------------------------------

  /** Deterministic rng for the layout of a floor. */
  const floorRng = (sectorId: number, floor: number): Rng =>
    createRng(hashSeed(seedRef.current, sectorId, floor));

  /**
   * Deterministic rng for one use of one node. Forked with a label so the
   * encounter roll, the reward roll and the shop roll are independent of each
   * other and of the order in which they happen (resume-safe).
   */
  const nodeRng = (nodeId: string, label: string, sectorId?: number, floor?: number): Rng =>
    createRng(
      hashSeed(seedRef.current, sectorId ?? sectorIdRef.current, floor ?? floorRef.current, nodeId)
    ).fork(label);

  /** getEncounter throws on unknown ids; a broken save must not break the run. */
  const safeGetEncounter = (id: string | null | undefined): EncounterDefinition | null => {
    if (!id) return null;
    try {
      return getEncounter(id) ?? null;
    } catch (e) {
      console.warn('Unknown encounter id:', id, e);
      return null;
    }
  };

  /**
   * v4 SPEC §3: the story flags can swap an encounter for one of its variants
   * (`variantOf` + `requires`). The resolved definition is what drives the
   * enemies, the rewards and the persisted `currentEncounterId`; resolving an
   * already-resolved id is a no-op, so resuming mid-combat is stable.
   */
  const resolveEncounterForFlags = (id: string | null | undefined): EncounterDefinition | null => {
    const base = safeGetEncounter(id);
    if (!base) return null;
    try {
      return resolveEncounterVariant(base.id, storyFlagsRef.current) ?? base;
    } catch (e) {
      console.warn('Could not resolve encounter variant:', base.id, e);
      return base;
    }
  };

  /** Forge prices carry a 30% surcharge from corruption 3 up (SPEC §1). */
  const forgePrice = (base: number): number =>
    corruptionLevelRef.current >= PRICE_SURCHARGE_LEVEL ? Math.round(base * PRICE_SURCHARGE) : base;

  /**
   * v4 SPEC §3: an option gated by `requires` is hidden unless the flags hold.
   * Filtering happens once, when the event opens, so the persisted event and the
   * one the player sees are the same. Never returns an event with no options.
   */
  const withAvailableOptions = (event: StoryEvent): StoryEvent => {
    const options = visibleOptions(event, storyFlagsRef.current, selectedClassRef.current?.id);
    return options.length > 0 ? { ...event, options } : event;
  };

  // --------------------------------------------------------------------------
  // Persistence
  // --------------------------------------------------------------------------

  const persistActiveRun = (customScreen?: GameScreen, overrides?: Partial<ActiveRunSaveData>) => {
    if (runOverProcessedRef.current) return;
    const activeClass = overrides?.selectedClass ?? selectedClassRef.current ?? selectedClass;
    if (!activeClass) return;
    try {
      const saveData: ActiveRunSaveData = {
        version: 2,
        restActionTaken: hasRestActionTakenRef.current,
        combatSnapshot: (customScreen || overrides?.screen || screenRef.current) === 'COMBAT'
          ? combatEngineRef.current?.getSnapshot() ?? null : null,
        screen: customScreen || overrides?.screen || screenRef.current,
        classId: activeClass.id,
        selectedClass: activeClass,
        seed: overrides?.seed ?? seedRef.current,
        sectorId: overrides?.sectorId ?? sectorIdRef.current,
        floor: overrides?.floor ?? floorRef.current,
        deck: overrides?.deck ?? deckRef.current,
        playerHp: overrides?.playerHp ?? playerHpRef.current,
        playerMaxHp: overrides?.playerMaxHp ?? playerMaxHpRef.current,
        credits: overrides?.credits ?? creditsRef.current,
        implants: overrides?.implants ?? implantsRef.current,
        corruptionLevel: overrides?.corruptionLevel ?? corruptionLevelRef.current,
        floorChoices: overrides?.floorChoices ?? floorChoicesRef.current,
        xp: overrides?.xp ?? xpRef.current,
        level: overrides?.level ?? levelRef.current,
        talents: overrides?.talents ?? talentsRef.current,
        pendingLevelUps: overrides?.pendingLevelUps ?? pendingLevelUpsRef.current,
        talentChoices: overrides?.talentChoices ?? talentChoicesRef.current,
        currentEncounterId:
          overrides?.currentEncounterId !== undefined
            ? overrides.currentEncounterId
            : currentEncounterRef.current?.id ?? null,
        currentEvent:
          overrides?.currentEvent !== undefined ? overrides.currentEvent : currentEventRef.current,
        eventOutcome:
          overrides?.eventOutcome !== undefined ? overrides.eventOutcome : eventOutcomeRef.current,
        activeNodeId:
          overrides?.activeNodeId !== undefined ? overrides.activeNodeId : activeNodeIdRef.current,
        shopInventory:
          overrides?.shopInventory !== undefined ? overrides.shopInventory : shopInventoryRef.current,
        cardRewardChoices: overrides?.cardRewardChoices ?? cardRewardChoicesRef.current,
        implantRewardChoices: overrides?.implantRewardChoices ?? implantRewardChoicesRef.current,
        stats: overrides?.stats ?? statsRef.current,
        // v4: refs are always updated before persisting, so the defaults are current.
        storyFlags: overrides?.storyFlags ?? storyFlagsRef.current,
        alert: overrides?.alert ?? alertRef.current,
        lab: labRef.current,
        rerollsUsed: rerollsUsedRef.current,
        lastBreathUsed: lastBreathUsedRef.current
      };
      localStorage.setItem(SAVE_RUN_STORAGE_KEY, JSON.stringify(saveData));
      setSaveWarning(null);
      setSavedRunData(saveData);
    } catch (e) {
      setSaveWarning('No se puede guardar en este navegador. Libera espacio o permite el almacenamiento antes de cerrar la partida.');
      console.warn('Could not save active run:', e);
    }
  };

  const clearActiveRun = () => {
    try {
      localStorage.removeItem(SAVE_RUN_STORAGE_KEY);
      setSavedRunData(null);
    } catch (e) {
      console.warn('Could not clear active run:', e);
    }
  };

  const buyMetaUpgrade = (upgradeId: string): boolean => {
    const upgrade = META_UPGRADES_DATABASE.find(u => u.id === upgradeId);
    const current = metaStateRef.current;
    const currentLvl = current.upgrades[upgradeId] || 0;
    if (!upgrade || currentLvl >= upgrade.maxLevel) return false;
    const cost = upgradeCost(upgrade, currentLvl);
    if (current.voidShards < cost) {
      SoundFX.errorBuzz();
      return false;
    }
    const next = { ...current, voidShards: current.voidShards - cost, upgrades: { ...current.upgrades, [upgradeId]: currentLvl + 1 } };
    metaStateRef.current = next;
    setMetaState(next);
    SoundFX.heal();
    return true;
  };

  // --------------------------------------------------------------------------
  // Combat wiring
  // --------------------------------------------------------------------------

  /**
   * Exactly what a victory will hand out, computed the moment combat ends so the
   * victory overlay can show the same numbers `proceedAfterCombat` awards.
   */
  const computeCombatRewards = (state: CombatState): { credits: number; xp: number } | null => {
    const encounter = currentEncounterRef.current;
    if (!encounter) return null;
    if (isPrologue(encounter.sectorId)) return { credits: 0, xp: 0 };
    const base = getEncounterRewards(encounter.id);
    let credits = base.credits + (state.creditsGained ?? 0);
    if (implantsRef.current.some(i => i.effectId === 'BONUS_CREDITS')) {
      credits = Math.round(credits * 1.4);
    }
    return { credits, xp: base.xp };
  };

  const buildCombatEngine = (
    cls: CharacterClass,
    enemies: Enemy[],
    nodeId: string,
    sectorId: number,
    floor: number,
    snapshot?: CombatSnapshot
  ): CombatEngine => {
    combatEngineRef.current?.dispose();
    let engine: CombatEngine | null = null;
    engine = new CombatEngine({
      snapshot,
      voidExposure: getExposure(storyFlagsRef.current),
      rules: isPrologue(sectorId) ? undefined : {
        ...combatRulesFor(sectorId),
        reinforcements: enemyFactors(sectorId, corruptionLevelRef.current, alertRef.current, enemies.some(e => e.isBoss))
      },
      reviveHp: isPrologue(sectorId) || lastBreathUsedRef.current ? 0 : lastBreathHp(labBonuses(labRef.current), playerMaxHpRef.current),
      characterClass: cls,
      deck: deckRef.current,
      enemies,
      implants: implantsRef.current,
      talents: talentsRef.current,
      currentHp: playerHpRef.current,
      maxHp: playerMaxHpRef.current,
      rng: nodeRng(nodeId, 'combat', sectorId, floor),
      opening: isPrologue(sectorId) ? prologueOpening(cls.id, floor, deckRef.current) : undefined,
      onStateChange: newState => {
        if (newState.revived) lastBreathUsedRef.current = true;
        setCombatState({ ...newState });
        setPlayerHp(newState.playerHp);
        playerHpRef.current = newState.playerHp;
        if (newState.isCombatOver && newState.result === 'VICTORY' && !combatRewardsRef.current) {
          const rewards = computeCombatRewards(newState);
          if (rewards) {
            combatRewardsRef.current = rewards;
            setCombatRewards(rewards);
          }
        }
        if (newState.isCombatOver && newState.result === 'DEFEAT') {
          // Nobody dies at the dock: the save keeps the last living turn and the fight starts over.
          if (isPrologue(sectorId)) { retryDockFight(engine); return; }
          handleGameOver();
        }
        if (engine && combatEngineRef.current === engine && !runOverProcessedRef.current) {
          persistActiveRun('COMBAT');
        }
      }
    });
    return engine;
  };

  const retryDockFight = (lost: CombatEngine | null) => {
    setTimeout(() => {
      const encounter = currentEncounterRef.current;
      const nodeId = activeNodeIdRef.current;
      if (!lost || combatEngineRef.current !== lost || !encounter || !nodeId || !isPrologue(sectorIdRef.current)) return;
      setPlayerHp(playerMaxHpRef.current);
      playerHpRef.current = playerMaxHpRef.current;
      setDockRetries(n => n + 1);
      startCombat(encounter, nodeId, sectorIdRef.current, floorRef.current);
      persistActiveRun('COMBAT');
    }, 1200);
  };

  const startCombat = (
    encounter: EncounterDefinition,
    nodeId: string,
    sectorId: number,
    floor: number,
    snapshot?: CombatSnapshot
  ) => {
    // `encounter` is already the flag-resolved definition (see resolveEncounterForFlags).
    const enemies = instantiateEncounter(
      encounter.id,
      isPrologue(sectorId) ? 0 : corruptionLevelRef.current,
      nodeRng(nodeId, 'encounter', sectorId, floor),
      alertRef.current
    );
    setCurrentEncounter(encounter);
    currentEncounterRef.current = encounter;
    setCurrentEnemies(enemies);
    victoryProcessedRef.current = false;
    combatRewardsRef.current = null;
    setCombatRewards(null);

    const engine = buildCombatEngine(selectedClassRef.current!, enemies, nodeId, sectorId, floor, snapshot);
    setCombatEngine(engine);
    combatEngineRef.current = engine;
    setCombatState({ ...engine.getState() });
    setScreen('COMBAT');
    screenRef.current = 'COMBAT';
    if (engine.getState().result === 'VICTORY') {
      const rewards = computeCombatRewards(engine.getState());
      combatRewardsRef.current = rewards;
      setCombatRewards(rewards);
    }
    engine.resumePendingPhase();
  };

  // --------------------------------------------------------------------------
  // Resume / start / abandon
  // --------------------------------------------------------------------------

  const resumeSavedRun = () => {
    if (!savedRunData || savedRunData.version !== 2) return;
    const data = savedRunData;
    const combatCards = data.combatSnapshot?.state;
    reserveCardInstanceIds([
      ...data.deck, ...(data.cardRewardChoices ?? []), ...(data.shopInventory?.cards ?? []),
      ...(combatCards ? [...combatCards.hand, ...combatCards.drawPile, ...combatCards.discardPile, ...combatCards.exhaustPile] : [])
    ]);
    const cls: CharacterClass = data.selectedClass
      ? JSON.parse(JSON.stringify(data.selectedClass))
      : JSON.parse(
          JSON.stringify(CHARACTER_CLASSES.find(c => c.id === data.classId) || CHARACTER_CLASSES[0])
        );
    // Combat always follows today's rules, so a saved run must quote today's text.
    const { passiveName, passiveDescription } = resolveClass(cls.id, cls.subclass);
    Object.assign(cls, { passiveName, passiveDescription });

    setSelectedClass(cls);
    selectedClassRef.current = cls;
    setSeed(data.seed);
    seedRef.current = data.seed;
    setCurrentSectorId(data.sectorId);
    sectorIdRef.current = data.sectorId;
    setCurrentFloor(data.floor);
    floorRef.current = data.floor;
    setDeck(data.deck);
    deckRef.current = data.deck;
    setPlayerHp(data.playerHp);
    playerHpRef.current = data.playerHp;
    setPlayerMaxHp(data.playerMaxHp);
    playerMaxHpRef.current = data.playerMaxHp;
    setCredits(data.credits);
    creditsRef.current = data.credits;
    setImplants(data.implants);
    implantsRef.current = data.implants;
    setCorruptionLevel(data.corruptionLevel || 0);
    corruptionLevelRef.current = data.corruptionLevel || 0;
    // v4: saves written before these fields existed resume with the neutral values.
    // v2.2: backfill pact reactive story flags for saves created before reactive chains existed.
    const loadedFlags: StoryFlags = { ...(data.storyFlags ?? {}) };
    for (const imp of data.implants || []) {
      const pactFlag = PACT_STORY_FLAG_FOR_DEVICE[imp.id];
      if (pactFlag && loadedFlags[pactFlag] === undefined) loadedFlags[pactFlag] = true;
    }
    setStoryFlags(loadedFlags);
    storyFlagsRef.current = loadedFlags;
    const loadedAlert = Math.min(MAX_ALERT, Math.max(0, data.alert ?? 0));
    setAlert(loadedAlert);
    alertRef.current = loadedAlert;
    setXp(data.xp || 0);
    xpRef.current = data.xp || 0;
    setLevel(data.level || 1);
    levelRef.current = data.level || 1;
    setTalents(data.talents || []);
    talentsRef.current = data.talents || [];
    setPendingLevelUps(data.pendingLevelUps || 0);
    pendingLevelUpsRef.current = data.pendingLevelUps || 0;
    setTalentChoices(data.talentChoices || []);
    talentChoicesRef.current = data.talentChoices || [];
    setCardRewardChoices(data.cardRewardChoices || []);
    cardRewardChoicesRef.current = data.cardRewardChoices || [];
    setImplantRewardChoices(data.implantRewardChoices || []);
    implantRewardChoicesRef.current = data.implantRewardChoices || [];
    setShopInventory(data.shopInventory || null);
    shopInventoryRef.current = data.shopInventory || null;

    const loadedChoices =
      data.floorChoices && data.floorChoices.length > 0
        ? data.floorChoices
        : generateFloorChoices(
            data.sectorId,
            data.floor,
            floorRng(data.sectorId, data.floor),
            data.corruptionLevel || 0,
            loadedFlags
          );
    setFloorChoices(loadedChoices);
    floorChoicesRef.current = loadedChoices;
    setStats(data.stats);
    statsRef.current = data.stats;
    setActiveNodeId(data.activeNodeId || null);
    activeNodeIdRef.current = data.activeNodeId || null;
    runOverProcessedRef.current = false;
    hasRestActionTakenRef.current = data.restActionTaken ?? false;
    // A run from before 4.0 already carries its bonuses; only a weapon bought later needs the level.
    labRef.current = data.lab ?? { WEAPON_OVERCLOCK: metaStateRef.current.upgrades.WEAPON_OVERCLOCK ?? 0 };
    lastBreathUsedRef.current = data.lastBreathUsed ?? false;
    markRerolls(data.rerollsUsed ?? 0);

    SoundFX.click();

    // Mid-combat saves restart the fight with the very same encounter roll.
    // The persisted id is already flag-resolved; resolving again is a no-op.
    if (data.screen === 'COMBAT' && data.currentEncounterId && data.activeNodeId) {
      const encounter = resolveEncounterForFlags(data.currentEncounterId);
      if (encounter) {
        startCombat(encounter, data.activeNodeId, data.sectorId, data.floor, data.combatSnapshot ?? undefined);
        return;
      }
    }

    if (data.screen === 'EVENT' && data.currentEvent) {
      const ev = withAvailableOptions(data.currentEvent);
      setCurrentEvent(ev);
      currentEventRef.current = ev;
      setEventOutcome(data.eventOutcome || null);
      eventOutcomeRef.current = data.eventOutcome || null;
      setScreen('EVENT');
      return;
    }

    if (data.screen === 'MERCHANT' && !data.shopInventory && data.activeNodeId) {
      const inventory = generateShopInventory(
        nodeRng(data.activeNodeId, 'shop', data.sectorId, data.floor),
        cls.id,
        data.implants.map(i => i.id),
        cls.weapon.id,
        poolExpansions(data.sectorId)
      );
      setShopInventory(inventory);
      shopInventoryRef.current = inventory;
    }

    if (data.screen === 'COMBAT') {
      // Encounter could not be restored: fall back to the map.
      setScreen('SECTOR_MAP');
      return;
    }

    setScreen(data.screen || 'SECTOR_MAP');
  };

  const abandonSavedRun = () => {
    clearActiveRun();
    SoundFX.click();
  };

  const startRun = (classId: string, level: number = corruptionLevel, customSeed?: number, options: RunStart = {}) => {
    const story = storyById(expansionsUnlocked(metaStateRef.current) ? options.story ?? 'CORE' : 'CORE');
    const startSector = options.prologue ? PROLOGUE_SECTOR_ID : story.sectors[0];
    const startFlags: StoryFlags = { ...options.flags };
    if (options.prologue) setPreferences({ tutorialSeen: false });
    combatEngineRef.current?.dispose();
    clearActiveRun();
    labRef.current = { ...metaStateRef.current.upgrades };
    lastBreathUsedRef.current = false;
    markRerolls(0);
    const lab = labBonuses(labRef.current);
    const chosenClass = equipClass(resolveClass(classId, expansionsUnlocked(metaStateRef.current) ? options.subclass : null), lab);

    const runSeed = customSeed === undefined ? randomRunSeed() : customSeed >>> 0;
    setSeed(runSeed);
    seedRef.current = runSeed;

    const finalMaxHp = chosenClass.maxHp;
    setSelectedClass(chosenClass);
    selectedClassRef.current = chosenClass;

    setPlayerHp(finalMaxHp);
    playerHpRef.current = finalMaxHp;
    setPlayerMaxHp(finalMaxHp);
    playerMaxHpRef.current = finalMaxHp;
    const startCredits = START_CREDITS + lab.STARTING_CREDITS;
    setCredits(startCredits);
    creditsRef.current = startCredits;

    const initialImplants = startingImplants(lab);
    setImplants(initialImplants);
    implantsRef.current = initialImplants;

    setCurrentSectorId(startSector);
    sectorIdRef.current = startSector;
    setCurrentFloor(1);
    floorRef.current = 1;
    setCorruptionLevel(level);
    corruptionLevelRef.current = level;

    // v4 run state reset (SPEC §3 and §4)
    setStoryFlags(startFlags);
    storyFlagsRef.current = startFlags;
    setAlert(0);
    alertRef.current = 0;

    // What the laboratory puts on the table before setting out. The dock lends its own things.
    const startXp = options.prologue ? 0 : openingXp(lab);
    const startLevel = getLevelForXp(startXp);
    const offers = options.prologue ? { cards: [], implants: [] }
      : openingOffers(runSeed, chosenClass, lab, runExpansions(startSector, subclassById(chosenClass.subclass)?.expansion));

    // Progression reset
    setXp(startXp);
    xpRef.current = startXp;
    setLevel(startLevel);
    levelRef.current = startLevel;
    setTalents([]);
    talentsRef.current = [];
    setPendingLevelUps(startLevel - 1);
    pendingLevelUpsRef.current = startLevel - 1;
    setTalentChoices([]);
    talentChoicesRef.current = [];
    setCardRewardChoices(offers.cards);
    cardRewardChoicesRef.current = offers.cards;
    setImplantRewardChoices(offers.implants);
    implantRewardChoicesRef.current = offers.implants;
    setShopInventory(null);
    shopInventoryRef.current = null;
    setCurrentEncounter(null);
    currentEncounterRef.current = null;
    setCurrentEnemies([]);
    setCombatEngine(null);
    combatEngineRef.current = null;
    setCombatState(null);
    setCombatRewards(null);
    combatRewardsRef.current = null;
    setCurrentEvent(null);
    currentEventRef.current = null;
    setEventOutcome(null);
    eventOutcomeRef.current = null;
    setActiveNodeId(null);
    activeNodeIdRef.current = null;

    const initialDeck = startingDeck(chosenClass, lab, options.prologue ? 0 : level);
    setDeck(initialDeck);
    deckRef.current = initialDeck;

    const choices = generateFloorChoices(startSector, 1, createRng(hashSeed(runSeed, startSector, 1)), level, startFlags);
    setFloorChoices(choices);
    floorChoicesRef.current = choices;

    const initialStats = { ...emptyStats(startCredits), highestLevel: startLevel };
    setStats(initialStats);
    statsRef.current = initialStats;

    runOverProcessedRef.current = false;
    hasRestActionTakenRef.current = false;
    victoryProcessedRef.current = false;

    if (!options.prologue) {
      const meta = { ...metaStateRef.current, attempts: (metaStateRef.current.attempts ?? 0) + 1 };
      metaStateRef.current = meta;
      setMetaState(meta);
    }

    SoundFX.click();
    const firstScreen: GameScreen = offers.cards.length || offers.implants.length ? 'REWARD' : 'SECTOR_MAP';
    setScreen(firstScreen);
    screenRef.current = firstScreen;

    persistActiveRun(firstScreen, {
      classId: chosenClass.id,
      selectedClass: chosenClass,
      seed: runSeed,
      deck: initialDeck,
      playerHp: finalMaxHp,
      playerMaxHp: finalMaxHp,
      credits: startCredits,
      implants: initialImplants,
      floorChoices: choices,
      sectorId: startSector,
      floor: 1,
      corruptionLevel: level,
      xp: startXp,
      level: startLevel,
      talents: [],
      pendingLevelUps: startLevel - 1,
      talentChoices: [],
      cardRewardChoices: offers.cards,
      implantRewardChoices: offers.implants,
      shopInventory: null,
      currentEncounterId: null,
      currentEvent: null,
      eventOutcome: null,
      activeNodeId: null,
      stats: initialStats,
      storyFlags: startFlags,
      alert: 0
    });
    if (firstScreen === 'SECTOR_MAP' && startLevel > 1) openLevelUpScreen();
  };

  /**
   * Leaving the dock is a fresh start with the same class, difficulty and seed:
   * nothing won or lost there can make the run easier or harder.
   */
  const leaveDock = (finished: boolean) => {
    const cls = selectedClassRef.current;
    if (!cls || !isPrologue(sectorIdRef.current)) return;
    const { dockVoice } = storyFlagsRef.current;
    setPreferences(finished ? { prologue: false, tutorialSeen: true } : { prologue: false });
    startRun(cls.id, corruptionLevelRef.current, seedRef.current, { subclass: cls.subclass, flags: finished && dockVoice !== undefined ? { dockVoice } : {} });
  };
  const skipPrologue = () => leaveDock(false);

  const awardVoidShards = (isVictory: boolean) => {
    const story = storyOfSector(sectorIdRef.current);
    const report = shardReport({
      sectorId: sectorIdRef.current, floor: floorRef.current, enemiesDefeated: statsRef.current.enemiesDefeated,
      corruption: corruptionLevelRef.current, victory: isVictory, lab: labBonuses(labRef.current)
    });
    recordRun({ date: new Date().toISOString(), seed: seedRef.current, className: selectedClassRef.current?.name ?? '',
      corruption: corruptionLevelRef.current, exposure: getExposure(storyFlagsRef.current), sector: sectorIdRef.current,
      floor: floorRef.current, victory: isVictory, turns: statsRef.current.turnsTaken,
      implants: implantsRef.current.map(i => i.name), story: story.id, shards: report.total, cause: isVictory ? story.victory : (combatEngineRef.current?.getState().combatLog.slice(1, 3).reverse().join(' ') ?? 'Sistemas colapsados.') });
    const current = metaStateRef.current;
    const next: MetaProgressionState = {
      ...current,
      voidShards: current.voidShards + report.total,
      totalShardsEarned: current.totalShardsEarned + report.total,
      completed: isVictory ? { ...current.completed, [story.id]: (current.completed?.[story.id] ?? 0) + 1 } : current.completed
    };
    metaStateRef.current = next;
    setMetaState(next);
    setLastShards(report);
  };

  const handleGameOver = () => {
    if (runOverProcessedRef.current) return;
    runOverProcessedRef.current = true;
    const engine = combatEngineRef.current;
    if (engine) {
      statsRef.current = { ...statsRef.current,
        damageDealt: statsRef.current.damageDealt + engine.getDamageDealt(),
        enemiesDefeated: statsRef.current.enemiesDefeated + engine.getState().defeatedEnemies.filter(e => !e.isSummon).length };
      setStats(statsRef.current);
    }
    awardVoidShards(false);
    clearActiveRun();
    const defeatedSeed = seedRef.current;
    setTimeout(() => { if (runOverProcessedRef.current && seedRef.current === defeatedSeed) setScreen('GAME_OVER'); }, 1200);
  };

  // --------------------------------------------------------------------------
  // Implant acquisition (Titanium is applied once, here — never per combat)
  // --------------------------------------------------------------------------

  const acquireImplant = (implant: CyberwareImplant): { implants: CyberwareImplant[]; maxHp: number; hp: number } => {
    const current = implantsRef.current;
    if (current.some(i => i.id === implant.id)) {
      return { implants: current, maxHp: playerMaxHpRef.current, hp: playerHpRef.current };
    }
    const newImplants = [...current, implant];
    setImplants(newImplants);
    implantsRef.current = newImplants;
    setStats(prev => {
      const next = { ...prev, implantsCollected: prev.implantsCollected + 1 };
      statsRef.current = next;
      return next;
    });

    let maxHp = playerMaxHpRef.current;
    let hp = playerHpRef.current;
    if (implant.effectId === TITANIUM_EFFECT_ID) {
      const bonus = implant.value ?? 18;
      maxHp += bonus;
      hp = Math.min(maxHp, hp + bonus);
      setPlayerMaxHp(maxHp);
      playerMaxHpRef.current = maxHp;
      setPlayerHp(hp);
      playerHpRef.current = hp;
    }
    return { implants: newImplants, maxHp, hp };
  };

  // --------------------------------------------------------------------------
  // Node selection
  // --------------------------------------------------------------------------

  const selectNode = (node: SectorNode) => {
    const available = floorChoicesRef.current.find(n => n.id === node.id);
    if (screenRef.current !== 'SECTOR_MAP' || !available || !available.isAvailable) return;
    node = available;
    if (node.isCompleted || node.isLocked) return;
    if (!selectedClassRef.current) return;
    setActiveNodeId(node.id);
    activeNodeIdRef.current = node.id;
    SoundFX.click();

    switch (node.type) {
      case 'COMBAT':
      case 'ELITE':
      case 'BOSS': {
        // v4: story flags may point at an encounter variant; the resolved id is
        // what gets persisted, instantiated and rewarded.
        const encounter = resolveEncounterForFlags(node.encounterId);
        if (!encounter) {
          console.warn('Node without a valid encounter:', node.id, node.encounterId);
          setScreen('SECTOR_MAP');
          return;
        }
        startCombat(encounter, node.id, sectorIdRef.current, floorRef.current);
        persistActiveRun('COMBAT', { currentEncounterId: encounter.id, activeNodeId: node.id });
        break;
      }
      case 'EVENT': {
        const eventId = node.eventId || 'DERELICT_AI_CORE';
        const ev = withAvailableOptions(STORY_EVENTS[eventId] || STORY_EVENTS.DERELICT_AI_CORE);
        setCurrentEvent(ev);
        currentEventRef.current = ev;
        setEventOutcome(null);
        eventOutcomeRef.current = null;
        setScreen('EVENT');
        persistActiveRun('EVENT', { currentEvent: ev, eventOutcome: null, activeNodeId: node.id });
        break;
      }
      case 'MERCHANT': {
        const inventory =
          shopInventoryRef.current ??
          generateShopInventory(
            nodeRng(node.id, 'shop'),
            selectedClassRef.current.id,
            implantsRef.current.map(i => i.id),
            selectedClassRef.current.weapon.id,
            poolExpansions()
          );
        setShopInventory(inventory);
        shopInventoryRef.current = inventory;
        setScreen('MERCHANT');
        persistActiveRun('MERCHANT', { activeNodeId: node.id, shopInventory: inventory });
        break;
      }
      case 'REST': {
        hasRestActionTakenRef.current = false;
        setScreen('REST');
        persistActiveRun('REST', { activeNodeId: node.id });
        break;
      }
    }
  };

  // --------------------------------------------------------------------------
  // Combat proxies
  // --------------------------------------------------------------------------

  const selectTarget = (instanceId: string) => {
    combatEngineRef.current?.selectTarget(instanceId);
  };

  const playCard = (cardId: string, targetId?: string) => {
    const engine = combatEngineRef.current;
    if (!engine) return;
    const card = engine.getState().hand.find(c => c.id === cardId);
    if (!card || !engine.canPlayCard(card)) return;
    statsRef.current = { ...statsRef.current, cardsPlayed: statsRef.current.cardsPlayed + 1 };
    setStats(statsRef.current);
    engine.playCard(cardId, targetId);
  };

  const useWeapon = (targetId?: string) => {
    combatEngineRef.current?.useWeapon(targetId);
  };

  const endTurn = () => {
    const engine = combatEngineRef.current;
    if (!engine || !engine.getState().isPlayerTurn || engine.getState().isCombatOver) return;
    statsRef.current = { ...statsRef.current, turnsTaken: statsRef.current.turnsTaken + 1 };
    setStats(statsRef.current);
    engine.endTurn();
  };

  // --------------------------------------------------------------------------
  // Victory → rewards → level ups
  // --------------------------------------------------------------------------

  const proceedAfterCombat = () => {
    const encounter = currentEncounterRef.current;
    const engine = combatEngineRef.current;
    if (!encounter || victoryProcessedRef.current) return;
    if (engine && engine.getState().result !== 'VICTORY') return;
    victoryProcessedRef.current = true;

    // Exactly the numbers the victory overlay showed (see computeCombatRewards).
    const rewards =
      combatRewardsRef.current ??
      (engine ? computeCombatRewards(engine.getState()) : null) ??
      getEncounterRewards(encounter.id);
    const creditsAwarded = rewards.credits;
    const newCredits = creditsRef.current + creditsAwarded;
    setCredits(newCredits);
    creditsRef.current = newCredits;

    // XP and level ups
    const xpAwarded = rewards.xp;
    const newXp = xpRef.current + xpAwarded;
    const newLevel = Math.min(MAX_LEVEL, getLevelForXp(newXp));
    const gainedLevels = Math.max(0, newLevel - levelRef.current);
    setXp(newXp);
    xpRef.current = newXp;
    setLevel(newLevel);
    levelRef.current = newLevel;
    const newPending = pendingLevelUpsRef.current + gainedLevels;
    setPendingLevelUps(newPending);
    pendingLevelUpsRef.current = newPending;

    const defeated = engine?.getState().defeatedEnemies ?? [];
    const killedCount = defeated.filter(e => !e.isSummon).length || defeated.length;
    const newStats: RunStatistics = {
      ...statsRef.current,
      enemiesDefeated: statsRef.current.enemiesDefeated + killedCount,
      creditsEarned: statsRef.current.creditsEarned + creditsAwarded,
      damageDealt: statsRef.current.damageDealt + (engine?.getDamageDealt() ?? 0),
      xpEarned: statsRef.current.xpEarned + xpAwarded,
      highestLevel: Math.max(statsRef.current.highestLevel, newLevel)
    };
    setStats(newStats);
    statsRef.current = newStats;

    // The last boss of the story ends the run.
    if (isFinalEncounter(encounter.id)) {
      awardVoidShards(true);
      clearActiveRun();
      setScreen('VICTORY');
      return;
    }

    // The second dock fight leads straight to the booth: only the first one lends a card.
    const dock = isPrologue(sectorIdRef.current);
    const care = dock ? 0 : labBonuses(labRef.current).FIELD_MEDICINE;
    if (care > 0) {
      const healed = Math.min(playerMaxHpRef.current, playerHpRef.current + care);
      setPlayerHp(healed);
      playerHpRef.current = healed;
    }
    if (dock && floorRef.current > 1) {
      completeActiveNodeAndReturnOrAdvance({ stats: newStats });
      return;
    }

    const nodeId = activeNodeIdRef.current ?? encounter.id;
    const cards = dock
      ? (LOAN_CARDS[selectedClassRef.current?.id ?? ''] ?? LOAN_CARDS.CYBER_OPERATIVE).map(baseId => createCardInstance(baseId))
      : generateCardRewards(
      nodeRng(nodeId, 'cards'),
      selectedClassRef.current?.id ?? 'CYBER_OPERATIVE',
      encounter.tier,
      3,
      poolExpansions()
    );
    setCardRewardChoices(cards);
    cardRewardChoicesRef.current = cards;

    let implantChoices: CyberwareImplant[] = [];
    if (encounter.tier === 'ELITE' || encounter.tier === 'BOSS') {
      implantChoices = generateImplantChoices(
        nodeRng(nodeId, 'implants'),
        implantsRef.current.map(i => i.id),
        2,
        poolExpansions()
      );
    }
    setImplantRewardChoices(implantChoices);
    implantRewardChoicesRef.current = implantChoices;

    setScreen('REWARD');
    persistActiveRun('REWARD', {
      credits: newCredits,
      xp: newXp,
      level: newLevel,
      pendingLevelUps: newPending,
      cardRewardChoices: cards,
      implantRewardChoices: implantChoices,
      stats: newStats
    });
  };

  /** Picks (or skips, with null) the elite/boss implant. Does not close the reward screen. */
  const claimImplantReward = (implantId: string | null) => {
    if (screenRef.current !== 'REWARD' || !implantRewardChoicesRef.current.length) return;
    SoundFX.click();
    if (implantId) {
      const implant =
        implantRewardChoicesRef.current.find(i => i.id === implantId);
      if (!implant) return;
      if (implant) acquireImplant(implant);
    }
    setImplantRewardChoices([]);
    implantRewardChoicesRef.current = [];
    persistActiveRun(undefined, {
      implantRewardChoices: [],
      implants: implantsRef.current,
      playerHp: playerHpRef.current,
      playerMaxHp: playerMaxHpRef.current
    });
    // Before setting out there may be an implant to choose and no card after it.
    if (!cardRewardChoicesRef.current.length) finishRewardScreen();
  };

  const rerollsAllowed = labBonuses(labRef.current).REROLL;
  /** Swaps the offered cards for others. Seeded by how many were used, so a reload gives the same ones. */
  const rerollCardReward = () => {
    if (screenRef.current !== 'REWARD' || isPrologue(sectorIdRef.current) || !cardRewardChoicesRef.current.length ||
        implantRewardChoicesRef.current.length || rerollsUsedRef.current >= labBonuses(labRef.current).REROLL) return;
    const tier = currentEncounterRef.current?.tier ?? (labBonuses(labRef.current).LOCKER_CARD > 1 ? 'ELITE' : 'NORMAL');
    markRerolls(rerollsUsedRef.current + 1);
    const cards = generateCardRewards(
      nodeRng(activeNodeIdRef.current ?? 'hangar', `cards:swap${rerollsUsedRef.current}`),
      selectedClassRef.current?.id ?? 'CYBER_OPERATIVE', tier, 3, poolExpansions()
    );
    setCardRewardChoices(cards);
    cardRewardChoicesRef.current = cards;
    SoundFX.click();
    persistActiveRun('REWARD', { cardRewardChoices: cards });
  };

  /** After the card choice: level-up screen if pending, otherwise back to the map. */
  const finishRewardScreen = () => {
    setCardRewardChoices([]);
    cardRewardChoicesRef.current = [];
    setImplantRewardChoices([]);
    implantRewardChoicesRef.current = [];

    if (pendingLevelUpsRef.current > 0) {
      openLevelUpScreen();
      return;
    }
    completeActiveNodeAndReturnOrAdvance({
      deck: deckRef.current,
      implants: implantsRef.current,
      cardRewardChoices: [],
      implantRewardChoices: []
    });
  };

  const openLevelUpScreen = () => {
    const cls = selectedClassRef.current;
    const nodeId = activeNodeIdRef.current ?? 'levelup';
    const choices = rollTalentChoices(
      nodeRng(nodeId, `talents:${levelRef.current}:${pendingLevelUpsRef.current}`),
      cls?.id ?? 'CYBER_OPERATIVE',
      levelRef.current,
      talentsRef.current.map(t => t.id),
      3,
      poolExpansions()
    );
    setTalentChoices(choices);
    talentChoicesRef.current = choices;
    setScreen('LEVEL_UP');
    persistActiveRun('LEVEL_UP', {
      talentChoices: choices,
      cardRewardChoices: [],
      implantRewardChoices: []
    });
  };

  /**
   * Applies a talent choice. An unknown/empty id (the UI calls chooseTalent('')
   * when the pool had nothing left to offer) still consumes the pending level-up
   * so the LEVEL_UP screen can never soft-lock the run.
   */
  const chooseTalent = (talentId: string) => {
    if (screenRef.current !== 'LEVEL_UP' || pendingLevelUpsRef.current <= 0) return;
    const talent = talentChoicesRef.current.find(t => t.id === talentId);
    if (!talent && (talentId !== '' || talentChoicesRef.current.length > 0)) return;
    talentChoicesRef.current = [];
    SoundFX.heal();

    let newTalents = talentsRef.current;
    let maxHp = playerMaxHpRef.current;
    let hp = playerHpRef.current;

    if (talent) {
      newTalents = [...talentsRef.current, talent];
      setTalents(newTalents);
      talentsRef.current = newTalents;

      if (talent.effectId === 'MAX_HP_UP') {
        const bonus = talent.value ?? 10;
        maxHp += bonus;
        hp = Math.min(maxHp, hp + bonus);
        setPlayerMaxHp(maxHp);
        playerMaxHpRef.current = maxHp;
        setPlayerHp(hp);
        playerHpRef.current = hp;
      }
    }

    const remaining = Math.max(0, pendingLevelUpsRef.current - 1);
    setPendingLevelUps(remaining);
    pendingLevelUpsRef.current = remaining;

    if (remaining > 0) {
      openLevelUpScreen();
      return;
    }

    setTalentChoices([]);
    talentChoicesRef.current = [];
    completeActiveNodeAndReturnOrAdvance({
      talents: newTalents,
      pendingLevelUps: 0,
      talentChoices: [],
      playerHp: hp,
      playerMaxHp: maxHp
    });
  };

  const claimCardReward = (card: Card) => {
    if (screenRef.current !== 'REWARD' || implantRewardChoicesRef.current.length) return;
    const offered = cardRewardChoicesRef.current.find(c => c.id === card.id);
    if (!offered) return;
    card = offered;
    SoundFX.click();
    const newCard = createCardInstance(card.baseId, card.level || 0);
    const newDeck = [...deckRef.current, newCard];
    setDeck(newDeck);
    deckRef.current = newDeck;
    finishRewardScreen();
  };

  const skipReward = () => {
    if (screenRef.current !== 'REWARD' || implantRewardChoicesRef.current.length || !cardRewardChoicesRef.current.length) return;
    SoundFX.click();
    finishRewardScreen();
  };

  // --------------------------------------------------------------------------
  // Floor / node progression
  // --------------------------------------------------------------------------

  const completeActiveNodeAndReturnOrAdvance = (overrides?: Partial<ActiveRunSaveData>) => {
    const previousChoices = floorChoicesRef.current;
    let updatedChoices = [...previousChoices];
    const activeId = activeNodeIdRef.current;
    const activeNode = updatedChoices.find(n => n.id === activeId);

    // v4 SPEC §4: clearing a COMBAT/ELITE/EVENT node raises the alert when some
    // other node of this floor had already been completed — i.e. the player is
    // farming the floor instead of moving on. REST/MERCHANT/BOSS never raise it.
    if (
      activeNode &&
      !activeNode.isCompleted &&
      ALERT_NODE_TYPES.includes(activeNode.type) &&
      previousChoices.some(n => n.id !== activeId && n.isCompleted && ALERT_NODE_TYPES.includes(n.type))
    ) {
      const raised = Math.min(MAX_ALERT, alertRef.current + 1);
      if (raised !== alertRef.current) {
        setAlert(raised);
        alertRef.current = raised;
        const newStats: RunStatistics = {
          ...statsRef.current,
          highestAlert: Math.max(statsRef.current.highestAlert ?? 0, raised)
        };
        setStats(newStats);
        statsRef.current = newStats;
      }
    }

    if (activeId) {
      updatedChoices = updatedChoices.map(node => {
        if (node.id === activeId) return { ...node, isCompleted: true };
        // Exclusive groups: taking one path closes the others.
        if (
          activeNode?.exclusiveGroup &&
          node.exclusiveGroup === activeNode.exclusiveGroup &&
          !node.isCompleted
        ) {
          return { ...node, isLocked: true, isAvailable: false };
        }
        return node;
      });
      setFloorChoices(updatedChoices);
      floorChoicesRef.current = updatedChoices;
    }

    const isBoss = activeNode?.type === 'BOSS' || floorRef.current >= 6;
    const floorDone = updatedChoices.every(n => n.isCompleted || n.isLocked);

    setCurrentEncounter(null);
    currentEncounterRef.current = null;
    setCurrentEnemies([]);
    setCombatEngine(null);
    combatEngineRef.current = null;
    setCombatState(null);
    setCombatRewards(null);
    combatRewardsRef.current = null;

    if (isBoss || floorDone) {
      const { floorChoices: _discarded, ...cleanOverrides } = overrides || {};
      advanceFloor(cleanOverrides);
    } else {
      setScreen('SECTOR_MAP');
      setActiveNodeId(null);
      activeNodeIdRef.current = null;
      persistActiveRun('SECTOR_MAP', {
        floorChoices: updatedChoices,
        activeNodeId: null,
        currentEncounterId: null,
        currentEvent: null,
        eventOutcome: null,
        ...overrides
      });
    }
  };

  const advanceFloor = (overrides?: Partial<ActiveRunSaveData>) => {
    const { floorChoices: _ignored, ...cleanOverrides } = overrides || {};
    const nextFloor = floorRef.current + 1;
    if (isPrologue(sectorIdRef.current) && nextFloor > PROLOGUE_FLOORS) { leaveDock(true); return; }

    setCurrentEvent(null);
    currentEventRef.current = null;
    setEventOutcome(null);
    eventOutcomeRef.current = null;
    setShopInventory(null);
    shopInventoryRef.current = null;
    setActiveNodeId(null);
    activeNodeIdRef.current = null;

    if (nextFloor > 6) {
      const nextSector = nextSectorId(sectorIdRef.current);
      if (nextSector === null) {
        awardVoidShards(true);
        clearActiveRun();
        setScreen('VICTORY');
        return;
      }
      // Sector transition recovery: arriving at the next sector's floor 1 straight
      // out of a boss fight was a wall, so the run heals 30% of max HP (SPEC 5).
      const transitionHeal = Math.round(playerMaxHpRef.current * SECTOR_TRANSITION_HEAL_FRACTION);
      const healedHp = Math.min(playerMaxHpRef.current, playerHpRef.current + transitionHeal);
      setPlayerHp(healedHp);
      playerHpRef.current = healedHp;
      setCurrentSectorId(nextSector);
      sectorIdRef.current = nextSector;
      setCurrentFloor(1);
      floorRef.current = 1;
      // v4 SPEC §4: a new sector means a fresh security grid.
      setAlert(0);
      alertRef.current = 0;
      const choices = generateFloorChoices(
        nextSector,
        1,
        floorRng(nextSector, 1),
        corruptionLevelRef.current,
        storyFlagsRef.current
      );
      setFloorChoices(choices);
      floorChoicesRef.current = choices;
      setScreen('SECTOR_MAP');
      persistActiveRun('SECTOR_MAP', {
        sectorId: nextSector,
        floor: 1,
        alert: 0,
        playerHp: healedHp,
        floorChoices: choices,
        activeNodeId: null,
        currentEncounterId: null,
        currentEvent: null,
        eventOutcome: null,
        shopInventory: null,
        ...cleanOverrides
      });
      return;
    }

    setCurrentFloor(nextFloor);
    floorRef.current = nextFloor;
    const choices = generateFloorChoices(
      sectorIdRef.current,
      nextFloor,
      floorRng(sectorIdRef.current, nextFloor),
      corruptionLevelRef.current,
      storyFlagsRef.current
    );
    setFloorChoices(choices);
    floorChoicesRef.current = choices;
    setScreen('SECTOR_MAP');
    persistActiveRun('SECTOR_MAP', {
      floor: nextFloor,
      floorChoices: choices,
      activeNodeId: null,
      currentEncounterId: null,
      currentEvent: null,
      eventOutcome: null,
      shopInventory: null,
      ...cleanOverrides
    });
  };

  const advanceToNextFloor = () => {
    if (isPrologue(sectorIdRef.current) && !canLeaveFloor(sectorIdRef.current, floorChoicesRef.current)) return;
    SoundFX.click();
    advanceFloor();
  };

  // --------------------------------------------------------------------------
  // Story events
  // --------------------------------------------------------------------------

  const resolveEventChoice = (option: StoryEventOption) => {
    if (screenRef.current !== 'EVENT' || eventOutcomeRef.current !== null) return;
    const actual = currentEventRef.current?.options.find(o => o.id === option.id);
    if (!actual || (actual.requires && !flagConditionHolds(storyFlagsRef.current, actual.requires))) return;
    option = actual;
    const run = { hp: playerHpRef.current, credits: creditsRef.current, classId: selectedClassRef.current?.id };
    if (blockedReason(option, run)) return;
    SoundFX.click();
    const eventRng = nodeRng(activeNodeIdRef.current ?? 'event', `event:${option.id}`);
    const isSuccess = eventRng.next() <= (option.successRate ?? 1.0);
    const outcome = isSuccess ? option.successOutcome : option.failureOutcome || option.successOutcome;

    setEventOutcome(outcome.storyText);
    eventOutcomeRef.current = outcome.storyText;

    let updatedCredits = creditsRef.current;
    let updatedHp = playerHpRef.current;
    let updatedDeck = [...deckRef.current];
    let updatedImplants = implantsRef.current;
    let updatedFlags = storyFlagsRef.current;
    let updatedClass = selectedClassRef.current;

    // v4 SPEC §3: the outcome's flags drive the rest of the Echo-4 chain, the
    // encounter variants and the epilogue, so they are merged before anything
    // else can bail out of this function.
    if (outcome.setFlags && Object.keys(outcome.setFlags).length > 0) {
      updatedFlags = { ...storyFlagsRef.current, ...outcome.setFlags };
      setStoryFlags(updatedFlags);
      storyFlagsRef.current = updatedFlags;
    }

    // v4 SPEC §3: Echo's overclock is a permanent weapon buff for the run.
    if (outcome.weaponDamageDelta && updatedClass) {
      const weapon: Weapon = {
        ...updatedClass.weapon,
        damage: (updatedClass.weapon.damage ?? 0) + outcome.weaponDamageDelta
      };
      updatedClass = { ...updatedClass, weapon };
      setSelectedClass(updatedClass);
      selectedClassRef.current = updatedClass;
    }

    if (outcome.creditsDelta) {
      updatedCredits = Math.max(0, updatedCredits + outcome.creditsDelta);
      setCredits(updatedCredits);
      creditsRef.current = updatedCredits;
    }
    if (outcome.hpDelta) {
      updatedHp = Math.min(playerMaxHpRef.current, updatedHp + outcome.hpDelta);
      setPlayerHp(updatedHp);
      playerHpRef.current = updatedHp;
      if (updatedHp <= 0) {
        handleGameOver();
        return;
      }
    }
    if (outcome.gainCardId) {
      updatedDeck.push(createCardInstance(outcome.gainCardId));
      setDeck(updatedDeck);
      deckRef.current = updatedDeck;
    }
    if (outcome.gainImplantId && IMPLANTS_DATABASE[outcome.gainImplantId]) {
      const result = acquireImplant(IMPLANTS_DATABASE[outcome.gainImplantId]);
      updatedImplants = result.implants;
      updatedHp = result.hp;
    }
    if (outcome.removeCardPrompt) {
      const malwareIndex = updatedDeck.findIndex(c => c.type === 'MALWARE');
      if (malwareIndex !== -1) {
        updatedDeck = updatedDeck.filter((_, idx) => idx !== malwareIndex);
      } else if (updatedDeck.length > 4) {
        let starterIndex = updatedDeck.findIndex(
          c => c.baseId === 'KINETIC_STRIKE' || c.baseId === 'NANITE_SWARM' || c.baseId === 'VOID_DART'
        );
        if (starterIndex === -1) starterIndex = 0;
        updatedDeck = updatedDeck.filter((_, idx) => idx !== starterIndex);
      }
      setDeck(updatedDeck);
      deckRef.current = updatedDeck;
    }

    persistActiveRun('EVENT', {
      credits: updatedCredits,
      playerHp: updatedHp,
      playerMaxHp: playerMaxHpRef.current,
      deck: updatedDeck,
      implants: updatedImplants,
      currentEvent: currentEventRef.current,
      eventOutcome: outcome.storyText,
      storyFlags: updatedFlags,
      selectedClass: updatedClass ?? undefined
    });
  };

  const closeEventModal = () => {
    setEventOutcome(null);
    eventOutcomeRef.current = null;
    setCurrentEvent(null);
    currentEventRef.current = null;
    completeActiveNodeAndReturnOrAdvance({ currentEvent: null, eventOutcome: null });
  };

  // --------------------------------------------------------------------------
  // Deck / shop / rest
  // --------------------------------------------------------------------------

  const upgradeCardInDeck = (cardId: string, isFree: boolean = false): boolean => {
    if (isFree ? screenRef.current !== 'REST' || hasRestActionTakenRef.current : screenRef.current !== 'MERCHANT') return false;
    const cardIndex = deckRef.current.findIndex(c => c.id === cardId);
    if (cardIndex === -1) return false;

    const targetCard = deckRef.current[cardIndex];
    if ((targetCard.level || 0) >= 2) {
      SoundFX.errorBuzz();
      return false;
    }

    let cost = isFree ? 0 : 35;
    if (!isFree && corruptionLevelRef.current >= 3) cost = Math.round(cost * 1.3);
    if (creditsRef.current < cost) {
      SoundFX.errorBuzz();
      return false;
    }

    const upgraded = upgradeCard(targetCard);
    const newDeck = [...deckRef.current];
    newDeck[cardIndex] = upgraded;
    const newCredits = creditsRef.current - cost;
    hasRestActionTakenRef.current = true;
    setCredits(newCredits);
    creditsRef.current = newCredits;
    setDeck(newDeck);
    deckRef.current = newDeck;
    SoundFX.click();
    persistActiveRun(undefined, { deck: newDeck, credits: newCredits });
    return true;
  };

  const removeCardFromDeck = (cardId: string): boolean => {
    if (screenRef.current !== 'MERCHANT') return false;
    if (deckRef.current.length <= 4) {
      SoundFX.errorBuzz();
      return false;
    }
    let cost = 45;
    if (corruptionLevelRef.current >= 3) cost = Math.round(cost * 1.3);
    if (creditsRef.current < cost) {
      SoundFX.errorBuzz();
      return false;
    }
    const targetIndex = deckRef.current.findIndex(c => c.id === cardId);
    if (targetIndex === -1) return false;

    const newDeck = deckRef.current.filter((_, idx) => idx !== targetIndex);
    const newCredits = creditsRef.current - cost;
    setCredits(newCredits);
    creditsRef.current = newCredits;
    setDeck(newDeck);
    deckRef.current = newDeck;
    SoundFX.click();
    persistActiveRun(undefined, { deck: newDeck, credits: newCredits });
    return true;
  };

  const buyCardInShop = (card: Card): boolean => {
    if (screenRef.current !== 'MERCHANT') return false;
    const offered = shopInventoryRef.current?.cards.find(c => c.id === card.id);
    if (!offered) return false;
    card = offered;
    let cost = card.costInShop || 40;
    if (corruptionLevelRef.current >= 3) cost = Math.round(cost * 1.3);
    if (creditsRef.current < cost) {
      SoundFX.errorBuzz();
      return false;
    }
    const newCredits = creditsRef.current - cost;
    const cardToAdd = deckRef.current.some(c => c.id === card.id)
      ? createCardInstance(card.baseId, card.level || 0)
      : card;
    const newDeck = [...deckRef.current, cardToAdd];
    setCredits(newCredits);
    creditsRef.current = newCredits;
    setDeck(newDeck);
    deckRef.current = newDeck;

    // Sold out: remove it from the persisted inventory.
    const inventory = shopInventoryRef.current;
    const newInventory: ShopInventory | null = inventory
      ? { ...inventory, cards: inventory.cards.filter(c => c.id !== card.id) }
      : null;
    setShopInventory(newInventory);
    shopInventoryRef.current = newInventory;

    SoundFX.click();
    persistActiveRun(undefined, { credits: newCredits, deck: newDeck, shopInventory: newInventory });
    return true;
  };

  const buyImplantInShop = (implant: CyberwareImplant): boolean => {
    if (screenRef.current !== 'MERCHANT') return false;
    const offered = shopInventoryRef.current?.implants.find(i => i.id === implant.id);
    if (!offered) return false;
    implant = offered;
    let cost = implant.costInShop || 75;
    if (corruptionLevelRef.current >= 3) cost = Math.round(cost * 1.3);
    if (creditsRef.current < cost || implantsRef.current.some(i => i.id === implant.id)) {
      SoundFX.errorBuzz();
      return false;
    }
    const newCredits = creditsRef.current - cost;
    setCredits(newCredits);
    creditsRef.current = newCredits;
    const result = acquireImplant(implant);

    const inventory = shopInventoryRef.current;
    const newInventory: ShopInventory | null = inventory
      ? { ...inventory, implants: inventory.implants.filter(i => i.id !== implant.id) }
      : null;
    setShopInventory(newInventory);
    shopInventoryRef.current = newInventory;

    SoundFX.click();
    persistActiveRun(undefined, {
      credits: newCredits,
      implants: result.implants,
      playerHp: result.hp,
      playerMaxHp: result.maxHp,
      shopInventory: newInventory
    });
    return true;
  };

  // --------------------------------------------------------------------------
  // Forge: enchantments, transformation and weapons (v4, SPEC §1 and §5)
  // --------------------------------------------------------------------------

  /**
   * The offers for one deck card. They are rolled from the node rng (so they are
   * stable for a given visit even before they are stored) and written into
   * `shopInventory.enchantOffers` so a reload can never reroll them.
   * The forge may ask for offers while rendering, so the React state update is
   * deferred to a microtask; the ref and the save are what the rest of the
   * context reads, and both are correct immediately.
   */
  const getEnchantmentOffers = (cardId: string): EnchantmentDefinition[] => {
    const card = deckRef.current.find(c => c.id === cardId);
    if (!card) return [];

    const inventory = shopInventoryRef.current;
    const stored = inventory?.enchantOffers?.[cardId];
    if (stored) {
      return stored.map(id => ENCHANTMENTS[id]).filter((e): e is EnchantmentDefinition => !!e);
    }

    const offers: EnchantmentDefinition[] = rollEnchantmentOffers(
      nodeRng(activeNodeIdRef.current ?? 'forge', `enchant:${card.baseId}:${deckRef.current.findIndex(c => c.id === cardId)}`),
      card
    );
    if (inventory) {
      const offerIds = offers.map(o => o.id);
      const stamp = (base: ShopInventory): ShopInventory => ({
        ...base,
        enchantOffers: { ...(base.enchantOffers ?? {}), [cardId]: offerIds }
      });
      shopInventoryRef.current = stamp(inventory);
      const visitId = activeNodeIdRef.current;
      queueMicrotask(() => {
        const latest = shopInventoryRef.current;
        if (!latest || activeNodeIdRef.current !== visitId || screenRef.current !== 'MERCHANT') return;
        const merged = stamp(latest);
        shopInventoryRef.current = merged;
        setShopInventory(merged);
        persistActiveRun(undefined, { shopInventory: merged });
      });
    }
    return offers;
  };

  /** Bakes one enchantment into a deck card. A card can only ever carry one. */
  const enchantCardInDeck = (cardId: string, enchantmentId: EnchantmentId): boolean => {
    if (screenRef.current !== 'MERCHANT' || !getEnchantmentOffers(cardId).some(e => e.id === enchantmentId)) return false;
    const cardIndex = deckRef.current.findIndex(c => c.id === cardId);
    if (cardIndex === -1) {
      SoundFX.errorBuzz();
      return false;
    }
    const targetCard = deckRef.current[cardIndex];
    if (targetCard.enchantment || !canEnchant(targetCard, enchantmentId)) {
      SoundFX.errorBuzz();
      return false;
    }
    const cost = forgePrice(ENCHANT_PRICE);
    if (creditsRef.current < cost) {
      SoundFX.errorBuzz();
      return false;
    }

    const newDeck = [...deckRef.current];
    newDeck[cardIndex] = applyEnchantment(targetCard, enchantmentId);
    const newCredits = creditsRef.current - cost;
    hasRestActionTakenRef.current = true;
    setCredits(newCredits);
    creditsRef.current = newCredits;
    setDeck(newDeck);
    deckRef.current = newDeck;

    SoundFX.enchant();
    persistActiveRun(undefined, {
      deck: newDeck,
      credits: newCredits,
      shopInventory: shopInventoryRef.current
    });
    return true;
  };

  /** Rerolls a deck card into a different card of the same rarity. */
  const transformCardInDeck = (cardId: string): boolean => {
    if (screenRef.current !== 'MERCHANT') return false;
    const cardIndex = deckRef.current.findIndex(c => c.id === cardId);
    if (cardIndex === -1) {
      SoundFX.errorBuzz();
      return false;
    }
    const cost = forgePrice(TRANSFORM_PRICE);
    if (creditsRef.current < cost) {
      SoundFX.errorBuzz();
      return false;
    }
    const targetCard = deckRef.current[cardIndex];
    const transformed = transformCard(
      nodeRng(activeNodeIdRef.current ?? 'forge', `transform:${targetCard.baseId}:${cardIndex}`),
      targetCard,
      selectedClassRef.current?.id ?? 'CYBER_OPERATIVE',
      poolExpansions()
    );
    if (!transformed) {
      SoundFX.errorBuzz();
      return false;
    }

    const newDeck = [...deckRef.current];
    newDeck[cardIndex] = transformed;
    const newCredits = creditsRef.current - cost;
    hasRestActionTakenRef.current = true;
    setCredits(newCredits);
    creditsRef.current = newCredits;
    setDeck(newDeck);
    deckRef.current = newDeck;

    // The old card is gone: its enchantment offers no longer describe anything.
    const inventory = shopInventoryRef.current;
    let newInventory = inventory;
    if (inventory?.enchantOffers && inventory.enchantOffers[cardId]) {
      const { [cardId]: _consumed, ...remaining } = inventory.enchantOffers;
      newInventory = { ...inventory, enchantOffers: remaining };
      setShopInventory(newInventory);
      shopInventoryRef.current = newInventory;
    }

    SoundFX.enchant();
    persistActiveRun(undefined, {
      deck: newDeck,
      credits: newCredits,
      shopInventory: newInventory
    });
    return true;
  };

  /**
   * Buys the weapon the forge is offering this visit. The meta WEAPON_OVERCLOCK
   * bonus is re-applied exactly as `startRun` does, so a bought weapon is worth
   * the same as one the class started with.
   */
  const buyWeaponInShop = (weaponId: string): boolean => {
    const inventory = shopInventoryRef.current;
    const offer = inventory?.weapon ?? null;
    const cls = selectedClassRef.current;
    if (!inventory || !offer || offer.id !== weaponId || !cls) {
      SoundFX.errorBuzz();
      return false;
    }
    const cost = forgePrice(offer.costInShop ?? WEAPONS[weaponId]?.costInShop ?? DEFAULT_WEAPON_COST);
    if (creditsRef.current < cost) {
      SoundFX.errorBuzz();
      return false;
    }

    const newWeapon: Weapon = overclockWeapon({ ...offer, currentCooldown: 0 }, labBonuses(labRef.current));
    const newClass: CharacterClass = { ...cls, weapon: newWeapon };
    const newCredits = creditsRef.current - cost;
    const newInventory: ShopInventory = { ...inventory, weapon: null };

    hasRestActionTakenRef.current = true;
    setSelectedClass(newClass);
    selectedClassRef.current = newClass;
    setCredits(newCredits);
    creditsRef.current = newCredits;
    setShopInventory(newInventory);
    shopInventoryRef.current = newInventory;

    SoundFX.click();
    persistActiveRun(undefined, {
      selectedClass: newClass,
      credits: newCredits,
      shopInventory: newInventory
    });
    return true;
  };

  const restHeal = () => {
    if (screenRef.current !== 'REST' || hasRestActionTakenRef.current) return;
    const healVal = Math.round(playerMaxHpRef.current * REST_HEAL_FRACTION);
    const newHp = Math.min(playerMaxHpRef.current, playerHpRef.current + healVal);
    hasRestActionTakenRef.current = true;
    setPlayerHp(newHp);
    playerHpRef.current = newHp;
    SoundFX.heal();
    completeActiveNodeAndReturnOrAdvance({ playerHp: newHp });
  };

  const leaveRestOrShop = () => {
    SoundFX.click();
    const currentNode = floorChoicesRef.current.find(n => n.id === activeNodeIdRef.current);
    if (currentNode?.type === 'REST' && !hasRestActionTakenRef.current) {
      // Left the rest station without using it: the node stays available.
      setScreen('SECTOR_MAP');
      setActiveNodeId(null);
      activeNodeIdRef.current = null;
      persistActiveRun('SECTOR_MAP', { activeNodeId: null });
      return;
    }
    setShopInventory(null);
    shopInventoryRef.current = null;
    completeActiveNodeAndReturnOrAdvance({ shopInventory: null });
  };

  const restartRun = () => {
    combatEngineRef.current?.dispose();
    clearActiveRun();
    setScreen('CLASS_SELECT');
  };

  const pactKey = `pactOffersSector${currentSectorId}`;
  const frozenPacts = typeof storyFlags[pactKey] === 'string' ? String(storyFlags[pactKey]).split(',') : undefined;
  const pactChoices = screen === 'SECTOR_MAP' && !isPrologue(currentSectorId) && currentFloor >= 3 && currentFloor < 6 && !storyFlags[`pactSector${currentSectorId}`]
    ? rollPacts(seed, currentSectorId, implants.map(i => i.id), { deck, weapon: selectedClass?.weapon, talents, implants }, frozenPacts) : [];
  // Freeze the first visible offer. Later purchases, rewards and reloads cannot reroll it.
  useEffect(() => {
    if (!pactChoices.length || frozenPacts) return;
    const flags = { ...storyFlagsRef.current, [pactKey]: pactChoices.map(r => r.id).join(',') };
    storyFlagsRef.current = flags;
    setStoryFlags(flags);
    persistActiveRun('SECTOR_MAP', { storyFlags: flags });
  }, [screen, currentFloor, currentSectorId, seed, storyFlags, deck, selectedClass, talents, implants]);
  const resolvePact = (implantId: string | null) => {
    if (screenRef.current !== 'SECTOR_MAP' || floorRef.current < 3 || floorRef.current >= 6) return;
    const flag = `pactSector${sectorIdRef.current}`;
    if (storyFlagsRef.current[flag]) return;
    const savedIds = storyFlagsRef.current[`pactOffersSector${sectorIdRef.current}`];
    const offers = rollPacts(seedRef.current, sectorIdRef.current, implantsRef.current.map(i => i.id),
      { deck: deckRef.current, weapon: selectedClassRef.current?.weapon, talents: talentsRef.current, implants: implantsRef.current },
      typeof savedIds === 'string' ? savedIds.split(',') : undefined);
    const chosen = offers.find(i => i.id === implantId);
    if (implantId && !chosen) return;
    const nextExposure = Math.min(3, getExposure(storyFlagsRef.current) + (chosen ? 1 : 0));
    const pactStoryFlag = chosen ? PACT_STORY_FLAG_FOR_DEVICE[chosen.id] : undefined;
    const flags: StoryFlags = {
      ...storyFlagsRef.current,
      [flag]: true,
      voidExposure: nextExposure,
      ...(pactStoryFlag ? { [pactStoryFlag]: true } : {})
    };
    storyFlagsRef.current = flags;
    setStoryFlags(flags);
    if (chosen) {
      implantsRef.current = [...implantsRef.current, chosen];
      setImplants(implantsRef.current);
      statsRef.current = { ...statsRef.current, implantsCollected: statsRef.current.implantsCollected + 1 };
      setStats(statsRef.current);
      SoundFX.shock();
    } else SoundFX.click();
    persistActiveRun('SECTOR_MAP');
  };

  const xpToNextLevel =
    level >= MAX_LEVEL
      ? null
      : {
          current: xp - (XP_THRESHOLDS[level - 1] ?? 0),
          required: (XP_THRESHOLDS[level] ?? 0) - (XP_THRESHOLDS[level - 1] ?? 0)
        };

  return (
    <GameContext.Provider
      value={{
        screen,
        selectedClass,
        currentSectorId,
        currentFloor,
        deck,
        playerHp,
        playerMaxHp,
        credits,
        implants,
        corruptionLevel,
        setCorruptionLevel,
        seed,
        voidExposure: getExposure(storyFlags),
        pactChoices,
        resolvePact,
        storyFlags,
        alert,
        xp,
        level,
        talents,
        pendingLevelUps,
        talentChoices,
        xpToNextLevel,
        currentEncounter,
        currentEnemies,
        combatRewards,
        currentEvent,
        eventOutcome,
        combatEngine,
        combatState,
        floorChoices,
        cardRewardChoices,
        implantRewardChoices,
        shopInventory,
        isDeckModalOpen,
        isImplantsModalOpen,
        isQuantumModalOpen,
        openDeckModal: () => setIsDeckModalOpen(true),
        closeDeckModal: () => setIsDeckModalOpen(false),
        openImplantsModal: () => setIsImplantsModalOpen(true),
        closeImplantsModal: () => setIsImplantsModalOpen(false),
        openQuantumModal: () => setIsQuantumModalOpen(true),
        closeQuantumModal: () => setIsQuantumModalOpen(false),
        inspectedCard,
        openCardInspector: (c: Card) => setInspectedCard(c),
        closeCardInspector: () => setInspectedCard(null),
        isMuted,
        toggleMute,
        stats,
        metaState,
        buyMetaUpgrade,
        lastShards,
        isOpening: (screen === 'REWARD' || screen === 'LEVEL_UP') && activeNodeId === null,
        rerollsLeft: Math.max(0, rerollsAllowed - rerollsUsed),
        rerollCardReward,
        hasSavedRun: !!savedRunData,
        savedRunData,
        saveWarning,
        resumeSavedRun,
        abandonSavedRun,
        startRun,
        skipPrologue,
        dockRetries,
        selectNode,
        advanceToNextFloor,
        selectTarget,
        playCard,
        useWeapon,
        endTurn,
        proceedAfterCombat,
        claimImplantReward,
        claimCardReward,
        skipReward,
        chooseTalent,
        resolveEventChoice,
        closeEventModal,
        upgradeCardInDeck,
        removeCardFromDeck,
        buyCardInShop,
        buyImplantInShop,
        restHeal,
        leaveRestOrShop,
        restartRun,
        getEnchantmentOffers,
        enchantCardInDeck,
        transformCardInDeck,
        buyWeaponInShop
      }}
    >
      {children}
    </GameContext.Provider>
  );
};

export const useGame = () => {
  const ctx = useContext(GameContext);
  if (!ctx) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return ctx;
};
