import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  GameScreen, 
  CharacterClass, 
  Card, 
  Enemy, 
  CyberwareImplant, 
  StoryEvent, 
  SectorNode, 
  RunStatistics,
  StoryEventOption,
  MetaProgressionState,
  ActiveRunSaveData
} from '../types/game';
import { CHARACTER_CLASSES } from '../data/classes';
import { CARD_DATABASE, createCardInstance, upgradeCard } from '../data/cards';
import { createEnemyInstance } from '../data/enemies';
import { IMPLANTS_DATABASE } from '../data/implants';
import { STORY_EVENTS } from '../data/events';
import { SECTORS, generateFloorChoices } from '../data/sectors';
import { CORRUPTION_LEVELS } from '../data/corruption';
import { CombatEngine, CombatState } from './CombatEngine';
import { SoundFX } from '../audio/SoundFX';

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
  
  // Active states
  currentEnemy: Enemy | null;
  currentEvent: StoryEvent | null;
  eventOutcome: string | null;
  combatEngine: CombatEngine | null;
  combatState: CombatState | null;
  floorChoices: SectorNode[];
  cardRewardChoices: Card[];
  implantReward: CyberwareImplant | null;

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
  buyMetaUpgrade: (upgradeId: string, cost: number) => boolean;

  // Auto-Save / Resume
  hasSavedRun: boolean;
  savedRunData: ActiveRunSaveData | null;
  resumeSavedRun: () => void;
  abandonSavedRun: () => void;

  // Actions
  startRun: (classId: string, level?: number) => void;
  selectNode: (node: SectorNode) => void;
  advanceToNextFloor: () => void;
  playCard: (cardId: string) => void;
  useWeapon: () => void;
  endTurn: () => void;
  proceedAfterCombat: () => void;
  claimCardReward: (card: Card) => void;
  skipReward: () => void;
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
}

const META_STORAGE_KEY = 'voidcaster_meta_state_v1';
const SAVE_RUN_STORAGE_KEY = 'voidcaster_saved_run_v1';

const initialMetaState: MetaProgressionState = {
  voidShards: 50, // Starting bonus for early experimentation
  totalShardsEarned: 50,
  upgrades: {}
};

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

  // Navigation & Encounters
  const [floorChoices, setFloorChoices] = useState<SectorNode[]>([]);
  const [currentEnemy, setCurrentEnemy] = useState<Enemy | null>(null);
  const [currentEvent, setCurrentEvent] = useState<StoryEvent | null>(null);
  const [eventOutcome, setEventOutcome] = useState<string | null>(null);

  // Combat State
  const [combatEngine, setCombatEngine] = useState<CombatEngine | null>(null);
  const [combatState, setCombatState] = useState<CombatState | null>(null);

  // Rewards
  const [cardRewardChoices, setCardRewardChoices] = useState<Card[]>([]);
  const [implantReward, setImplantReward] = useState<CyberwareImplant | null>(null);

  // Modals & Audio
  const [isDeckModalOpen, setIsDeckModalOpen] = useState<boolean>(false);
  const [isImplantsModalOpen, setIsImplantsModalOpen] = useState<boolean>(false);
  const [isQuantumModalOpen, setIsQuantumModalOpen] = useState<boolean>(false);
  const [inspectedCard, setInspectedCard] = useState<Card | null>(null);
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Meta-Progression
  const [metaState, setMetaState] = useState<MetaProgressionState>(() => {
    try {
      const saved = localStorage.getItem(META_STORAGE_KEY);
      return saved ? JSON.parse(saved) : initialMetaState;
    } catch {
      return initialMetaState;
    }
  });

  // Saved Run
  const [savedRunData, setSavedRunData] = useState<ActiveRunSaveData | null>(() => {
    try {
      const saved = localStorage.getItem(SAVE_RUN_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Run statistics
  const [stats, setStats] = useState<RunStatistics>({
    damageDealt: 0,
    cardsPlayed: 0,
    enemiesDefeated: 0,
    creditsEarned: 45,
    turnsTaken: 0,
    implantsCollected: 0
  });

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
    setIsMuted(muted);
  };

  /** Persist active run to localStorage */
  const persistActiveRun = (customScreen?: GameScreen, overrides?: Partial<ActiveRunSaveData>) => {
    if (!selectedClass) return;
    try {
      const saveData: ActiveRunSaveData = {
        screen: customScreen || overrides?.screen || screen,
        classId: selectedClass.id,
        sectorId: overrides?.sectorId ?? currentSectorId,
        floor: overrides?.floor ?? currentFloor,
        deck: overrides?.deck ?? deck,
        playerHp: overrides?.playerHp ?? playerHp,
        playerMaxHp: overrides?.playerMaxHp ?? playerMaxHp,
        credits: overrides?.credits ?? credits,
        implants: overrides?.implants ?? implants,
        corruptionLevel: overrides?.corruptionLevel ?? corruptionLevel,
        floorChoices: overrides?.floorChoices ?? floorChoices,
        currentEnemy: overrides?.currentEnemy ?? (currentEnemy || undefined),
        stats: overrides?.stats ?? stats
      };
      localStorage.setItem(SAVE_RUN_STORAGE_KEY, JSON.stringify(saveData));
      setSavedRunData(saveData);
    } catch (e) {
      console.warn('Could not save active run:', e);
    }
  };

  /** Clear saved run upon death or victory */
  const clearActiveRun = () => {
    try {
      localStorage.removeItem(SAVE_RUN_STORAGE_KEY);
      setSavedRunData(null);
    } catch (e) {
      console.warn('Could not clear active run:', e);
    }
  };

  /** Buy a persistent Meta-Upgrade */
  const buyMetaUpgrade = (upgradeId: string, cost: number): boolean => {
    if (metaState.voidShards < cost) {
      SoundFX.errorBuzz();
      return false;
    }
    const currentLvl = metaState.upgrades[upgradeId] || 0;
    setMetaState(prev => ({
      ...prev,
      voidShards: prev.voidShards - cost,
      upgrades: {
        ...prev.upgrades,
        [upgradeId]: currentLvl + 1
      }
    }));
    SoundFX.heal();
    return true;
  };

  /** Resume an ongoing saved run from LocalStorage */
  const resumeSavedRun = () => {
    if (!savedRunData) return;
    const cls = CHARACTER_CLASSES.find(c => c.id === savedRunData.classId) || CHARACTER_CLASSES[0];
    setSelectedClass(cls);
    setCurrentSectorId(savedRunData.sectorId);
    setCurrentFloor(savedRunData.floor);
    setDeck(savedRunData.deck);
    setPlayerHp(savedRunData.playerHp);
    setPlayerMaxHp(savedRunData.playerMaxHp);
    setCredits(savedRunData.credits);
    setImplants(savedRunData.implants);
    setCorruptionLevel(savedRunData.corruptionLevel || 0);
    setFloorChoices(savedRunData.floorChoices || generateFloorChoices(savedRunData.sectorId, savedRunData.floor));
    setStats(savedRunData.stats);

    SoundFX.click();
    SoundFX.startAmbientDrone();

    // If saved mid-combat
    if (savedRunData.screen === 'COMBAT' && savedRunData.currentEnemy) {
      setCurrentEnemy(savedRunData.currentEnemy);
      const engine = new CombatEngine(
        cls,
        savedRunData.deck,
        savedRunData.currentEnemy,
        savedRunData.implants,
        savedRunData.playerHp,
        (newState) => {
          setCombatState({ ...newState });
          setPlayerHp(newState.playerHp);
          if (newState.isCombatOver && newState.result === 'DEFEAT') {
            handleGameOver();
          }
        }
      );
      setCombatEngine(engine);
      setCombatState(engine.getState());
      setScreen('COMBAT');
    } else {
      setScreen(savedRunData.screen || 'SECTOR_MAP');
    }
  };

  /** Discard active run */
  const abandonSavedRun = () => {
    clearActiveRun();
    SoundFX.click();
  };

  /** Start a fresh game applying Meta-Upgrades and Corruption */
  const startRun = (classId: string, level: number = corruptionLevel) => {
    clearActiveRun();
    const templateClass = CHARACTER_CLASSES.find(c => c.id === classId) || CHARACTER_CLASSES[0];
    const chosenClass: CharacterClass = JSON.parse(JSON.stringify(templateClass));

    // Meta-Upgrade Bonuses
    const hpBonus = (metaState.upgrades['HULL_REINFORCEMENT'] || 0) * 6;
    const shieldBonus = (metaState.upgrades['SHIELD_CAPACITOR'] || 0) * 4;
    const creditBonus = (metaState.upgrades['STARTING_CREDITS'] || 0) * 25;
    const weaponOverclock = (metaState.upgrades['WEAPON_OVERCLOCK'] || 0) * 2;
    const hasReserveCell = (metaState.upgrades['RESERVE_CELL'] || 0) > 0;

    const finalMaxHp = chosenClass.maxHp + hpBonus;
    chosenClass.maxHp = finalMaxHp;
    chosenClass.startingShield = chosenClass.startingShield + shieldBonus;
    setSelectedClass(chosenClass);

    setPlayerHp(finalMaxHp);
    setPlayerMaxHp(finalMaxHp);
    setCredits(45 + creditBonus);

    const initialImplants: CyberwareImplant[] = [];
    if (hasReserveCell) {
      initialImplants.push({
        id: 'RESERVE_CELL',
        name: 'Célula de Reserva Cuántica',
        description: '+1 de Energía en el Turno 1 de cada combate.',
        rarity: 'RARE',
        icon: 'Zap',
        trigger: 'TURN_START',
        effectId: 'STARTING_ENERGY'
      });
    }
    setImplants(initialImplants);

    setCurrentSectorId(1);
    setCurrentFloor(1);
    setCorruptionLevel(level);

    // Starting weapon with overclock bonus
    const startingWeapon = {
      ...chosenClass.weapon,
      damage: chosenClass.weapon.damage ? chosenClass.weapon.damage + weaponOverclock : undefined,
      shield: chosenClass.weapon.shield ? chosenClass.weapon.shield + weaponOverclock : undefined
    };
    chosenClass.weapon = startingWeapon;

    // Starting deck (+ Malware if Corruption >= 2)
    let initialDeck = chosenClass.startingDeck.map(baseId => createCardInstance(baseId));
    if (level >= 2) {
      initialDeck.push(createCardInstance('MALWARE_GLITCH'));
    }
    setDeck(initialDeck);

    // Floor choices
    const choices = generateFloorChoices(1, 1);
    setFloorChoices(choices);

    setStats({
      damageDealt: 0,
      cardsPlayed: 0,
      enemiesDefeated: 0,
      creditsEarned: 45 + creditBonus,
      turnsTaken: 0,
      implantsCollected: 0
    });

    SoundFX.click();
    SoundFX.startAmbientDrone();
    setScreen('SECTOR_MAP');
  };

  /** Award Void Shards based on run accomplishments and Corruption multiplier */
  const awardVoidShards = (isVictory: boolean) => {
    const mult = CORRUPTION_LEVELS.find(c => c.level === corruptionLevel)?.shardMultiplier || 1.0;
    const baseShards = (stats.enemiesDefeated * 4) + (stats.cardsPlayed * 0.4) + (currentFloor * 3) + (isVictory ? 75 : 10);
    const earned = Math.round(baseShards * mult);

    setMetaState(prev => ({
      ...prev,
      voidShards: prev.voidShards + earned,
      totalShardsEarned: prev.totalShardsEarned + earned
    }));

    return earned;
  };

  const handleGameOver = () => {
    awardVoidShards(false);
    clearActiveRun();
    setTimeout(() => setScreen('GAME_OVER'), 1200);
  };

  /** Player chooses which node to visit on the current floor */
  const selectNode = (node: SectorNode) => {
    if (node.isCompleted) return;
    setActiveNodeId(node.id);
    SoundFX.click();

    switch (node.type) {
      case 'COMBAT':
      case 'ELITE':
      case 'BOSS': {
        const enemyId = node.enemyId || 'SECURITY_DRONE';
        let enemyInstance = createEnemyInstance(enemyId);

        // Corruption Level 1: Enemies deal +15% damage
        if (corruptionLevel >= 1) {
          enemyInstance.intentSequence = enemyInstance.intentSequence.map(intent => {
            if (intent.type === 'ATTACK' && intent.value) {
              return { ...intent, value: Math.round(intent.value * 1.15) };
            }
            return intent;
          });
          enemyInstance.currentIntent = { ...enemyInstance.intentSequence[0] };
        }

        // Corruption Level 4: Elites gain +25% HP and Overclock
        if (corruptionLevel >= 4 && enemyInstance.isElite) {
          enemyInstance.maxHp = Math.round(enemyInstance.maxHp * 1.25);
          enemyInstance.hp = enemyInstance.maxHp;
          enemyInstance.statuses.OVERCLOCK = 5;
        }

        // Corruption Level 5: Boss Singularity gains +50 HP
        if (corruptionLevel >= 5 && enemyInstance.isBoss && enemyInstance.id === 'SINGULARITY_CORE') {
          enemyInstance.maxHp += 50;
          enemyInstance.hp = enemyInstance.maxHp;
          enemyInstance.shield += 25;
        }

        setCurrentEnemy(enemyInstance);

        const engine = new CombatEngine(
          selectedClass!,
          deck,
          enemyInstance,
          implants,
          playerHp,
          (newState) => {
            setCombatState({ ...newState });
            setPlayerHp(newState.playerHp);
            if (newState.isCombatOver && newState.result === 'DEFEAT') {
              handleGameOver();
            }
          }
        );

        setCombatEngine(engine);
        setCombatState(engine.getState());
        setScreen('COMBAT');
        break;
      }
      case 'EVENT': {
        const eventId = node.eventId || 'DERELICT_AI_CORE';
        const ev = STORY_EVENTS[eventId] || STORY_EVENTS.DERELICT_AI_CORE;
        setCurrentEvent(ev);
        setEventOutcome(null);
        setScreen('EVENT');
        break;
      }
      case 'MERCHANT': {
        setScreen('MERCHANT');
        break;
      }
      case 'REST': {
        setScreen('REST');
        break;
      }
    }
  };

  // Combat proxy actions
  const playCard = (cardId: string) => {
    if (combatEngine) {
      combatEngine.playCard(cardId);
      setStats(prev => ({
        ...prev,
        cardsPlayed: prev.cardsPlayed + 1
      }));
    }
  };

  const useWeapon = () => {
    if (combatEngine) {
      combatEngine.useWeapon();
    }
  };

  const endTurn = () => {
    if (combatEngine) {
      combatEngine.endTurn();
      setStats(prev => ({
        ...prev,
        turnsTaken: prev.turnsTaken + 1
      }));
    }
  };

  /** Combat Victory Handler: Generates 3 card choices and credits */
  const proceedAfterCombat = () => {
    if (!currentEnemy) return;

    let creditsAwarded = currentEnemy.rewards.credits;
    if (implants.some(i => i.effectId === 'BONUS_CREDITS')) {
      creditsAwarded = Math.round(creditsAwarded * 1.4);
    }
    setCredits(prev => prev + creditsAwarded);

    setStats(prev => ({
      ...prev,
      enemiesDefeated: prev.enemiesDefeated + 1,
      creditsEarned: prev.creditsEarned + creditsAwarded
    }));

    if (currentEnemy.id === 'SINGULARITY_CORE') {
      awardVoidShards(true);
      clearActiveRun();
      setScreen('VICTORY');
      return;
    }

    // Generate 3 cards
    const allCardKeys = Object.keys(CARD_DATABASE).filter(k => 
      CARD_DATABASE[k].type !== 'MALWARE'
    );
    const shuffledKeys = [...allCardKeys].sort(() => Math.random() - 0.5);
    const selected3 = shuffledKeys.slice(0, 3).map(k => createCardInstance(k));
    setCardRewardChoices(selected3);

    // If elite or boss, award implant
    if (currentEnemy.isElite || currentEnemy.isBoss) {
      const allImplantKeys = Object.keys(IMPLANTS_DATABASE).filter(k => 
        !implants.some(imp => imp.id === k)
      );
      if (allImplantKeys.length > 0) {
        const randomImpKey = allImplantKeys[Math.floor(Math.random() * allImplantKeys.length)];
        setImplantReward(IMPLANTS_DATABASE[randomImpKey]);
      } else {
        setImplantReward(null);
      }
    } else {
      setImplantReward(null);
    }

    setScreen('REWARD');
  };

  /** Completes current active node and returns to map for more exploration (or advances if boss / all complete) */
  const completeActiveNodeAndReturnOrAdvance = (overrides?: Partial<ActiveRunSaveData>) => {
    let updatedChoices = [...floorChoices];
    if (activeNodeId) {
      updatedChoices = updatedChoices.map(node => 
        node.id === activeNodeId ? { ...node, isCompleted: true } : node
      );
      setFloorChoices(updatedChoices);
    }

    const currentNode = floorChoices.find(n => n.id === activeNodeId);
    const isBoss = currentNode?.type === 'BOSS' || currentFloor === 6;
    const allCompleted = updatedChoices.every(n => n.isCompleted);

    if (isBoss || allCompleted) {
      advanceFloor({ floorChoices: updatedChoices, ...overrides });
    } else {
      // Return to Sector Map so the player can explore remaining nodes on this floor!
      setScreen('SECTOR_MAP');
      persistActiveRun('SECTOR_MAP', {
        floorChoices: updatedChoices,
        ...overrides
      });
    }
  };

  /** Advance to next floor upon player choice or clearing everything */
  const advanceToNextFloor = () => {
    SoundFX.click();
    advanceFloor();
  };

  const claimCardReward = (card: Card) => {
    SoundFX.click();
    const newDeck = [...deck, card];
    setDeck(newDeck);

    let newImplants = implants;
    if (implantReward) {
      newImplants = [...implants, implantReward];
      setImplants(newImplants);
      setStats(prev => ({ ...prev, implantsCollected: prev.implantsCollected + 1 }));
      setImplantReward(null);
    }

    completeActiveNodeAndReturnOrAdvance({ deck: newDeck, implants: newImplants });
  };

  const skipReward = () => {
    SoundFX.click();
    let newImplants = implants;
    if (implantReward) {
      newImplants = [...implants, implantReward];
      setImplants(newImplants);
      setStats(prev => ({ ...prev, implantsCollected: prev.implantsCollected + 1 }));
      setImplantReward(null);
    }
    completeActiveNodeAndReturnOrAdvance({ implants: newImplants });
  };

  /** Advance to next floor or next Sector and auto-save */
  const advanceFloor = (overrides?: Partial<ActiveRunSaveData>) => {
    const nextFloor = currentFloor + 1;
    if (nextFloor > 6) {
      const nextSector = currentSectorId + 1;
      if (nextSector > SECTORS.length) {
        awardVoidShards(true);
        clearActiveRun();
        setScreen('VICTORY');
      } else {
        setCurrentSectorId(nextSector);
        setCurrentFloor(1);
        const choices = generateFloorChoices(nextSector, 1);
        setFloorChoices(choices);
        setScreen('SECTOR_MAP');
        persistActiveRun('SECTOR_MAP', {
          sectorId: nextSector,
          floor: 1,
          floorChoices: choices,
          ...overrides
        });
      }
    } else {
      setCurrentFloor(nextFloor);
      const choices = generateFloorChoices(currentSectorId, nextFloor);
      setFloorChoices(choices);
      setScreen('SECTOR_MAP');
      persistActiveRun('SECTOR_MAP', {
        floor: nextFloor,
        floorChoices: choices,
        ...overrides
      });
    }
  };

  /** Story Event resolver */
  const resolveEventChoice = (option: StoryEventOption) => {
    SoundFX.click();
    const isSuccess = Math.random() <= (option.successRate ?? 1.0);
    const outcome = isSuccess ? option.successOutcome : (option.failureOutcome || option.successOutcome);

    setEventOutcome(outcome.storyText);

    let updatedCredits = credits;
    let updatedHp = playerHp;
    let updatedDeck = [...deck];
    let updatedImplants = [...implants];

    if (outcome.creditsDelta) {
      updatedCredits = Math.max(0, updatedCredits + outcome.creditsDelta);
      setCredits(updatedCredits);
    }
    if (outcome.hpDelta) {
      updatedHp = Math.min(playerMaxHp, updatedHp + outcome.hpDelta);
      setPlayerHp(updatedHp);
      if (updatedHp <= 0) {
        handleGameOver();
        return;
      }
    }
    if (outcome.gainCardId) {
      const newCard = createCardInstance(outcome.gainCardId);
      updatedDeck.push(newCard);
      setDeck(updatedDeck);
    }
    if (outcome.gainImplantId && IMPLANTS_DATABASE[outcome.gainImplantId]) {
      const newImp = IMPLANTS_DATABASE[outcome.gainImplantId];
      if (!updatedImplants.some(i => i.id === newImp.id)) {
        updatedImplants.push(newImp);
        setImplants(updatedImplants);
      }
    }
    if (outcome.removeCardPrompt) {
      // Remove malware first, or first basic strike if deck > 4
      const malwareIndex = updatedDeck.findIndex(c => c.type === 'MALWARE');
      if (malwareIndex !== -1) {
        updatedDeck = updatedDeck.filter((_, idx) => idx !== malwareIndex);
        setDeck(updatedDeck);
      } else if (updatedDeck.length > 4) {
        const strikeIndex = updatedDeck.findIndex(c => c.baseId === 'KINETIC_STRIKE');
        if (strikeIndex !== -1) {
          updatedDeck = updatedDeck.filter((_, idx) => idx !== strikeIndex);
          setDeck(updatedDeck);
        }
      }
    }

    persistActiveRun(undefined, {
      credits: updatedCredits,
      playerHp: updatedHp,
      deck: updatedDeck,
      implants: updatedImplants
    });
  };

  const closeEventModal = () => {
    setEventOutcome(null);
    completeActiveNodeAndReturnOrAdvance();
  };

  // Upgrading a card in deck
  const upgradeCardInDeck = (cardId: string, isFree: boolean = false): boolean => {
    const cardIndex = deck.findIndex(c => c.id === cardId);
    if (cardIndex === -1) return false;

    const targetCard = deck[cardIndex];
    if ((targetCard.level || 0) >= 2) {
      SoundFX.errorBuzz();
      return false; // Capped at Level 2!
    }

    let cost = isFree ? 0 : 35;
    if (!isFree && corruptionLevel >= 3) cost = Math.round(cost * 1.3);

    if (credits < cost) {
      SoundFX.errorBuzz();
      return false;
    }

    const upgraded = upgradeCard(targetCard);
    const newDeck = [...deck];
    newDeck[cardIndex] = upgraded;
    const newCredits = credits - cost;
    setCredits(newCredits);
    setDeck(newDeck);
    SoundFX.click();
    persistActiveRun(undefined, { deck: newDeck, credits: newCredits });
    return true;
  };

  // Removing a card from deck (Purge)
  const removeCardFromDeck = (cardId: string): boolean => {
    if (deck.length <= 4) {
      SoundFX.errorBuzz();
      return false;
    }

    let cost = 45;
    if (corruptionLevel >= 3) cost = Math.round(cost * 1.3);

    if (credits < cost) {
      SoundFX.errorBuzz();
      return false;
    }

    const newDeck = deck.filter(c => c.id !== cardId);
    const newCredits = credits - cost;
    setCredits(newCredits);
    setDeck(newDeck);
    SoundFX.click();
    persistActiveRun(undefined, { deck: newDeck, credits: newCredits });
    return true;
  };

  // Shop actions (handles Corruption Level 3 inflation)
  const buyCardInShop = (card: Card): boolean => {
    let cost = card.costInShop || 40;
    if (corruptionLevel >= 3) cost = Math.round(cost * 1.3);

    if (credits < cost) {
      SoundFX.errorBuzz();
      return false;
    }
    const newCredits = credits - cost;
    const newDeck = [...deck, card];
    setCredits(newCredits);
    setDeck(newDeck);
    SoundFX.click();
    persistActiveRun(undefined, { credits: newCredits, deck: newDeck });
    return true;
  };

  const buyImplantInShop = (implant: CyberwareImplant): boolean => {
    let cost = implant.costInShop || 75;
    if (corruptionLevel >= 3) cost = Math.round(cost * 1.3);

    if (credits < cost || implants.some(i => i.id === implant.id)) {
      SoundFX.errorBuzz();
      return false;
    }
    const newCredits = credits - cost;
    const newImplants = [...implants, implant];
    setCredits(newCredits);
    setImplants(newImplants);
    SoundFX.click();
    persistActiveRun(undefined, { credits: newCredits, implants: newImplants });
    return true;
  };

  const restHeal = () => {
    const healVal = Math.round(playerMaxHp * 0.25);
    setPlayerHp(prev => Math.min(playerMaxHp, prev + healVal));
    SoundFX.heal();
    completeActiveNodeAndReturnOrAdvance();
  };

  const leaveRestOrShop = () => {
    SoundFX.click();
    completeActiveNodeAndReturnOrAdvance();
  };

  const restartRun = () => {
    clearActiveRun();
    setScreen('CLASS_SELECT');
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
        currentEnemy,
        currentEvent,
        eventOutcome,
        combatEngine,
        combatState,
        floorChoices,
        cardRewardChoices,
        implantReward,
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
        hasSavedRun: !!savedRunData,
        savedRunData,
        resumeSavedRun,
        abandonSavedRun,
        startRun,
        selectNode,
        advanceToNextFloor,
        playCard,
        useWeapon,
        endTurn,
        proceedAfterCombat,
        claimCardReward,
        skipReward,
        resolveEventChoice,
        closeEventModal,
        upgradeCardInDeck,
        removeCardFromDeck,
        buyCardInShop,
        buyImplantInShop,
        restHeal,
        leaveRestOrShop,
        restartRun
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
