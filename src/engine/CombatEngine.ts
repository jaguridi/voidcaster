// ============================================================================
// VOIDCASTER v3 — CombatEngine
// ----------------------------------------------------------------------------
// One rule, one place: cards, the weapon, enemy intents, damage-over-time and
// thorns all resolve through the same damage/status pipeline. Nothing is keyed
// by `baseId` (the only exception the spec grants is the malware-in-hand
// penalty of section 1.1). Every gameplay random decision goes through `Rng`.
// See docs/SPEC-v3.md section 1.
// ============================================================================

import {
  Card,
  CharacterClass,
  ConditionType,
  CyberwareImplant,
  DeployedUnit,
  Enemy,
  EnemyIntent,
  EnergyType,
  IntentType,
  StatusEffectType,
  Talent,
  Weapon
} from '../types/game';
import { Rng, createRng } from './rng';
import { stackDecay } from './statusDecay';
import { scaleEnemy } from '../data/hostility';
import {
  ALARM_REWIND, CombatRules, DOUBLE_TAKE_ATTACK, ETERNAL_GUARD_SHIELD, FLOODED_LUNGS_PRESSURE, FORCED_IMPLOSION_PER_STACK,
  IMPLOSION_DAMAGE, MAX_ECHOES, PRESSURE_HULL, PRESSURE_LIMIT, PREVIOUS_DEATH, SYMBIOSIS_CORROSION, SYMBIOSIS_HEAL, SYMBIOSIS_PRESSURE,
  TIGHT_LINE_PRESSURE, VENT_PER_ENERGY, WINDING_ENERGY
} from './dynamics';
import { getPreferences } from './preferences';
import { ENEMY_DATABASE, createEnemyInstance } from '../data/enemies';
import { CARD_DATABASE, STATUS_LABEL, createCardInstance } from '../data/cards';
import { SoundFX } from '../audio/SoundFX';
import { cardTags, ResonanceRule, EXPOSURE_COSTS } from '../data/resonances';
import { ParticleFX, type FXAnchor } from '../fx/ParticleSystem';

// ----------------------------------------------------------------------------
// Public contract
// ----------------------------------------------------------------------------

export interface IntentPreview {
  /** Enemy this forecast belongs to (used to match `getIntentPreviews()` rows). */
  instanceId: string;
  type: IntentType;
  description: string;
  /** Per-hit damage after enemy WEAK/OVERCLOCK and player SHOCK/VULNERABLE. 0 for non-attacks. */
  perHit: number;
  hits: number;
  /** Sum of every hit before shield (equals perHit * hits unless OVERCLOCK boosts hit 1). */
  total: number;
  pierce: boolean;
  /** Extra damage per card the player has played this turn; already inside `perHit`. */
  perCard?: number;
  /** Damage the player's current shield would absorb. */
  blocked: number;
  /** Expected HP loss (cloak evades the first hit(s)). */
  hpLoss: number;
  /** The enemy is STUNned: it loses this action and deals nothing. */
  stunned: boolean;
  statusType?: StatusEffectType;
  statusValue?: number;
  summonId?: string;
  summonName?: string;
  shieldGain?: number;
  healAmount?: number;
}

/**
 * Mutable pool of player statuses threaded through a preview run: each enemy's
 * hits eat cloak stacks first, then shield, and every ATTACK action spends one
 * SHOCK stack — exactly like the real enemy phase.
 */
interface DefenceBudget {
  cloak: number;
  shield: number;
  /** SHOCK stacks left; > 0 amplifies the next attacker by 1.25 and then -1. */
  shock: number;
}

export interface ResonanceStats {
  activations: number;
  damage: number;
  shield: number;
  energy: number;
  cardsDrawn: number;
  droneTurns: number;
}

/** A card with ECHO, waiting for the next player turn to repeat itself. */
export interface QueuedEcho {
  card: Card;
  targetId: string | null;
}

export interface CombatState {
  /** Story rules of this fight; absent in saves from before the expansions. */
  rules?: CombatRules;
  echoes?: QueuedEcho[];
  /** HP of everyone when the last alarm rang (or when they joined the fight). */
  alarmMarks?: { player: number; enemies: Record<string, number> };
  /** Player HP when the last turn was handed over, and what the enemy phase took. */
  hpAtTurnEnd?: number;
  hpLostLastPhase?: number;
  /** HP the lab's last breath still holds; 0 once spent. */
  reviveHp?: number;
  revived?: boolean;
  previousDeathUsed?: boolean;
  voidExposure?: number;
  resonanceCounts?: Record<string, number>;
  /** Cumulative within this combat; serialized so reloading never resets diagnostics. */
  resonanceStats?: Record<string, ResonanceStats>;
  isPlayerTurn: boolean;
  turnNumber: number;
  playerHp: number;
  playerMaxHp: number;
  playerShield: number;
  playerStatuses: Partial<Record<StatusEffectType, number>>;
  energy: number;
  maxEnergy: number;
  primaryEnergyType: EnergyType;

  hand: Card[];
  drawPile: Card[];
  discardPile: Card[];
  exhaustPile: Card[];

  /** Living enemies only, in spawn order. */
  enemies: Enemy[];
  defeatedEnemies: Enemy[];
  selectedTargetId: string | null;

  weapon: Weapon;
  implants: CyberwareImplant[];
  talents: Talent[];
  characterClass: CharacterClass;

  /** v4: persistent units in deployment order (oldest first), capacity MAX_DEPLOYABLES. */
  deployables: DeployedUnit[];

  cardsPlayedThisTurn: number;
  attacksPlayedThisTurn: number;
  /** Newest first, capped at 60 entries. */
  combatLog: string[];
  isCombatOver: boolean;
  result: 'VICTORY' | 'DEFEAT' | null;
  creditsGained: number;
  debuffImmunity: number;
  emergencyCloakUsed: boolean;
  seed: number;
}

export interface CombatEngineOptions {
  silent?: boolean;
  snapshot?: CombatSnapshot;
  voidExposure?: number;
  characterClass: CharacterClass;
  deck: Card[];
  enemies: Enemy[];
  implants: CyberwareImplant[];
  talents: Talent[];
  currentHp: number;
  maxHp: number;
  rng: Rng;
  rules?: CombatRules;
  /** HP the player comes back with the first time they would die. */
  reviveHp?: number;
  /** Base ids to draw first, in order. Only the guided fights use it; the shuffle itself is untouched. */
  opening?: string[];
  onStateChange: (state: CombatState) => void;
}

/** Only committed action boundaries are saved; no closures or timers. */
export interface CombatSnapshot {
  version: 1;
  state: CombatState;
  rngCursor: number;
  summonCounter: number;
  deployableCounter: number;
  protocolPlayedThisTurn: boolean;
  totalDamageDealt: number;
  enemyLabelCounts: Record<string, number>;
  pendingPhase: { actorIds: string[]; index: number; stage: 'ACTORS' | 'NEXT_TURN' } | null;
}

// ----------------------------------------------------------------------------
// Constants
// ----------------------------------------------------------------------------

const MAX_HAND_SIZE = 7;
const MAX_LOG_ENTRIES = 60;
const MAX_LIVING_ENEMIES = 3;
/** v4 spec §2: deploying a third unit retires the oldest one. */
const MAX_DEPLOYABLES = 2;
const BASE_DRAW = 4;
const BASE_MAX_ENERGY = 3;
const ENEMY_ACTION_DELAY = 620;
const ENEMY_PHASE_END_DELAY = 620;
const LOW_HP_FRACTION = 0.5;
const DEFAULT_EXECUTE_THRESHOLD = 0.3;
const UPGRADED_EXECUTE_THRESHOLD = 0.5;
const BASE_SIPHON_RATE = 0.3;
const SUMMON_FALLBACK_SHIELD = 6;
const EXO_SHIELD_BREAK_BURN = 4;
const EXO_HP_DAMAGE_BURN = 2;
const VOID_STALKER_TURN_SHIELD = 3;
const EMERGENCY_CLOAK_SHIELD = 12;
const EMERGENCY_CLOAK_HP_FRACTION = 0.3;
const REACTIVE_ARMOR_DEFAULT = 5;

/**
 * FX anchor for the player rig. The engine only names the target; the particle
 * layer resolves it to canvas pixels from the live DOM at spawn time, and falls
 * back to the legacy coordinates when there is no DOM (headless scripts).
 */
const PLAYER_ANCHOR: FXAnchor = { kind: 'player' };

/** Statuses that FIREWALL charges (debuffImmunity) can block on the player. */
const NEGATIVE_PLAYER_STATUSES: StatusEffectType[] = [
  'WEAK',
  'VULNERABLE',
  'CORROSION',
  'SHOCK',
  'BURN',
  'STUN',
  'PRESSURE'
];

/** SYSTEM_PURGE removal priority. */
const PURGE_PRIORITY: StatusEffectType[] = [
  'CORROSION',
  'BURN',
  'SHOCK',
  'WEAK',
  'VULNERABLE',
  'STUN',
  'PRESSURE'
];

/** Spanish status names come from the card data so text and rules never drift. */
const STATUS_LABELS: Record<StatusEffectType, string> = STATUS_LABEL;

type DamageSource = 'CARD' | 'WEAPON' | 'DOT' | 'THORNS' | 'PASSIVE';


interface EnemyDamageOptions {
  pierce?: boolean;
  /** A "hit" can be evaded by CLOAK; damage-over-time cannot. */
  isHit?: boolean;
  source: DamageSource;
  label?: string;
}

interface PlayerDamageOptions {
  pierce?: boolean;
  isHit?: boolean;
  attacker?: Enemy | null;
  label?: string;
}

export class CombatEngine {
  private sound = SoundFX;
  private fx = ParticleFX;
  private state: CombatState;
  private onStateChange: (state: CombatState) => void;
  private rng: Rng;

  /** Guards the terminal (VICTORY/DEFEAT) emission so it happens exactly once. */
  private terminalEmitted = false;
  /** Unique instance indices for summons (encounter enemies use 0..n). */
  private summonCounter = 100;
  /** Unique instance indices for deployed units (v4). */
  private deployableCounter = 0;
  /** Set while resolving a card/weapon so BURN_TO_SHIELD triggers once per action. */
  private burnAppliedThisAction = false;
  /** Kills caused by the action currently being resolved. */
  private killsThisAction = 0;
  private protocolPlayedThisTurn = false;
  private totalDamageDealt = 0;
  private enemyLabelCounts: Record<string, number> = {};
  private pendingPhase: CombatSnapshot['pendingPhase'] = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private disposed = false;
  private resolvingAction = false;
  private hitAudit = { blocked: 0, hpLoss: 0 };

  constructor(opts: CombatEngineOptions) {
    if (opts.silent) {
      this.sound = new Proxy(SoundFX, { get: () => () => undefined });
      this.fx = new Proxy(ParticleFX, { get: () => () => undefined });
    }
    this.onStateChange = opts.onStateChange;
    this.rng = opts.rng;

    if (opts.snapshot) {
      const saved: CombatSnapshot = JSON.parse(JSON.stringify(opts.snapshot));
      this.state = saved.state;
      this.rng = createRng(saved.state.seed, saved.rngCursor);
      this.summonCounter = saved.summonCounter;
      this.deployableCounter = saved.deployableCounter;
      this.protocolPlayedThisTurn = saved.protocolPlayedThisTurn;
      this.totalDamageDealt = saved.totalDamageDealt;
      this.enemyLabelCounts = saved.enemyLabelCounts;
      this.pendingPhase = saved.pendingPhase;
      this.terminalEmitted = saved.state.isCombatOver;
      return;
    }

    const talents = [...opts.talents];
    const implants = [...opts.implants];

    const weapon: Weapon = { ...opts.characterClass.weapon, currentCooldown: 0 };
    const cooldownDown = this.sumPassive(implants, talents, 'WEAPON_COOLDOWN_DOWN');
    weapon.cooldown = Math.max(0, weapon.cooldown - cooldownDown);
    const weaponPower = this.sumPassive(implants, talents, 'WEAPON_POWER_UP');
    if (weaponPower > 0) {
      if (weapon.damage) weapon.damage += weaponPower;
      if (weapon.shield) weapon.shield += weaponPower;
    }

    const enemies = opts.enemies.map(e => this.cloneEnemy(e));

    this.state = {
      voidExposure: Math.max(0, Math.min(3, opts.voidExposure ?? 0)),
      resonanceCounts: {},
      isPlayerTurn: true,
      turnNumber: 1,
      playerHp: opts.currentHp,
      playerMaxHp: opts.maxHp,
      playerShield: opts.characterClass.startingShield,
      playerStatuses: {},
      energy: 0,
      maxEnergy: BASE_MAX_ENERGY + this.sumPassive(implants, talents, 'MAX_ENERGY_UP'),
      primaryEnergyType: opts.characterClass.primaryEnergy,

      hand: [],
      drawPile: this.stackOpening(opts.rng.shuffle(opts.deck), opts.opening),
      discardPile: [],
      exhaustPile: [],

      enemies,
      defeatedEnemies: [],
      selectedTargetId: enemies.length > 0 ? enemies[0].instanceId : null,

      weapon,
      implants,
      talents,
      characterClass: opts.characterClass,

      deployables: [],

      cardsPlayedThisTurn: 0,
      attacksPlayedThisTurn: 0,
      combatLog: [],
      isCombatOver: false,
      result: null,
      creditsGained: 0,
      debuffImmunity: 0,
      emergencyCloakUsed: false,
      seed: opts.rng.seed,
      rules: opts.rules,
      echoes: [],
      reviveHp: opts.reviveHp
    };
    if (opts.rules?.alarm) this.markForAlarm();

    for (const enemy of enemies) {
      this.enemyLabelCounts[enemy.name] = (this.enemyLabelCounts[enemy.name] || 0) + 1;
    }

    this.addLog(`=== Combate iniciado contra ${enemies.map(e => e.name).join(', ')} ===`);
    this.applyCombatStartEffects();
    if ((this.state.voidExposure ?? 0) >= 1 && enemies[0]) {
      enemies[0].statuses.CLOAK = (enemies[0].statuses.CLOAK ?? 0) + 1;
      this.addLog(`[Contacto con el Vacío]: ${EXPOSURE_COSTS[1]}`);
    }
    this.startPlayerTurn(true);
    // Guard against an empty roster (bad data): never hand the UI an unwinnable fight.
    this.checkCombatEnd();
  }

  // --------------------------------------------------------------------------
  // Passives (implants + talents)
  // --------------------------------------------------------------------------

  /** Cards are drawn from the end of the pile, so the first one wanted goes last. */
  private stackOpening(pile: Card[], opening: string[] = []): Card[] {
    const top: Card[] = [];
    for (const baseId of opening) {
      const i = pile.findIndex(c => c.baseId === baseId);
      if (i >= 0) top.push(...pile.splice(i, 1));
    }
    return [...pile, ...top.reverse()];
  }

  private sumPassive(implants: CyberwareImplant[], talents: Talent[], effectId: string): number {
    let total = 0;
    for (const imp of implants) if (imp.effectId === effectId) total += imp.value ?? 0;
    for (const t of talents) if (t.effectId === effectId) total += t.value ?? 0;
    return total;
  }

  /** True when any implant or talent provides the effect. */
  public hasPassive(effectId: string): boolean {
    return (
      this.state.implants.some(i => i.effectId === effectId) ||
      this.state.talents.some(t => t.effectId === effectId)
    );
  }

  /** Summed value of the effect across implants and talents (stacking talents add up). */
  public passiveValue(effectId: string): number {
    return this.sumPassive(this.state.implants, this.state.talents, effectId);
  }

  /**
   * Display name of the talent/implant granting an effect, for the combat log.
   * The names live in `src/data`, so spelling them out here made the log quote
   * talents the player never picked. Talents win over implants when both grant
   * the same effect id; unknown ids fall back to the id itself.
   */
  private passiveName(effectId: string): string {
    const talent = this.state.talents.find(t => t.effectId === effectId);
    if (talent?.name) return talent.name;
    const implant = this.state.implants.find(i => i.effectId === effectId);
    if (implant?.name) return implant.name;
    return effectId;
  }

  /** Whose passive is active: a subclass replaces the one of its base class. */
  private classId(): string {
    return this.state.characterClass.subclass ?? this.state.characterClass.id;
  }

  private isLowHp(): boolean {
    return this.state.playerHp < this.state.playerMaxHp * LOW_HP_FRACTION;
  }

  // --------------------------------------------------------------------------
  // Bookkeeping helpers
  // --------------------------------------------------------------------------

  private cloneEnemy(enemy: Enemy): Enemy {
    return {
      ...enemy,
      statuses: { ...enemy.statuses },
      intentSequence: enemy.intentSequence.map(i => ({ ...i })),
      currentIntent: { ...enemy.currentIntent },
      phases: enemy.phases
        ? enemy.phases.map(p => ({ ...p, intentSequence: p.intentSequence.map(i => ({ ...i })) }))
        : undefined,
      rewards: { ...enemy.rewards }
    };
  }

  /** Display name; disambiguated when several enemies share the same name. */
  private label(enemy: Enemy): string {
    if ((this.enemyLabelCounts[enemy.name] || 0) <= 1) return enemy.name;
    const suffix = enemy.instanceId.split('#')[1];
    return suffix ? `${enemy.name} #${suffix}` : enemy.name;
  }

  private addLog(msg: string) {
    this.state.combatLog.unshift(msg);
    if (this.state.combatLog.length > MAX_LOG_ENTRIES) {
      this.state.combatLog.length = MAX_LOG_ENTRIES;
    }
  }

  private notify() {
    this.onStateChange(this.state);
  }

  public getState(): CombatState {
    return this.state;
  }

  /** Total HP damage the player dealt this combat (feeds run statistics). */
  public getDamageDealt(): number {
    return this.totalDamageDealt;
  }

  private isAlive(enemy: Enemy): boolean {
    return enemy.hp > 0 && this.state.enemies.indexOf(enemy) !== -1;
  }

  /** Logical FX anchor for an enemy; the FX layer resolves it against the DOM. */
  private enemyAnchor(enemy: Enemy): FXAnchor {
    return { kind: 'enemy', instanceId: enemy.instanceId };
  }

  /**
   * Fallback screen X used only when the anchored element is not mounted
   * (headless scripts, or the enemy card is unmounted mid-animation).
   */
  private enemyScreenX(enemy: Enemy): number {
    const idx = this.state.enemies.indexOf(enemy);
    const count = Math.max(1, this.state.enemies.length);
    if (idx < 0 || count === 1) return 200;
    return 120 + idx * (160 / Math.max(1, count - 1));
  }

  /** Re-selects the first living enemy when the current target is gone. */
  private ensureTarget() {
    const current = this.state.enemies.find(e => e.instanceId === this.state.selectedTargetId);
    if (!current) {
      this.state.selectedTargetId =
        this.state.enemies.length > 0 ? this.state.enemies[0].instanceId : null;
    }
  }

  public selectTarget(instanceId: string) {
    const target = this.state.enemies.find(e => e.instanceId === instanceId);
    if (!target) return;
    this.state.selectedTargetId = instanceId;
    this.sound.click();
    this.notify();
  }

  private resolveTarget(targetId?: string): Enemy | null {
    if (targetId) {
      const explicit = this.state.enemies.find(e => e.instanceId === targetId);
      if (explicit) return explicit;
    }
    const selected = this.state.enemies.find(e => e.instanceId === this.state.selectedTargetId);
    if (selected) return selected;
    return this.state.enemies[0] ?? null;
  }

  // --------------------------------------------------------------------------
  // Combat start & turn structure (spec 1.1)
  // --------------------------------------------------------------------------

  private applyCombatStartEffects() {
    // Class passive
    if (this.classId() === 'CYBER_OPERATIVE') {
      this.state.playerStatuses.CLOAK = (this.state.playerStatuses.CLOAK || 0) + 1;
      this.addLog('Pasiva [Camuflaje Cuántico]: +1 Camuflaje.');
    }

    // START_SHIELD (implant and/or talent share the effect id)
    const startShield = this.passiveValue('START_SHIELD');
    if (startShield > 0) {
      this.state.playerShield += startShield;
      this.addLog(`Sistemas defensivos: +${startShield} de Escudo inicial.`);
    }

    // REGEN_START talent (Nano-Mancer)
    const regen = this.passiveValue('REGEN_START');
    if (regen > 0) {
      this.state.playerStatuses.REGENERATION =
        (this.state.playerStatuses.REGENERATION || 0) + regen;
      this.addLog(`Talento [${this.passiveName('REGEN_START')}]: comienzas con ${regen} de Regeneración.`);
    }

    const startPressure = this.passiveValue('START_PRESSURE');
    if (startPressure > 0) {
      this.addLog(`Implante [${this.passiveName('START_PRESSURE')}]: el agua entra con ellos.`);
      for (const enemy of [...this.state.enemies]) this.applyStatusToEnemy(enemy, 'PRESSURE', startPressure, 'PASSIVE');
    }

    // ECHO_HOST implant (v4 spec §3): the hosted routine weakens the whole room.
    if (this.hasPassive('ECHO_HOST') && this.state.enemies.length > 0) {
      this.addLog('Echo-4 alojada: sabotea los sistemas de puntería enemigos.');
      for (const enemy of this.state.enemies) {
        this.applyStatusToEnemy(enemy, 'WEAK', 1, 'PASSIVE');
      }
    }
  }

  /** Begins a player turn. `isFirstTurn` skips the shield reset (spec 1.1). */
  private startPlayerTurn(isFirstTurn: boolean) {
    if (this.state.isCombatOver) return;

    this.state.isPlayerTurn = true;
    this.state.cardsPlayedThisTurn = 0;
    this.state.attacksPlayedThisTurn = 0;
    this.protocolPlayedThisTurn = false;
    this.state.resonanceCounts = {};

    if (!isFirstTurn) {
      // 1. shield decay / retention
      const retention = this.passiveValue('SHIELD_RETENTION');
      let kept = Math.floor((this.state.playerShield * retention) / 100);
      let keptBy = kept > 0 ? `Talento [${this.passiveName('SHIELD_RETENTION')}]` : '';
      const guarded = this.classId() === 'SHIFT_WARDEN' ? Math.min(ETERNAL_GUARD_SHIELD, this.state.playerShield) : 0;
      if (guarded > kept) { kept = guarded; keptBy = 'Pasiva [Guardia Eterna]'; }
      if (kept > 0) this.addLog(`${keptBy}: conservas ${kept} de Escudo.`);
      this.state.playerShield = kept;

      // 2. player debuff decay
      this.decayStatus(this.state.playerStatuses, 'WEAK');
      this.decayStatus(this.state.playerStatuses, 'VULNERABLE');
    }

    // 3. energy
    const focus = this.state.playerStatuses.FOCUS || 0;
    this.state.energy = this.state.maxEnergy + focus;
    if (focus > 0) {
      this.state.playerStatuses.FOCUS = 0;
      this.addLog(`[Enfoque]: +${focus} de Energía este turno.`);
    }
    if (isFirstTurn && this.hasPassive('STARTING_ENERGY')) {
      const amount = Math.max(1, this.passiveValue('STARTING_ENERGY'));
      this.state.energy += amount;
      this.addLog(`Implante [${this.passiveName('STARTING_ENERGY')}]: +${amount} de Energía en el turno 1.`);
    }
    if (this.state.turnNumber % 3 === 0 && this.hasPassive('THIRD_TURN_ENERGY')) {
      const amount = Math.max(1, this.passiveValue('THIRD_TURN_ENERGY'));
      this.state.energy += amount;
      this.addLog(`Implante [${this.passiveName('THIRD_TURN_ENERGY')}]: +${amount} de Energía.`);
    }
    if (this.hasPassive('LOW_HP_ENERGY') && this.isLowHp()) {
      const bonus = Math.max(1, this.passiveValue('LOW_HP_ENERGY'));
      this.state.energy += bonus;
      this.addLog(`Talento [${this.passiveName('LOW_HP_ENERGY')}]: +${bonus} de Energía por salud crítica.`);
    }

    // 4. weapon cooldown
    if (this.state.weapon.currentCooldown > 0) {
      this.state.weapon.currentCooldown--;
    }

    // 5. regeneration
    const regenStacks = this.state.playerStatuses.REGENERATION || 0;
    if (regenStacks > 0) {
      const healed = this.healPlayer(regenStacks);
      const left = regenStacks - stackDecay(regenStacks);
      this.state.playerStatuses.REGENERATION = left;
      this.addLog(`[Regeneración]: recuperas ${healed} HP (quedan ${left}).`);
    }

    // 6. burn on the player (bypasses shield, no cloak consumption)
    const burnStacks = this.state.playerStatuses.BURN || 0;
    if (burnStacks > 0) {
      this.addLog(`[Quemadura]: sufres ${burnStacks} de daño directo (quedan ${burnStacks - stackDecay(burnStacks)}).`);
      this.loseHpDirect(burnStacks, 'BURN');
      this.state.playerStatuses.BURN = burnStacks - stackDecay(burnStacks);
      if (this.state.isCombatOver) return;
    }

    // 7. corrosion on the player (normal damage, shield first)
    const corrStacks = this.state.playerStatuses.CORROSION || 0;
    if (corrStacks > 0) {
      this.addLog(`[Corrosión]: los nanitos te causan ${corrStacks} de daño (quedan ${corrStacks - stackDecay(corrStacks)}).`);
      this.applyDamageToPlayer(corrStacks, { isHit: false, label: 'Corrosión' });
      this.state.playerStatuses.CORROSION = corrStacks - stackDecay(corrStacks);
      if (this.state.isCombatOver) return;
    }

    // 7b. depth: the trench squeezes the hull a little more every turn
    const depth = this.state.rules?.depth ?? 0;
    if (!isFirstTurn && depth > 0) {
      this.addLog(`[Profundidad]: +${depth} de Presión.`);
      this.addPlayerPressure(depth);
      if (this.state.isCombatOver) return;
    }
    if (!isFirstTurn) {
      this.state.hpLostLastPhase = Math.max(0, (this.state.hpAtTurnEnd ?? this.state.playerHp) - this.state.playerHp);
    }

    // 8. draw
    let cardsToDraw = BASE_DRAW + this.passiveValue('DRAW_UP');
    if (isFirstTurn && this.classId() === 'CYBER_OPERATIVE') cardsToDraw += 1;
    this.drawCards(cardsToDraw);
    if ((this.state.voidExposure ?? 0) >= 2 && this.state.turnNumber % 3 === 0) {
      this.state.discardPile.push(createCardInstance('MALWARE_OVERHEAT'));
      this.addLog('[Eco invasor]: el Vacío introduce una Alerta de Sobrecalentamiento en el descarte.');
    }

    // 8b. deployed units act (v4 spec §2), in deployment order
    this.resolveDeployables();
    if (this.state.isCombatOver) return;

    // 8c. cards with ECHO repeat themselves
    this.resolveEchoes();
    if (this.state.isCombatOver) return;

    // 9. Void Stalker passive
    if (this.classId() === 'VOID_STALKER' && this.isLowHp()) {
      this.state.playerShield += VOID_STALKER_TURN_SHIELD;
      this.addLog(
        `Pasiva [Firma de Singularidad]: +${VOID_STALKER_TURN_SHIELD} de Escudo por salud crítica.`
      );
    }

    this.addLog(`--- Turno ${this.state.turnNumber}: tu movimiento ---`);
    this.notify();
  }

  private decayStatus(bag: Partial<Record<StatusEffectType, number>>, type: StatusEffectType) {
    const current = bag[type] || 0;
    if (current > 0) bag[type] = current - 1;
  }

  public drawCards(count: number) {
    let drawn = 0;
    for (let i = 0; i < count; i++) {
      if (this.state.hand.length >= MAX_HAND_SIZE) {
        this.addLog('Mano llena: no puedes robar más cartas.');
        break;
      }
      if (this.state.drawPile.length === 0) {
        if (this.state.discardPile.length === 0) break;
        this.state.drawPile = this.rng.shuffle(this.state.discardPile);
        this.state.discardPile = [];
        this.addLog('Mazo de robo reciclado y barajado.');
      }
      const card = this.state.drawPile.pop();
      if (card) {
        this.state.hand.push(card);
        drawn++;
      }
    }
    if (drawn > 0) this.sound.cardWhoosh();
  }

  // --------------------------------------------------------------------------
  // Card play (spec 1.3, 1.8, 1.9)
  // --------------------------------------------------------------------------

  public getCardEffectiveCost(card: Card): number {
    let cost = card.energyCost;
    if (card.type === 'ATTACK' && this.state.attacksPlayedThisTurn === 0 &&
        this.hasPassive('FIRST_ATTACK_DISCOUNT')) {
      cost -= 1;
    }
    if (this.state.cardsPlayedThisTurn === 0 && this.hasPassive('FIRST_CARD_DISCOUNT')) {
      cost -= 1;
    }
    if ((card.heal ?? 0) < 0 && this.hasPassive('SACRIFICE_DISCOUNT')) {
      cost -= Math.max(1, this.passiveValue('SACRIFICE_DISCOUNT'));
    }
    return Math.max(0, cost);
  }

  public canPlayCard(card: Card): boolean {
    if (this.disposed || !this.state.isPlayerTurn || this.state.isCombatOver) return false;
    // Malware is dead weight unless the card can purge itself (data-driven).
    if (card.type === 'MALWARE' && !card.keywords?.includes('PURGE')) return false;
    return this.state.energy >= this.getCardEffectiveCost(card);
  }

  public playCard(cardId: string, targetId?: string) {
    const cardIndex = this.state.hand.findIndex(c => c.id === cardId);
    if (cardIndex === -1) return;
    const card = this.state.hand[cardIndex];
    if (!this.canPlayCard(card)) {
      this.sound.errorBuzz();
      return;
    }

    if (targetId && this.state.enemies.some(e => e.instanceId === targetId)) {
      this.state.selectedTargetId = targetId;
    }

    const comboActive =
      (card.keywords?.includes('COMBO') ?? false) && this.state.cardsPlayedThisTurn > 0;

    this.state.energy -= this.getCardEffectiveCost(card);
    this.state.cardsPlayedThisTurn++;
    if (card.type === 'ATTACK') this.state.attacksPlayedThisTurn++;
    this.state.hand.splice(cardIndex, 1);

    this.playCardSound(card);

    // MALWARE data fields describe the penalty for HOLDING the card, not a play
    // effect: playing one (only possible when it carries PURGE) just removes it.
    if (card.type === 'MALWARE') {
      this.addLog(`Purgas [${card.name}] de tu mano.`);
      if (card.keywords?.includes('PURGE')) this.state.exhaustPile.push(card);
      else this.state.discardPile.push(card);
      this.notify();
      return;
    }

    this.addLog(`Juegas [${card.name}]${comboActive ? ' (COMBO activo)' : ''}.`);
    this.resolvingAction = true;
    const primary = this.resolveTarget(targetId);
    this.resolveCardEffects(card, primary, comboActive);

    // Class passives, talents and resonances answer to cards played, never to echoes.
    this.resolvePlayRiders(card, primary);

    if (this.echoes(card)) this.queueEcho(card, primary);
    if (card.keywords?.includes('PURGE')) {
      this.state.exhaustPile.push(card);
      this.addLog(`[${card.name}] se purga del combate.`);
    } else {
      this.state.discardPile.push(card);
    }

    this.ensureTarget();
    this.resolvingAction = false;
    this.checkCombatEnd();
    this.notify();
  }

  /** Everything the card says it does, in the order it says it. Shared by plays and echoes. */
  private resolveCardEffects(card: Card, primary: Enemy | null, comboActive: boolean) {
    this.burnAppliedThisAction = false;
    this.killsThisAction = 0;
    const affected: Enemy[] =
      card.target === 'ALL_ENEMIES' ? [...this.state.enemies] : primary ? [primary] : [];

    this.fx.cue({
      kind: 'card',
      energy: card.energyType,
      target: card.target,
      targetIds: affected.map(e => e.instanceId),
      damaging: (card.damage ?? 0) > 0,
      hits: Math.max(1, card.hits ?? 1)
    });

    // Snapshot for GLITCH_CASCADE: the values *before* this card's hits.
    const preHit = primary
      ? { corrosion: primary.statuses.CORROSION || 0, shock: primary.statuses.SHOCK || 0 }
      : { corrosion: 0, shock: 0 };

    // 1. damage
    let totalHpDamage = 0;
    if ((card.damage ?? 0) > 0 && affected.length > 0) {
      totalHpDamage = this.resolveCardDamage(card, affected, comboActive);
    }

    // 2. lifesteal (SIPHON keyword, implant, Void Stalker passive)
    this.resolveLifesteal(card.keywords?.includes('SIPHON') ?? false, totalHpDamage);

    // 3. heal on kill
    if (card.healOnKill && this.killsThisAction > 0) {
      const healed = this.healPlayer(card.healOnKill * this.killsThisAction);
      if (healed > 0) this.addLog(`[Cosecha]: +${healed} HP por eliminacion.`);
    }

    // 3b. let the water out before anything else can push it over the limit
    if (card.vent) this.ventPressure(card.vent, `[${card.name}]`);

    // 4. shield
    let shieldGain = card.shield ?? 0;
    if (comboActive && card.comboBonus?.shield) shieldGain += card.comboBonus.shield;
    if (shieldGain > 0) {
      const bonus = this.passiveValue('SHIELD_CARD_BONUS');
      shieldGain += bonus;
      this.gainShield(shieldGain, `[${card.name}]`);
    }

    // 5. heal / HP sacrifice
    if (card.heal) {
      if (card.heal > 0) {
        if (!card.healOnlyWhenLowHp || this.isLowHp()) {
          const healed = this.healPlayer(card.heal);
          if (healed > 0) this.addLog(`[Reparación]: +${healed} HP.`);
        } else {
          this.addLog('[Reparación]: sin efecto, tu salud no es crítica.');
        }
      } else {
        const cost = Math.abs(card.heal);
        this.addLog(`[Sacrificio]: pagas ${cost} HP.`);
        const overclock = this.passiveValue('SACRIFICE_OVERCLOCK');
        if (overclock > 0) {
          this.state.playerStatuses.OVERCLOCK =
            (this.state.playerStatuses.OVERCLOCK || 0) + overclock;
          this.addLog(`Talento [${this.passiveName('SACRIFICE_OVERCLOCK')}]: +${overclock} de Sobrecarga.`);
        }
        this.loseHpDirect(cost, 'SACRIFICE');
        if (this.classId() === 'DROWNED') {
          this.addLog('Pasiva [Agua en los Pulmones]: lo que pierdes lo respiran ellos.');
          for (const enemy of [...this.state.enemies]) this.applyStatusToEnemy(enemy, 'PRESSURE', FLOODED_LUNGS_PRESSURE, 'PASSIVE');
        }
      }
    }

    // 6. energy
    if (card.energyGain) {
      this.state.energy += card.energyGain;
      this.addLog(`[Energía]: +${card.energyGain}.`);
    }

    // 7. draw
    let draw = card.drawCards ?? 0;
    if (draw > 0 && card.customEffectId === 'FIREWALL_BURST' && this.state.implants.length === 0) {
      draw = 0;
      this.addLog('[Estallido de Cortafuegos]: sin implantes activos, no robas cartas.');
    }
    if (comboActive && card.comboBonus?.draw) draw += card.comboBonus.draw;
    if (draw > 0) this.drawCards(draw);

    // 8. statuses on the affected enemies
    if (card.statusesApplied && card.statusesApplied.length > 0) {
      for (const target of affected) {
        if (!this.isAlive(target)) continue;
        for (const st of card.statusesApplied) {
          this.applyStatusToEnemy(target, st.type, st.value, 'CARD');
        }
      }
    }

    // 9. self statuses
    if (card.selfStatusesApplied) {
      for (const st of card.selfStatusesApplied) {
        this.applyStatusToPlayer(st.type, st.value);
      }
    }

    // 10. custom effects
    if (card.customEffectId) {
      this.resolveCustomEffect(card, primary, preHit);
    }

    // 10b. deployable: the persistent unit is created after every instant effect
    // (v4 spec §2). It never acts on the turn it is played.
    if (card.deployable && !this.state.isCombatOver) {
      this.deployUnit(card);
    }

    // 12. BURN_TO_SHIELD implant fires once per action
    if (this.burnAppliedThisAction && this.hasPassive('BURN_TO_SHIELD')) {
      const value = Math.max(1, this.passiveValue('BURN_TO_SHIELD'));
      this.gainShield(value, `Implante [${this.passiveName('BURN_TO_SHIELD')}]`);
    }
  }

  /** What reacts to a card being played: class passive, talents, then resonances. */
  private resolvePlayRiders(card: Card, primary: Enemy | null) {
    if (this.classId() === 'HARPOONER' && card.type === 'ATTACK' && this.state.attacksPlayedThisTurn === 1 && primary && this.isAlive(primary)) {
      this.addLog('Pasiva [Línea Tensa]: el cable tira hacia abajo.');
      this.applyStatusToEnemy(primary, 'PRESSURE', TIGHT_LINE_PRESSURE, 'PASSIVE');
    }

    // 11. class passive + talent riders
    if (card.type === 'PROTOCOL' || card.type === 'DEPLOYABLE') {
      if (this.classId() === 'NANO_MANCER' && primary && this.isAlive(primary)) {
        this.applyStatusToEnemy(primary, 'CORROSION', 1, 'PASSIVE');
        this.addLog('Pasiva [Enjambre Replicante]: 1 de Corrosión adicional.');
      }
      if (!this.protocolPlayedThisTurn && this.hasPassive('PROTOCOL_DRAW')) {
        this.protocolPlayedThisTurn = true;
        const amount = Math.max(1, this.passiveValue('PROTOCOL_DRAW'));
        this.addLog(`Talento [${this.passiveName('PROTOCOL_DRAW')}]: robas ${amount}.`);
        this.drawCards(amount);
      } else {
        this.protocolPlayedThisTurn = true;
      }
    }

    this.triggerResonances('CARD_PLAY', card, primary);
  }

  // --------------------------------------------------------------------------
  // ECHO (Turno de guardia)
  // --------------------------------------------------------------------------

  /** Does this play leave an echo? Asked after the play counters have moved. */
  private echoes(card: Card): boolean {
    if (card.keywords?.includes('ECHO')) return true;
    if (this.state.turnNumber === 1 && this.state.cardsPlayedThisTurn === 1 && this.hasPassive('FIRST_CARD_ECHO')) {
      this.addLog(`Implante [${this.passiveName('FIRST_CARD_ECHO')}]: la primera carta se repetirá.`);
      return true;
    }
    if (this.classId() === 'CHRONOSHOOTER' && card.type === 'ATTACK' && this.state.attacksPlayedThisTurn === DOUBLE_TAKE_ATTACK) {
      this.addLog('Pasiva [Doble Toma]: ese disparo volverá a ocurrir.');
      return true;
    }
    return false;
  }

  private queueEcho(card: Card, primary: Enemy | null) {
    const echoes = this.state.echoes ?? (this.state.echoes = []);
    if (echoes.length >= MAX_ECHOES) {
      const lost = echoes.shift();
      if (lost) this.addLog(`El eco de [${lost.card.name}] se pierde.`);
    }
    // A deployable leaves its unit once; its echo only repeats the instant part.
    echoes.push({ card: { ...card, deployable: undefined }, targetId: primary?.instanceId ?? null });
  }

  /** Every queued card repeats once, for free. An echo never queues another. */
  private resolveEchoes() {
    const queue = this.state.echoes ?? [];
    if (queue.length === 0) return;
    this.state.echoes = [];
    const power = this.passiveValue('ECHO_POWER');
    const shield = this.passiveValue('ECHO_SHIELD');
    queue.forEach((echo, i) => {
      if (this.state.isCombatOver) return;
      const card: Card = { ...echo.card };
      if ((card.heal ?? 0) < 0) card.heal = undefined;
      if (power > 0 && card.damage) card.damage += power;
      if (power > 0 && card.shield) card.shield += power;
      this.addLog(`[Eco]: se repite [${card.name}].`);
      this.resolvingAction = true;
      this.resolveCardEffects(card, this.resolveTarget(echo.targetId ?? undefined), false);
      if (shield > 0) this.gainShield(shield, `Implante [${this.passiveName('ECHO_SHIELD')}]`);
      if (i === 0 && this.hasPassive('ECHO_DRAW')) {
        this.addLog(`Talento [${this.passiveName('ECHO_DRAW')}]: robas ${Math.max(1, this.passiveValue('ECHO_DRAW'))}.`);
        this.drawCards(Math.max(1, this.passiveValue('ECHO_DRAW')));
      }
      this.ensureTarget();
      this.resolvingAction = false;
      this.checkCombatEnd();
    });
  }

  // --------------------------------------------------------------------------
  // PRESSURE (La Fosa)
  // --------------------------------------------------------------------------

  /** One implosion per full limit reached. Each spends the limit, so the loop always ends. */
  private checkImplosion(enemy: Enemy) {
    while (this.isAlive(enemy) && !this.state.isCombatOver && (enemy.statuses.PRESSURE || 0) >= PRESSURE_LIMIT) {
      enemy.statuses.PRESSURE = (enemy.statuses.PRESSURE || 0) - PRESSURE_LIMIT;
      this.implodeEnemy(enemy, IMPLOSION_DAMAGE);
    }
  }

  private implodeEnemy(enemy: Enemy, damage: number) {
    const total = damage + this.passiveValue('IMPLOSION_DAMAGE');
    this.addLog(`[Implosión]: ${this.label(enemy)} cede bajo su propia presión.`);
    this.fx.spawnShieldRipple(this.enemyScreenX(enemy), 160, '#7fe9dc', this.enemyAnchor(enemy));
    this.applyDamageToEnemy(enemy, total, { pierce: true, isHit: false, source: 'PASSIVE', label: 'Implosión' });
    const shield = this.passiveValue('IMPLOSION_SHIELD');
    if (shield > 0) this.gainShield(shield, `Implante [${this.passiveName('IMPLOSION_SHIELD')}]`);
    const wave = this.passiveValue('IMPLOSION_AREA');
    if (wave > 0) {
      for (const other of [...this.state.enemies]) {
        if (other === enemy) continue;
        this.applyDamageToEnemy(other, wave, { pierce: false, isHit: false, source: 'PASSIVE', label: this.passiveName('IMPLOSION_AREA') });
      }
    }
  }

  private addPlayerPressure(value: number) {
    const bag = this.state.playerStatuses;
    bag.PRESSURE = (bag.PRESSURE || 0) + value;
    while ((bag.PRESSURE || 0) >= PRESSURE_LIMIT && !this.state.isCombatOver && this.state.playerHp > 0) {
      bag.PRESSURE = (bag.PRESSURE || 0) - PRESSURE_LIMIT;
      this.addLog(`[Implosión]: tu casco cede y pierdes ${IMPLOSION_DAMAGE} HP.`);
      this.fx.spawnShieldRipple(200, 480, '#7fe9dc', PLAYER_ANCHOR);
      this.loseHpDirect(IMPLOSION_DAMAGE, 'PRESSURE');
    }
  }

  private ventPressure(amount: number, reason: string) {
    const held = this.state.playerStatuses.PRESSURE || 0;
    const out = Math.min(held, amount);
    if (out <= 0) return;
    this.state.playerStatuses.PRESSURE = held - out;
    this.addLog(`${reason}: liberas ${out} de Presión (te quedan ${held - out}).`);
  }

  // --------------------------------------------------------------------------
  // The alarm (Turno de guardia)
  // --------------------------------------------------------------------------

  private markForAlarm() {
    this.state.alarmMarks = {
      player: this.state.playerHp,
      enemies: Object.fromEntries(this.state.enemies.map(e => [e.instanceId, e.hp]))
    };
  }

  /** Turns left until the night starts again, counting the current one. */
  public turnsToAlarm(): number | null {
    const every = this.state.rules?.alarm;
    return every ? every - ((this.state.turnNumber - 1) % every) : null;
  }

  private ringAlarm() {
    const marks = this.state.alarmMarks;
    this.addLog('### Suena la alarma: la noche vuelve a empezar ###');
    if (marks) {
      const back = Math.floor(Math.max(0, marks.player - this.state.playerHp) * ALARM_REWIND);
      if (back > 0) {
        this.healPlayer(back);
        this.addLog(`[Alarma]: recuperas ${back} HP.`);
      }
      for (const enemy of this.state.enemies) {
        const rewound = Math.floor(Math.max(0, (marks.enemies[enemy.instanceId] ?? enemy.hp) - enemy.hp) * ALARM_REWIND);
        if (rewound <= 0) continue;
        enemy.hp = Math.min(enemy.maxHp, enemy.hp + rewound);
        this.fx.addDamageText(this.enemyScreenX(enemy), 150, rewound, 'HEAL', this.enemyAnchor(enemy));
        this.addLog(`[Alarma]: ${this.label(enemy)} recupera ${rewound} HP (${enemy.hp}/${enemy.maxHp}).`);
      }
    }
    this.markForAlarm();
    this.sound.statusApplied();
  }

  private playCardSound(card: Card) {
    if (card.type === 'ATTACK') {
      if (card.energyType === 'PLASMA') this.sound.plasmaBlast();
      else if (card.energyType === 'CYBER') this.sound.shock();
      else this.sound.laser();
    } else if (card.shield) {
      this.sound.shield();
    } else {
      this.sound.click();
    }
  }

  /** Full player damage pipeline for a card. Returns the HP damage dealt overall. */
  private resolveCardDamage(card: Card, targets: Enemy[], comboActive: boolean): number {
    const hits = Math.max(1, card.hits ?? 1);
    const pierce = card.keywords?.includes('PIERCE') ?? false;
    const hasExecute = card.keywords?.includes('EXECUTE') ?? false;
    const executeThreshold = this.hasPassive('EXECUTE_THRESHOLD_UP')
      ? Math.max(card.executeThreshold ?? DEFAULT_EXECUTE_THRESHOLD, UPGRADED_EXECUTE_THRESHOLD)
      : card.executeThreshold ?? DEFAULT_EXECUTE_THRESHOLD;
    const vulnerableTalent = this.passiveValue('VULNERABLE_BONUS_DAMAGE');
    const comboDamage = comboActive ? card.comboBonus?.damage ?? 0 : 0;

    let overclock = this.state.playerStatuses.OVERCLOCK || 0;
    let overclockSpent = false;
    let totalHpDamage = 0;

    for (const target of targets) {
      // SHOCK is read once per card and target: it boosts every hit of this card
      // and exactly one stack is spent per card, not per hit (spec 1.3 / 1.7).
      // The stack is consumed after the hits so TARGET_SHOCKED conditions still
      // see the pre-card state on every hit.
      const shockActive = (target.statuses.SHOCK || 0) > 0;
      for (let h = 0; h < hits; h++) {
        if (!this.isAlive(target) || this.state.isCombatOver) break;

        let dmg = card.damage ?? 0;

        // conditional bonus
        if (card.conditionalBonus && this.checkCondition(card.conditionalBonus.condition, target,
            card.conditionalBonus.threshold)) {
          if (card.conditionalBonus.bonusDamage) dmg += card.conditionalBonus.bonusDamage;
          if (card.conditionalBonus.multiplier) dmg *= card.conditionalBonus.multiplier;
        }

        // overclock: first hit of the card only
        if (!overclockSpent && overclock > 0) {
          dmg += overclock;
          overclockSpent = true;
          this.addLog(`[Sobrecarga]: +${overclock} de daño en el primer impacto.`);
        }

        // talent + combo flat bonuses
        if (vulnerableTalent > 0 && (target.statuses.VULNERABLE || 0) > 0) {
          dmg += vulnerableTalent;
        }
        if (comboDamage > 0) dmg += comboDamage;

        // multipliers
        if ((target.statuses.VULNERABLE || 0) > 0) dmg *= 1.25;
        if (shockActive) {
          dmg *= this.hasPassive('BOOST_EMP') ? 1.75 : 1.5;
        }
        if ((this.state.playerStatuses.WEAK || 0) > 0) dmg *= 0.75;
        if (hasExecute && target.hp < target.maxHp * executeThreshold) {
          dmg *= 2;
          this.addLog(`[EJECUTAR]: daño duplicado contra ${this.label(target)}.`);
        }

        const final = Math.max(0, Math.round(dmg));
        totalHpDamage += this.applyDamageToEnemy(target, final, {
          pierce,
          isHit: true,
          source: 'CARD',
          label: card.name
        });
      }
      if (shockActive) {
        target.statuses.SHOCK = Math.max(0, (target.statuses.SHOCK || 1) - 1);
      }
    }

    if (overclockSpent) this.state.playerStatuses.OVERCLOCK = 0;
    return totalHpDamage;
  }

  private checkCondition(condition: ConditionType, target: Enemy, threshold?: number): boolean {
    switch (condition) {
      case 'TARGET_SHIELDED':
        return target.shield > 0;
      case 'TARGET_BURNING':
        return (target.statuses.BURN || 0) > 0;
      case 'TARGET_CORRODED':
        return (target.statuses.CORROSION || 0) > 0;
      case 'TARGET_SHOCKED':
        return (target.statuses.SHOCK || 0) > 0;
      case 'TARGET_LOW_HP':
        return target.hp < target.maxHp * (threshold ?? LOW_HP_FRACTION);
      case 'SELF_LOW_HP':
        return this.state.playerHp < this.state.playerMaxHp * (threshold ?? LOW_HP_FRACTION);
      case 'TARGET_PRESSURED':
        return (target.statuses.PRESSURE || 0) > 0;
      case 'FIRST_CARD':
        return this.state.cardsPlayedThisTurn === 1;
      default:
        return false;
    }
  }

  /** SIPHON keyword + VOID_CORE_SIPHON implant + Void Stalker low-HP passive. */
  private resolveLifesteal(hasSiphonKeyword: boolean, totalHpDamage: number) {
    if (totalHpDamage <= 0) return;
    let heal = 0;
    if (hasSiphonKeyword) {
      const rate = BASE_SIPHON_RATE + this.passiveValue('SIPHON_AMPLIFY');
      heal += Math.max(1, Math.round(totalHpDamage * rate));
    }
    if (this.hasPassive('SIPHON_BONUS')) {
      heal += Math.max(1, this.passiveValue('SIPHON_BONUS'));
    }
    if (this.classId() === 'VOID_STALKER' && this.isLowHp()) {
      heal += 1;
    }
    if (heal > 0) {
      const healed = this.healPlayer(heal);
      if (healed > 0) this.addLog(`[Sifón]: drenas ${healed} HP.`);
    }
  }

  private resolveCustomEffect(
    card: Card,
    primary: Enemy | null,
    preHit: { corrosion: number; shock: number }
  ) {
    switch (card.customEffectId) {
      case 'GLITCH_CASCADE': {
        if (!primary) return;
        if (preHit.corrosion > 0) {
          primary.statuses.CORROSION = preHit.corrosion * 2;
          this.addLog(
            `[Cascada de Glitch]: Corrosión de ${this.label(primary)} duplicada a ${preHit.corrosion * 2}.`
          );
        }
        if (preHit.shock > 0) {
          primary.statuses.SHOCK = preHit.shock * 2;
          this.addLog(
            `[Cascada de Glitch]: Descarga EMP de ${this.label(primary)} duplicada a ${preHit.shock * 2}.`
          );
        }
        break;
      }
      case 'SYSTEM_PURGE': {
        for (const status of PURGE_PRIORITY) {
          if ((this.state.playerStatuses[status] || 0) > 0) {
            delete this.state.playerStatuses[status];
            this.addLog(`[Purga de Sistema]: eliminas ${STATUS_LABELS[status]}.`);
            return;
          }
        }
        this.addLog('[Purga de Sistema]: no tenias estados negativos.');
        break;
      }
      case 'FIREWALL': {
        this.state.debuffImmunity += 1;
        this.addLog(`[Cortafuegos]: +1 carga de inmunidad (total ${this.state.debuffImmunity}).`);
        break;
      }
      case 'SCRAP_MAGNET': {
        this.state.creditsGained += 12;
        this.addLog('[Electroimán de Chatarra]: +12 créditos al botin.');
        break;
      }
      case 'FIREWALL_BURST':
        // Handled in the draw step (draw only with at least one implant).
        break;
      case 'IMPLODE': {
        const stacks = primary && this.isAlive(primary) ? primary.statuses.PRESSURE || 0 : 0;
        if (!primary || stacks <= 0) return;
        primary.statuses.PRESSURE = 0;
        this.implodeEnemy(primary, stacks * FORCED_IMPLOSION_PER_STACK);
        break;
      }
      case 'TRANSFER_PRESSURE': {
        const own = this.state.playerStatuses.PRESSURE || 0;
        if (own <= 0 || !primary || !this.isAlive(primary)) return;
        this.state.playerStatuses.PRESSURE = 0;
        this.addLog(`[${card.name}]: toda tu Presión pasa a ${this.label(primary)}.`);
        this.applyStatusToEnemy(primary, 'PRESSURE', own, 'CARD');
        break;
      }
      case 'REWIND': {
        const healed = this.healPlayer(Math.ceil((this.state.hpLostLastPhase ?? 0) / 2));
        this.state.hpLostLastPhase = 0;
        if (healed > 0) this.addLog(`[${card.name}]: recuperas ${healed} HP perdidos en el turno anterior.`);
        break;
      }
      case 'RECALL': {
        if (this.state.hand.length >= MAX_HAND_SIZE) return;
        const pile = this.state.discardPile;
        for (let i = pile.length - 1; i >= 0; i--) {
          // Two of these returning each other would never end.
          if (pile[i].type === 'MALWARE' || pile[i].customEffectId === 'RECALL') continue;
          const [back] = pile.splice(i, 1);
          this.state.hand.push(back);
          this.addLog(`[${card.name}]: [${back.name}] vuelve a tu mano.`);
          return;
        }
        break;
      }
      default:
        break;
    }
  }

  // --------------------------------------------------------------------------
  // Deployables (v4 spec §2)
  // --------------------------------------------------------------------------

  /**
   * Creates the persistent unit of a DEPLOYABLE card. Capacity is
   * `MAX_DEPLOYABLES`: a third deployment retires the oldest unit.
   */
  private deployUnit(card: Card) {
    const spec = card.deployable;
    if (!spec) return;

    while (this.state.deployables.length >= MAX_DEPLOYABLES) {
      const retired = this.state.deployables.shift();
      if (!retired) break;
      this.addLog(`[${retired.spec.name}] se retira para dejar espacio a [${spec.name}].`);
    }

    const unit: DeployedUnit = {
      instanceId: `${card.baseId}#D${++this.deployableCounter}`,
      cardBaseId: card.baseId,
      // Copied so an upgrade or enchantment of the source card cannot mutate a
      // unit that is already on the field.
      spec: { ...spec },
      turnsLeft: spec.turns
    };
    this.state.deployables.push(unit);
    this.addLog(`Despliegas [${spec.name}] (${spec.turns} turnos).`);
    this.sound.deploy();
    this.fx.cue({ kind: 'deploy' });
    if (this.classId() === 'CLOCKMAKER') {
      this.state.energy += WINDING_ENERGY;
      this.addLog(`Pasiva [Cuerda Completa]: ya estaba en marcha. +${WINDING_ENERGY} de Energía.`);
      this.actUnit(unit);
    }
  }

  /**
   * Every deployed unit acts once, in deployment order: shield, heal, one hit on
   * the selected target (CLOAK can evade it), a status on that target and a
   * status on the player. Then its counter drops and expired units are removed.
   * Resolution stops the moment the combat ends.
   */
  private resolveDeployables() {
    if (this.state.isCombatOver || this.state.deployables.length === 0) return;

    // Snapshot: a unit deployed later cannot join this round, and a retired one
    // (there is no such trigger today) would be skipped by the membership check.
    const acting = [...this.state.deployables];

    for (const unit of acting) {
      if (this.state.isCombatOver) return;
      if (this.state.deployables.indexOf(unit) === -1) continue;
      this.actUnit(unit);
      if (this.state.isCombatOver) return;

      unit.turnsLeft -= 1;
      if (unit.turnsLeft <= 0) {
        const index = this.state.deployables.indexOf(unit);
        if (index !== -1) this.state.deployables.splice(index, 1);
        this.addLog(`[${unit.spec.name}] se desactiva.`);
      }
    }
  }

  /** One action of a deployed unit, without spending any of its turns. */
  private actUnit(unit: DeployedUnit) {
    const spec = unit.spec;
    const name = spec.name;

    if (spec.shieldPerTurn && spec.shieldPerTurn > 0) {
      this.gainShield(spec.shieldPerTurn, `[${name}]`);
    }

    if (spec.healPerTurn && spec.healPerTurn > 0) {
      const healed = this.healPlayer(spec.healPerTurn);
      if (healed > 0) this.addLog(`[${name}]: repara ${healed} HP.`);
    }

    if (spec.damagePerTurn && spec.damagePerTurn > 0) {
      const target = this.resolveTarget();
      if (target && this.isAlive(target)) {
        this.applyDamageToEnemy(target, spec.damagePerTurn, {
          isHit: true,
          pierce: false,
          source: 'PASSIVE',
          label: name
        });
      }
    }
    if (this.state.isCombatOver) return;

    if (spec.targetStatusPerTurn) {
      const target = this.resolveTarget();
      if (target && this.isAlive(target)) {
        this.addLog(`[${name}] marca a ${this.label(target)}.`);
        this.applyStatusToEnemy(
          target,
          spec.targetStatusPerTurn.type,
          spec.targetStatusPerTurn.value,
          'PASSIVE'
        );
      }
    }

    if (spec.selfStatusPerTurn) {
      this.addLog(`[${name}] refuerza tus sistemas.`);
      this.applyStatusToPlayer(spec.selfStatusPerTurn.type, spec.selfStatusPerTurn.value);
    }

    if (this.classId() === 'ABYSSAL_BREEDER') {
      const healed = this.healPlayer(SYMBIOSIS_HEAL);
      if (healed > 0) this.addLog(`Pasiva [Simbiosis]: recuperas ${healed} HP.`);
      const target = this.resolveTarget();
      if (target && this.isAlive(target)) {
        // Corrosion first: the Pressure may set off an implosion and end the target.
        this.applyStatusToEnemy(target, 'CORROSION', SYMBIOSIS_CORROSION, 'PASSIVE');
        this.applyStatusToEnemy(target, 'PRESSURE', SYMBIOSIS_PRESSURE, 'PASSIVE');
      }
    }
  }

  // --------------------------------------------------------------------------
  // Weapon (spec 1.6)
  // --------------------------------------------------------------------------

  public canUseWeapon(): boolean {
    if (this.disposed || !this.state.isPlayerTurn || this.state.isCombatOver) return false;
    if (this.state.weapon.currentCooldown > 0) return false;
    return this.state.energy >= this.state.weapon.energyCost;
  }

  public useWeapon(targetId?: string) {
    if (!this.canUseWeapon()) {
      this.sound.errorBuzz();
      return;
    }
    if (targetId && this.state.enemies.some(e => e.instanceId === targetId)) {
      this.state.selectedTargetId = targetId;
    }

    const weapon = this.state.weapon;
    this.resolvingAction = true;
    this.state.energy -= weapon.energyCost;
    // Cooldown 0 = usable every turn, 1 = every other turn (decrements at turn start).
    weapon.currentCooldown = weapon.cooldown + 1;

    this.burnAppliedThisAction = false;
    this.killsThisAction = 0;

    this.addLog(`Activas [${weapon.name}].`);
    this.sound.critHit();

    const target = this.resolveTarget(targetId);
    this.fx.cue({
      kind: 'weapon',
      energy: weapon.energyType,
      targetIds: target ? [target.instanceId] : [],
      damaging: !!weapon.damage
    });
    let hpDamage = 0;

    if (weapon.damage && target && this.isAlive(target)) {
      let dmg = weapon.damage;
      const overclock = this.state.playerStatuses.OVERCLOCK || 0;
      if (overclock > 0) {
        dmg += overclock;
        this.state.playerStatuses.OVERCLOCK = 0;
        this.addLog(`[Sobrecarga]: +${overclock} de daño canalizado en el arma.`);
      }
      if ((target.statuses.VULNERABLE || 0) > 0) dmg *= 1.25;
      if ((target.statuses.SHOCK || 0) > 0) {
        dmg *= this.hasPassive('BOOST_EMP') ? 1.75 : 1.5;
        target.statuses.SHOCK = Math.max(0, (target.statuses.SHOCK || 1) - 1);
      }
      if ((this.state.playerStatuses.WEAK || 0) > 0) dmg *= 0.75;

      hpDamage = this.applyDamageToEnemy(target, Math.max(0, Math.round(dmg)), {
        pierce: weapon.pierce,
        isHit: true,
        source: 'WEAPON',
        label: weapon.name
      });
    }

    this.resolveLifesteal(false, hpDamage);

    if (weapon.shield) {
      this.gainShield(weapon.shield, `[${weapon.name}]`);
    }
    if (weapon.heal && weapon.heal > 0) {
      const healed = this.healPlayer(weapon.heal);
      if (healed > 0) this.addLog(`[${weapon.name}]: +${healed} HP.`);
    }
    if (weapon.statusType && weapon.statusValue && target && this.isAlive(target)) {
      this.applyStatusToEnemy(target, weapon.statusType, weapon.statusValue, 'WEAPON');
    }

    if (this.burnAppliedThisAction && this.hasPassive('BURN_TO_SHIELD')) {
      const value = Math.max(1, this.passiveValue('BURN_TO_SHIELD'));
      this.gainShield(value, `Implante [${this.passiveName('BURN_TO_SHIELD')}]`);
    }

    this.ensureTarget();
    this.resolvingAction = false;
    this.checkCombatEnd();
    this.notify();
  }

  // --------------------------------------------------------------------------
  // Damage pipeline — enemy side (spec 1.3)
  // --------------------------------------------------------------------------

  /** Applies damage to an enemy. Returns the HP damage actually dealt. */
  private applyDamageToEnemy(enemy: Enemy, amount: number, opts: EnemyDamageOptions): number {
    if (!this.isAlive(enemy) || this.state.isCombatOver) return 0;

    const isHit = opts.isHit ?? true;
    if (isHit && (enemy.statuses.CLOAK || 0) > 0) {
      enemy.statuses.CLOAK = Math.max(0, (enemy.statuses.CLOAK || 1) - 1);
      this.fx.addDamageText(this.enemyScreenX(enemy), 160, '0', 'EVADE', this.enemyAnchor(enemy));
      this.addLog(`${this.label(enemy)} evade el impacto con Camuflaje.`);
      this.sound.evade();
      return 0;
    }

    let remaining = amount;
    let absorbed = 0;
    if (!opts.pierce && enemy.shield > 0) {
      const shieldBefore = enemy.shield;
      absorbed = Math.min(shieldBefore, remaining);
      enemy.shield = shieldBefore - absorbed;
      remaining -= absorbed;
      this.fx.addDamageText(this.enemyScreenX(enemy), 145, absorbed, 'SHIELD', this.enemyAnchor(enemy), -18);
      if (enemy.shield === 0 && shieldBefore > 0) {
        this.onEnemyShieldBroken(enemy);
      }
    }

    // Overkill is not counted: the return value is the HP actually removed.
    const hpDamage = Math.min(enemy.hp, Math.max(0, remaining));
    if (hpDamage > 0) {
      enemy.hp -= hpDamage;
      this.totalDamageDealt += hpDamage;
      // Burn / corrosion ticks already drew their own labelled number.
      if (opts.source !== 'DOT') {
        this.fx.addDamageText(
          this.enemyScreenX(enemy),
          170,
          hpDamage,
          hpDamage > 14 ? 'CRIT' : 'DAMAGE',
          this.enemyAnchor(enemy),
          10
        );
      }
      if (opts.pierce && isHit && this.hasPassive('PIERCE_APPLY_WEAK')) {
        const value = Math.max(1, this.passiveValue('PIERCE_APPLY_WEAK'));
        this.applyStatusToEnemy(enemy, 'WEAK', value, 'PASSIVE');
      }
    }

    const source = opts.label ? `[${opts.label}] ` : '';
    if (absorbed > 0 && hpDamage > 0) {
      this.addLog(`${source}${this.label(enemy)}: ${absorbed} bloqueados por su escudo, ${hpDamage} al casco.`);
    } else if (absorbed > 0) {
      this.addLog(`${source}${this.label(enemy)}: ${absorbed} absorbidos por su escudo.`);
    } else if (hpDamage > 0) {
      this.addLog(`${source}${this.label(enemy)} recibe ${hpDamage} de daño (${enemy.hp}/${enemy.maxHp} HP).`);
    } else {
      this.addLog(`${source}${this.label(enemy)} no sufre daño.`);
    }

    if (enemy.hp <= 0) {
      this.onEnemyDeath(enemy);
    } else {
      this.checkPhaseTransition(enemy);
    }

    return hpDamage;
  }

  private onEnemyShieldBroken(enemy: Enemy) {
    this.addLog(`El escudo de ${this.label(enemy)} se quiebra.`);
    if (this.classId() === 'EXO_DREADNOUGHT') {
      this.applyStatusToEnemy(enemy, 'BURN', EXO_SHIELD_BREAK_BURN, 'PASSIVE');
      this.addLog('Pasiva [Horno de Fusión]: el blanco arde por la brecha.');
    }
  }

  private onEnemyDeath(enemy: Enemy) {
    const index = this.state.enemies.indexOf(enemy);
    if (index === -1) return;
    this.state.enemies.splice(index, 1);
    this.state.defeatedEnemies.push(enemy);
    this.killsThisAction++;
    this.addLog(`${this.label(enemy)} ha sido neutralizado.`);
    this.triggerResonances('KILL', undefined, enemy);

    if (this.hasPassive('KILL_HEAL_ENERGY')) {
      const value = Math.max(1, this.passiveValue('KILL_HEAL_ENERGY'));
      const healed = this.healPlayer(value);
      if (healed > 0) this.addLog(`Implante [${this.passiveName('KILL_HEAL_ENERGY')}]: +${healed} HP.`);
    }
    if (this.hasPassive('KILL_CLOAK')) {
      const value = Math.max(1, this.passiveValue('KILL_CLOAK'));
      this.state.playerStatuses.CLOAK = (this.state.playerStatuses.CLOAK || 0) + value;
      this.addLog(`Talento [${this.passiveName('KILL_CLOAK')}]: +${value} de Camuflaje.`);
    }
    if (this.hasPassive('CORROSION_SPREAD')) {
      const left = enemy.statuses.CORROSION || 0;
      const next = this.state.enemies[0];
      if (left > 0 && next) {
        this.applyStatusToEnemy(next, 'CORROSION', left, 'PASSIVE');
        this.addLog(`Talento [${this.passiveName('CORROSION_SPREAD')}]: ${left} de Corrosión salta a ${this.label(next)}.`);
      }
    }

    this.ensureTarget();
    this.checkCombatEnd();
  }

  /** Phase transitions only ever move forward (spec 1.5). */
  private checkPhaseTransition(enemy: Enemy) {
    if (!enemy.phases || enemy.phases.length === 0) return;
    while (
      enemy.currentPhase + 1 < enemy.phases.length &&
      enemy.hp <= enemy.phases[enemy.currentPhase + 1].hpThreshold * enemy.maxHp
    ) {
      enemy.currentPhase++;
      if ((this.state.voidExposure ?? 0) >= 3 && enemy.isBoss) {
        enemy.statuses.CLOAK = (enemy.statuses.CLOAK ?? 0) + 1;
        this.addLog('[El Vacío te reconoce]: el jefe recupera 1 Camuflaje al cambiar de fase.');
      }
      const phase = enemy.phases[enemy.currentPhase];
      // Phase arrays are per instance and already corruption-scaled: never rescale.
      enemy.intentSequence = phase.intentSequence;
      enemy.intentIndex = 0;
      enemy.currentIntent = { ...enemy.intentSequence[0] };
      if (phase.onEnterShield) {
        enemy.shield += phase.onEnterShield;
      }
      if (phase.onEnterStatuses) {
        for (const st of phase.onEnterStatuses) {
          enemy.statuses[st.type] = (enemy.statuses[st.type] || 0) + st.value;
        }
      }
      this.fx.cue({ kind: 'enemy-phase', instanceId: enemy.instanceId, name: phase.name, isBoss: !!enemy.isBoss });
      this.addLog(`### ${this.label(enemy)} entra en fase: ${phase.name} ###`);
      if (phase.onEnterLog) this.addLog(phase.onEnterLog);
      this.sound.shock();
    }
  }

  private applyStatusToEnemy(
    enemy: Enemy,
    type: StatusEffectType,
    value: number,
    source: DamageSource
  ) {
    if (!this.isAlive(enemy) || value <= 0) return;

    let amount = value;
    const playerSourced = source === 'CARD' || source === 'WEAPON' || source === 'PASSIVE';
    if (playerSourced && type === 'BURN') {
      amount += this.passiveValue('BURN_AMPLIFY');
      this.burnAppliedThisAction = true;
    }
    if (playerSourced && type === 'CORROSION') {
      amount += this.passiveValue('CORROSION_AMPLIFY');
    }

    if (playerSourced && type === 'PRESSURE') amount += this.passiveValue('PRESSURE_AMPLIFY');

    if (type === 'STUN' && enemy.isBoss) {
      this.addLog(`${this.label(enemy)} es inmune al Aturdimiento.`);
      return;
    }

    enemy.statuses[type] = (enemy.statuses[type] || 0) + amount;
    this.addLog(`${this.label(enemy)}: +${amount} de ${STATUS_LABELS[type]} (total ${enemy.statuses[type]}).`);
    if (type === 'PRESSURE') this.checkImplosion(enemy);
  }

  // --------------------------------------------------------------------------
  // Damage pipeline — player side (spec 1.4)
  // --------------------------------------------------------------------------

  private applyDamageToPlayer(amount: number, opts: PlayerDamageOptions): number {
    if (this.state.isCombatOver) return 0;
    const isHit = opts.isHit ?? true;
    const attacker = opts.attacker ?? null;
    const sourceName = attacker ? this.label(attacker) : opts.label ?? 'El sistema';

    if (isHit && (this.state.playerStatuses.CLOAK || 0) > 0) {
      this.state.playerStatuses.CLOAK = Math.max(0, (this.state.playerStatuses.CLOAK || 1) - 1);
      this.fx.addDamageText(200, 520, '0', 'EVADE', PLAYER_ANCHOR);
      this.addLog(`Evades el ataque de ${sourceName} con Camuflaje.`);
      this.sound.evade();
      if (this.hasPassive('EVADE_DRAW')) {
        const value = Math.max(1, this.passiveValue('EVADE_DRAW'));
        this.addLog(`Talento [${this.passiveName('EVADE_DRAW')}]: robas ${value}.`);
        this.drawCards(value);
      }
      return 0;
    }

    // Thorns react to any connecting hit, even one the shield eats.
    if (isHit && attacker) {
      this.resolveThorns(attacker);
      if (this.state.isCombatOver) return 0;
    }

    let dmg = amount;
    if ((this.state.playerStatuses.VULNERABLE || 0) > 0) {
      dmg = Math.round(dmg * 1.25);
    }

    let absorbed = 0;
    let hpDamage = dmg;
    if (!opts.pierce && this.state.playerShield > 0) {
      absorbed = Math.min(this.state.playerShield, dmg);
      this.state.playerShield -= absorbed;
      hpDamage = dmg - absorbed;
    }
    hpDamage = Math.min(hpDamage, this.state.playerHp);
    this.hitAudit.blocked += absorbed;
    this.hitAudit.hpLoss += hpDamage;

    if (hpDamage > 0) {
      this.state.playerHp = Math.max(0, this.state.playerHp - hpDamage);
      this.fx.addDamageText(200, 520, hpDamage, hpDamage > 14 ? 'CRIT' : 'DAMAGE', PLAYER_ANCHOR, 10);
      this.sound.plasmaBlast();
    }
    if (absorbed > 0 && hpDamage === 0) {
      this.fx.addDamageText(200, 500, absorbed, 'SHIELD', PLAYER_ANCHOR, -12);
      this.sound.shield();
    }

    if (absorbed > 0 && hpDamage > 0) {
      this.addLog(`${sourceName} inflige ${dmg}: ${absorbed} bloqueados, ${hpDamage} a tu salud (${this.state.playerHp}/${this.state.playerMaxHp}).`);
    } else if (absorbed > 0) {
      this.addLog(`${sourceName} inflige ${dmg}: tu escudo lo absorbe por completo.`);
    } else {
      this.addLog(`${sourceName} inflige ${hpDamage} a tu salud (${this.state.playerHp}/${this.state.playerMaxHp}).`);
    }

    if (hpDamage > 0) this.onPlayerHpDamage(isHit, attacker);
    if (absorbed > 0 && isHit && attacker && this.classId() === 'BATHYNAUT' && this.isAlive(attacker)) {
      this.addLog('Pasiva [Casco a Presión]: el golpe rebota hacia dentro.');
      this.applyStatusToEnemy(attacker, 'PRESSURE', PRESSURE_HULL, 'PASSIVE');
    }
    this.triggerLastResorts();
    this.checkCombatEnd();
    return hpDamage;
  }

  private resolveThorns(attacker: Enemy) {
    let thorns = this.state.playerStatuses.THORNS || 0;
    if (this.state.playerShield > 0) {
      thorns += this.passiveValue('SHIELDED_THORNS');
    }
    if (thorns <= 0) return;
    this.addLog(`[Púas]: ${this.label(attacker)} se hiere con tu blindaje (${thorns}).`);
    this.applyDamageToEnemy(attacker, thorns, {
      pierce: true,
      isHit: false,
      source: 'THORNS',
      label: 'Púas'
    });
  }

  private onPlayerHpDamage(isHit: boolean, attacker: Enemy | null) {
    if (this.hasPassive('DAMAGE_TO_SHIELD')) {
      const value = Math.max(1, this.passiveValue('DAMAGE_TO_SHIELD') || REACTIVE_ARMOR_DEFAULT);
      this.gainShield(value, `Implante [${this.passiveName('DAMAGE_TO_SHIELD')}]`);
    }
    if (!isHit) return;
    if (this.hasPassive('HP_DAMAGE_OVERCLOCK')) {
      const value = Math.max(1, this.passiveValue('HP_DAMAGE_OVERCLOCK'));
      this.state.playerStatuses.OVERCLOCK = (this.state.playerStatuses.OVERCLOCK || 0) + value;
      this.addLog(`Talento [${this.passiveName('HP_DAMAGE_OVERCLOCK')}]: +${value} de Sobrecarga.`);
    }
    if (this.classId() === 'EXO_DREADNOUGHT' && attacker && this.isAlive(attacker)) {
      this.applyStatusToEnemy(attacker, 'BURN', EXO_HP_DAMAGE_BURN, 'PASSIVE');
      this.addLog('Pasiva [Horno de Fusión]: el atacante se incendia.');
    }
  }

  /** In order: what can stop a death, then what only answers to a wound. */
  private triggerLastResorts() {
    this.triggerEmergencyCloak();
    const revive = this.state.reviveHp ?? 0;
    if (this.state.playerHp <= 0 && revive > 0) {
      this.state.reviveHp = 0;
      this.state.revived = true;
      this.state.playerHp = Math.min(this.state.playerMaxHp, revive);
      this.addLog(`[Segundo aliento]: te levantas con ${this.state.playerHp} HP. No habrá otro en esta incursión.`);
      this.fx.addDamageText(200, 520, '¡Segundo aliento!', 'HEAL', PLAYER_ANCHOR);
      this.sound.heal();
    }
    if (this.classId() === 'REOFFENDER' && !this.state.previousDeathUsed && this.state.playerHp > 0 &&
        this.state.playerHp < this.state.playerMaxHp * PREVIOUS_DEATH.below) {
      this.state.previousDeathUsed = true;
      const healed = this.healPlayer(PREVIOUS_DEATH.heal);
      this.state.playerStatuses.CLOAK = (this.state.playerStatuses.CLOAK || 0) + PREVIOUS_DEATH.cloak;
      this.addLog(`Pasiva [Muerte Anterior]: ya has pasado por esto. +${healed} HP y +${PREVIOUS_DEATH.cloak} de Camuflaje.`);
    }
  }

  private triggerEmergencyCloak() {
    if (this.state.emergencyCloakUsed) return;
    if (!this.hasPassive('EMERGENCY_CLOAK')) return;
    const crítical =
      this.state.playerHp <= this.state.playerMaxHp * EMERGENCY_CLOAK_HP_FRACTION ||
      this.state.playerHp <= 0;
    if (!crítical) return;

    this.state.emergencyCloakUsed = true;
    if (this.state.playerHp <= 0) this.state.playerHp = 1;
    this.state.playerStatuses.CLOAK = (this.state.playerStatuses.CLOAK || 0) + 1;
    this.state.playerShield += EMERGENCY_CLOAK_SHIELD;
    this.addLog(
      `Implante [${this.passiveName('EMERGENCY_CLOAK')}]: sobrevives con ${this.state.playerHp} HP, +1 Camuflaje y +${EMERGENCY_CLOAK_SHIELD} de Escudo.`
    );
    this.fx.addDamageText(200, 520, '¡Emergencia!', 'HEAL', PLAYER_ANCHOR);
    this.sound.shield();
  }

  /** HP loss that ignores shield, cloak and vulnerability (sacrifices, BURN). */
  private loseHpDirect(amount: number, reason: 'BURN' | 'SACRIFICE' | 'MALWARE' | 'PRESSURE') {
    if (this.state.isCombatOver || amount <= 0) return;
    this.state.playerHp = Math.max(0, this.state.playerHp - amount);
    this.fx.addDamageText(200, 520, amount, reason === 'BURN' ? 'BURN' : 'DAMAGE', PLAYER_ANCHOR, 10);
    this.triggerLastResorts();
    this.checkCombatEnd();
  }

  private healPlayer(amount: number): number {
    if (amount <= 0) return 0;
    const before = this.state.playerHp;
    this.state.playerHp = Math.min(this.state.playerMaxHp, before + amount);
    const healed = this.state.playerHp - before;
    if (healed > 0) {
      this.fx.addDamageText(200, 480, healed, 'HEAL', PLAYER_ANCHOR, -20);
      this.sound.heal();
    }
    return healed;
  }

  private gainShield(amount: number, reason: string) {
    if (amount <= 0) return;
    this.state.playerShield += amount;
    this.fx.spawnShieldRipple(200, 480, '#92d8ec', PLAYER_ANCHOR);
    this.addLog(`${reason}: +${amount} de Escudo (total ${this.state.playerShield}).`);
  }

  private applyStatusToPlayer(type: StatusEffectType, value: number) {
    if (value <= 0) return;
    if (this.state.debuffImmunity > 0 && NEGATIVE_PLAYER_STATUSES.includes(type)) {
      this.state.debuffImmunity--;
      this.addLog(`[Cortafuegos]: bloquea ${STATUS_LABELS[type]} (+${value}).`);
      return;
    }
    if (type === 'PRESSURE') {
      this.addLog(`Recibes +${value} de ${STATUS_LABELS[type]}.`);
      this.addPlayerPressure(value);
      this.sound.statusApplied();
      return;
    }
    this.state.playerStatuses[type] = (this.state.playerStatuses[type] || 0) + value;
    this.addLog(`Recibes +${value} de ${STATUS_LABELS[type]} (total ${this.state.playerStatuses[type]}).`);
    // v4 spec §6: only a debuff that actually lands gets the cue (a FIREWALL
    // charge returns above, before this point).
    if (NEGATIVE_PLAYER_STATUSES.includes(type)) this.sound.statusApplied();
  }

  // --------------------------------------------------------------------------
  // End of player turn + enemy phase (spec 1.1, 1.4)
  // --------------------------------------------------------------------------

  public endTurn(immediate: boolean = false) {
    if (this.disposed || !this.state.isPlayerTurn || this.state.isCombatOver) return;
    this.state.isPlayerTurn = false;
    this.addLog('--- Fin de tu turno ---');

    // Unspent energy converted to shield
    const perEnergy = this.passiveValue('UNSPENT_ENERGY_SHIELD');
    if (perEnergy > 0 && this.state.energy > 0) {
      this.gainShield(perEnergy * this.state.energy, `Talento [${this.passiveName('UNSPENT_ENERGY_SHIELD')}]`);
    }

    // Whatever energy is left works the pumps.
    if (this.state.energy > 0) this.ventPressure(this.state.energy * VENT_PER_ENERGY, '[Bombas de achique]');

    // Malware penalties for cards left in hand: read straight from the card data
    // (`heal < 0` is an HP cost, `selfStatusesApplied` are the statuses it inflicts).
    for (const card of this.state.hand.filter(c => c.type === 'MALWARE')) {
      if ((card.heal ?? 0) < 0) {
        const loss = Math.abs(card.heal as number);
        this.addLog(`[${card.name}]: pierdes ${loss} HP por retener datos corruptos.`);
        this.loseHpDirect(loss, 'MALWARE');
      }
      if (card.selfStatusesApplied) {
        for (const st of card.selfStatusesApplied) {
          this.addLog(`[${card.name}]: el código corrupto te infecta.`);
          this.applyStatusToPlayer(st.type, st.value);
        }
      }
      if (this.state.isCombatOver) break;
    }
    if (this.state.isCombatOver) {
      this.notify();
      return;
    }

    // Discard everything except RETAIN cards
    const retained: Card[] = [];
    for (const card of this.state.hand) {
      if (card.keywords?.includes('RETAIN')) retained.push(card);
      else this.state.discardPile.push(card);
    }
    this.state.hand = retained;

    this.state.hpAtTurnEnd = this.state.playerHp;
    this.pendingPhase = { actorIds: this.state.enemies.map(e => e.instanceId), index: 0, stage: 'ACTORS' };

    this.notify();

    if (immediate) {
      this.runEnemyPhase(true);
    } else {
      this.schedule(() => this.runEnemyPhase(false), ENEMY_ACTION_DELAY);
    }
  }

  private runEnemyPhase(immediate: boolean) {
    if (this.disposed || this.state.isCombatOver || !this.pendingPhase) return;
    if (this.pendingPhase.stage === 'NEXT_TURN') { this.beginNextTurn(); return; }
    if (this.pendingPhase.index === 0) this.addLog('--- Fase enemiga ---');
    // Persist actor IDs/cursor; summons cannot act twice or early after a reload.
    const actors = this.pendingPhase.actorIds.map(id => this.state.enemies.find(e => e.instanceId === id)).filter((e): e is Enemy => !!e);

    const step = () => {
      if (this.disposed || this.state.isCombatOver || !this.pendingPhase) return;
      while (this.pendingPhase.index < this.pendingPhase.actorIds.length) {
        const id = this.pendingPhase.actorIds[this.pendingPhase.index++];
        const enemy = this.state.enemies.find(e => e.instanceId === id);
        if (!enemy || !this.isAlive(enemy)) continue;
        this.enemyAct(enemy);
        this.notify();
        if (this.state.isCombatOver) return;
        if (!immediate) {
          this.schedule(step, ENEMY_ACTION_DELAY);
          return;
        }
      }
      this.finishEnemyPhase(actors, immediate);
    };

    step();
  }

  private enemyAct(enemy: Enemy) {
    // a. enemy shield expires
    enemy.shield = 0;

    // b. stun
    const stun = enemy.statuses.STUN || 0;
    if (stun > 0) {
      enemy.statuses.STUN = stun - 1;
      this.addLog(`${this.label(enemy)} está aturdido y pierde su acción (quedan ${stun - 1}).`);
      return;
    }

    // c. resolve intent
    const intent = enemy.currentIntent;
    this.addLog(`${this.label(enemy)}: ${intent.description}`);
    this.fx.cue({
      kind: 'enemy-act',
      instanceId: enemy.instanceId,
      intent: intent.type,
      hits: Math.max(1, intent.hits ?? 1),
      status: intent.statusType
    });
    this.resolveIntent(enemy, intent);
  }

  /** Per-hit damage before modifiers. Mirroring attacks grow with every card of the player's turn. */
  private intentDamage(intent: EnemyIntent): number {
    return (intent.value ?? 0) + (intent.perCard ?? 0) * this.state.cardsPlayedThisTurn;
  }

  private resolveIntent(enemy: Enemy, intent: EnemyIntent) {
    switch (intent.type) {
      case 'ATTACK': {
        const hits = Math.max(1, intent.hits ?? 1);
        const base = this.intentDamage(intent);
        const overclock = enemy.statuses.OVERCLOCK || 0;
        if (overclock > 0) {
          enemy.statuses.OVERCLOCK = 0;
          this.addLog(`${this.label(enemy)} descarga ${overclock} de Sobrecarga en el primer golpe.`);
        }
        // SHOCK is read once for the whole action: spec 1.4/1.7 say the ×1.25
        // applies to *every* hit and one stack is spent per ATTACK action.
        // Re-reading it per hit made hits 2..n unboosted whenever the player
        // held fewer stacks than the attack had hits.
        const shocked = (this.state.playerStatuses.SHOCK || 0) > 0;
        if (shocked) {
          this.state.playerStatuses.SHOCK = Math.max(0, (this.state.playerStatuses.SHOCK || 1) - 1);
        }
        for (let h = 0; h < hits; h++) {
          if (this.state.isCombatOver || !this.isAlive(enemy)) break;
          let dmg = base;
          if ((enemy.statuses.WEAK || 0) > 0) dmg = Math.round(dmg * 0.75);
          if (h === 0 && overclock > 0) dmg += overclock;
          if (shocked) dmg = Math.round(dmg * 1.25);
          this.applyDamageToPlayer(Math.max(0, dmg), {
            pierce: intent.pierce,
            isHit: true,
            attacker: enemy
          });
        }
        // Debuffs land even when every hit was evaded.
        if (intent.statusType && intent.statusValue && !this.state.isCombatOver) {
          this.applyStatusToPlayer(intent.statusType, intent.statusValue);
        }
        break;
      }
      case 'DEFEND': {
        const value = intent.value ?? 0;
        const targets = intent.buffAllies ? [...this.state.enemies] : [enemy];
        for (const t of targets) {
          t.shield += value;
          this.addLog(`${this.label(t)}: +${value} de Escudo (total ${t.shield}).`);
        }
        this.fx.spawnShieldRipple(this.enemyScreenX(enemy), 160, '#92d8ec', this.enemyAnchor(enemy));
        this.sound.shield();
        break;
      }
      case 'BUFF':
      case 'CHARGE': {
        if (!intent.statusType) break;
        const value = intent.statusValue ?? 0;
        const targets = intent.buffAllies ? [...this.state.enemies] : [enemy];
        for (const t of targets) {
          t.statuses[intent.statusType] = (t.statuses[intent.statusType] || 0) + value;
          this.addLog(
            `${this.label(t)}: +${value} de ${STATUS_LABELS[intent.statusType]} (total ${t.statuses[intent.statusType]}).`
          );
        }
        this.sound.laser();
        break;
      }
      case 'DEBUFF': {
        if (intent.statusType && intent.statusValue) {
          this.applyStatusToPlayer(intent.statusType, intent.statusValue);
        }
        break;
      }
      case 'HEAL': {
        const value = intent.value ?? 0;
        const targets = intent.buffAllies ? [...this.state.enemies] : [enemy];
        for (const t of targets) {
          const before = t.hp;
          t.hp = Math.min(t.maxHp, t.hp + value);
          if (t.hp > before) {
            this.addLog(`${this.label(t)} se repara ${t.hp - before} HP (${t.hp}/${t.maxHp}).`);
          }
        }
        this.sound.heal();
        break;
      }
      case 'SUMMON': {
        this.resolveSummon(enemy, intent);
        break;
      }
      case 'MALWARE': {
        // Data sets both `value` and `statusValue` to the number of copies.
        const copies = Math.max(1, intent.statusValue ?? intent.value ?? 1);
        const baseId = intent.summonId ?? 'MALWARE_GLITCH';
        for (let i = 0; i < copies; i++) {
          this.state.discardPile.push(createCardInstance(baseId));
        }
        this.addLog(`${this.label(enemy)} inyecta ${copies} carta(s) de malware en tu descarte.`);
        this.sound.errorBuzz();
        break;
      }
      case 'STUN':
      default:
        break;
    }
  }

  private resolveSummon(enemy: Enemy, intent: EnemyIntent) {
    if (!intent.summonId) return;
    if (this.state.enemies.length >= MAX_LIVING_ENEMIES) {
      enemy.shield += SUMMON_FALLBACK_SHIELD;
      this.addLog(
        `${this.label(enemy)} no puede desplegar refuerzos (límite de ${MAX_LIVING_ENEMIES}); canaliza +${SUMMON_FALLBACK_SHIELD} de Escudo.`
      );
      return;
    }
    const summon = scaleEnemy(
      this.cloneEnemy(createEnemyInstance(intent.summonId, this.summonCounter++)),
      this.state.rules?.reinforcements ?? { attack: 1, health: 1 }
    );
    summon.isSummon = true;
    summon.rewards = { credits: 0, xp: 0 };
    this.state.enemies.push(summon);
    if (this.state.alarmMarks) this.state.alarmMarks.enemies[summon.instanceId] = summon.hp;
    this.enemyLabelCounts[summon.name] = (this.enemyLabelCounts[summon.name] || 0) + 1;
    this.addLog(`${this.label(enemy)} invoca a ${summon.name}.`);
    this.sound.shock();
  }

  /** DoTs, decay, phase checks and intent advance after every enemy has acted. */
  private finishEnemyPhase(actors: Enemy[], immediate: boolean) {
    for (const enemy of actors) {
      if (!this.isAlive(enemy) || this.state.isCombatOver) continue;
      const phaseBeforeDots = enemy.currentPhase;

      // e. burn (pierce)
      const burn = enemy.statuses.BURN || 0;
      if (burn > 0) {
        this.addLog(`[Quemadura]: ${this.label(enemy)} arde por ${burn}.`);
        this.fx.addDamageText(this.enemyScreenX(enemy), 150, burn, 'BURN', this.enemyAnchor(enemy), -14);
        this.applyDamageToEnemy(enemy, burn, { pierce: true, isHit: false, source: 'DOT' });
        enemy.statuses.BURN = burn - stackDecay(burn);
      }
      if (!this.isAlive(enemy)) continue;

      // f. corrosion (normal)
      const corrosion = enemy.statuses.CORROSION || 0;
      if (corrosion > 0) {
        this.addLog(`[Corrosión]: los nanitos carcomen a ${this.label(enemy)} por ${corrosion}.`);
        this.fx.addDamageText(
          this.enemyScreenX(enemy),
          175,
          corrosion,
          'CORROSION',
          this.enemyAnchor(enemy),
          14
        );
        this.applyDamageToEnemy(enemy, corrosion, { pierce: false, isHit: false, source: 'DOT' });
        enemy.statuses.CORROSION = corrosion - stackDecay(corrosion);
      }
      if (!this.isAlive(enemy)) continue;

      // g. debuff decay
      this.decayStatus(enemy.statuses, 'WEAK');
      this.decayStatus(enemy.statuses, 'VULNERABLE');

      // h. phase check, then advance the intent
      this.checkPhaseTransition(enemy);
      if (!this.isAlive(enemy)) continue;
      if (enemy.currentPhase === phaseBeforeDots) enemy.intentIndex = (enemy.intentIndex + 1) % enemy.intentSequence.length;
      enemy.currentIntent = { ...enemy.intentSequence[enemy.intentIndex] };
    }

    if (this.pendingPhase) this.pendingPhase.stage = 'NEXT_TURN';
    this.checkCombatEnd();
    this.notify();
    if (this.state.isCombatOver) return;

    if (immediate) {
      this.beginNextTurn();
    } else {
      this.schedule(() => this.beginNextTurn(), ENEMY_PHASE_END_DELAY);
    }
  }

  private beginNextTurn() {
    if (this.disposed || this.state.isCombatOver) return;
    this.pendingPhase = null;
    const alarm = this.state.rules?.alarm ?? 0;
    if (alarm > 0 && this.state.turnNumber % alarm === 0) this.ringAlarm();
    this.state.turnNumber++;
    this.startPlayerTurn(false);
  }

  // --------------------------------------------------------------------------
  // Intent preview (single source of truth for the UI)
  // --------------------------------------------------------------------------

  /**
   * Threat forecast for a single enemy, assuming the player's *whole* cloak and
   * shield are available to it. Correct for one attacker; with several, the
   * later ones would double-count defences that the earlier ones already ate,
   * so the combat UI uses `getIntentPreviews()` instead. Kept for callers that
   * only care about one enemy in isolation.
   */
  public getIntentPreview(enemy: Enemy): IntentPreview {
    return this.buildIntentPreview(enemy, this.defenceBudget());
  }

  /**
   * Threat forecast for every living enemy, in the order the enemy phase will
   * resolve them (`state.enemies` order, the same snapshot `runEnemyPhase`
   * takes). Cloak stacks and shield are consumed as the simulation walks the
   * list, so the second attacker only sees what the first one left behind.
   */
  public getIntentPreviews(): IntentPreview[] {
    const copy = this.copyForPreview();
    // Ending the turn works the pumps before anyone attacks.
    copy.ventPressure(copy.state.energy * VENT_PER_ENERGY, '');
    return this.state.enemies
      .filter(enemy => enemy.hp > 0)
      .map(original => {
        const enemy = copy.state.enemies.find(e => e.instanceId === original.instanceId);
        const preview = copy.buildIntentPreview(enemy ?? original, copy.defenceBudget());
        copy.hitAudit = { blocked: 0, hpLoss: 0 };
        const hpBefore = copy.state.playerHp;
        // Malware changes future draws, never this phase's attacks. Skipping its
        // insertion here also avoids consuming the global card-instance counter.
        if (enemy && !copy.state.isCombatOver && enemy.currentIntent.type !== 'MALWARE') copy.enemyAct(enemy);
        preview.blocked = copy.hitAudit.blocked;
        // Getting back up hides the blow that brought you down: report the blow.
        preview.hpLoss = Math.max(0, hpBefore - copy.state.playerHp, copy.hitAudit.hpLoss);
        return preview;
      });
  }

  /**
   * Snapshot of the player statuses a preview run consumes.
   */
  private defenceBudget(): DefenceBudget {
    return {
      cloak: this.state.playerStatuses.CLOAK || 0,
      shield: this.state.playerShield,
      shock: this.state.playerStatuses.SHOCK || 0
    };
  }

  /**
   * Builds one forecast and *consumes* the shared defence budget, so callers can
   * thread the same object through several enemies.
   */
  private buildIntentPreview(enemy: Enemy, defence: DefenceBudget): IntentPreview {
    const intent = enemy.currentIntent;
    const stunned = (enemy.statuses.STUN || 0) > 0;
    const preview: IntentPreview = {
      instanceId: enemy.instanceId,
      stunned,
      type: intent.type,
      description: intent.description,
      perHit: 0,
      hits: 0,
      total: 0,
      pierce: intent.pierce ?? false,
      perCard: intent.perCard,
      blocked: 0,
      hpLoss: 0,
      statusType: intent.statusType,
      statusValue: intent.statusValue
    };

    if (intent.type === 'DEFEND') preview.shieldGain = intent.value ?? 0;
    if (intent.type === 'HEAL') preview.healAmount = intent.value ?? 0;
    if (intent.type === 'SUMMON') {
      preview.summonId = intent.summonId;
      preview.summonName = intent.summonId ? ENEMY_DATABASE[intent.summonId]?.name : undefined;
    }
    if (intent.type === 'MALWARE') {
      // The UI pill shows the number of malware copies injected.
      const copies = Math.max(1, intent.statusValue ?? intent.value ?? 1);
      const baseId = intent.summonId ?? 'MALWARE_GLITCH';
      preview.perHit = copies;
      preview.hits = 1;
      preview.total = copies;
      // summonId stays undefined on purpose: the UI reads it as "spawns an enemy".
      preview.summonName = CARD_DATABASE[baseId]?.name;
    }
    if (intent.type !== 'ATTACK') return preview;

    // A stunned enemy loses its action entirely: it deals nothing and — the
    // reason this matters here — it burns none of the player's cloak or shield,
    // which the enemies acting after it still get to face.
    if (stunned) return preview;

    const hits = Math.max(1, intent.hits ?? 1);
    const base = this.intentDamage(intent);
    const overclock = enemy.statuses.OVERCLOCK || 0;
    const weak = (enemy.statuses.WEAK || 0) > 0;
    const shock = defence.shock > 0;
    const vulnerable = (this.state.playerStatuses.VULNERABLE || 0) > 0;

    // One SHOCK stack per ATTACK action, boosting every hit of that action.
    if (defence.shock > 0) defence.shock--;

    const hitValues: number[] = [];
    for (let h = 0; h < hits; h++) {
      let dmg = base;
      if (weak) dmg = Math.round(dmg * 0.75);
      if (h === 0 && overclock > 0) dmg += overclock;
      if (shock) dmg = Math.round(dmg * 1.25);
      dmg = Math.max(0, dmg);
      if (vulnerable) dmg = Math.round(dmg * 1.25);
      hitValues.push(dmg);
    }

    preview.hits = hits;
    preview.perHit = hitValues[0] ?? 0;
    preview.total = hitValues.reduce((a, b) => a + b, 0);

    for (const value of hitValues) {
      if (defence.cloak > 0) {
        defence.cloak--;
        continue;
      }
      let dmg = value;
      if (!preview.pierce && defence.shield > 0) {
        const absorbed = Math.min(defence.shield, dmg);
        defence.shield -= absorbed;
        dmg -= absorbed;
        preview.blocked += absorbed;
      }
      preview.hpLoss += dmg;
    }

    return preview;
  }

  // --------------------------------------------------------------------------
  // Combat end (idempotent, terminal result emitted once)
  // --------------------------------------------------------------------------

  private checkCombatEnd() {
    if (this.state.isCombatOver || this.resolvingAction) return;

    if (this.state.playerHp <= 0) {
      this.state.isCombatOver = true;
      this.state.result = 'DEFEAT';
      this.state.isPlayerTurn = false;
      this.state.deployables = [];
      this.addLog('Sistemas colapsados. Has sido derrotado.');
      if (!this.terminalEmitted) {
        this.terminalEmitted = true;
        this.sound.defeat();
        this.notify();
      }
      return;
    }

    if (this.state.enemies.length === 0) {
      this.state.isCombatOver = true;
      this.state.result = 'VICTORY';
      this.state.deployables = [];
      this.addLog('Zona despejada. Victoria.');
      if (!this.terminalEmitted) {
        this.terminalEmitted = true;
        this.sound.victory();
        this.notify();
      }
    }
  }
  public getSnapshot(): CombatSnapshot {
    return JSON.parse(JSON.stringify({
      version: 1, state: this.state, rngCursor: this.rng.getState(),
      summonCounter: this.summonCounter, deployableCounter: this.deployableCounter,
      protocolPlayedThisTurn: this.protocolPlayedThisTurn, totalDamageDealt: this.totalDamageDealt,
      enemyLabelCounts: this.enemyLabelCounts, pendingPhase: this.pendingPhase
    }));
  }

  /** Rules cannot trigger other CARD_PLAY events; consume the bounded budget before effects. */
  private triggerResonances(event: ResonanceRule['event'], card?: Card, target?: Enemy | null) {
    if (this.state.playerHp <= 0 || this.state.isCombatOver) return;
    const tags = card ? cardTags(card) : [];
    const counts = this.state.resonanceCounts ?? (this.state.resonanceCounts = {});
    for (const implant of this.state.implants) {
      for (const [index, rule] of (implant.resonanceRules ?? []).entries()) {
        const key = `${implant.id}:${index}`;
        if (rule.event !== event || (counts[key] ?? 0) >= Math.min(4, rule.limitPerTurn)) continue;
        if (rule.tag && !tags.includes(rule.tag)) continue;
        if (rule.attackNumber && this.state.attacksPlayedThisTurn !== rule.attackNumber) continue;
        if (rule.targetStatus && !(target?.statuses[rule.targetStatus])) continue;
        counts[key] = (counts[key] ?? 0) + 1;
        const stats = this.state.resonanceStats ?? (this.state.resonanceStats = {});
        const record = stats[implant.id] ?? (stats[implant.id] = { activations: 0, damage: 0, shield: 0, energy: 0, cardsDrawn: 0, droneTurns: 0 });
        record.activations++;
        this.addLog(`Resonancia [${implant.name}]: activada (${counts[key]}/${rule.limitPerTurn}).`);
        for (const effect of rule.effects) {
          switch (effect.kind) {
            case 'DAMAGE': {
              const before = this.totalDamageDealt;
              for (const e of (effect.all ? [...this.state.enemies] : target ? [target] : []))
                this.applyDamageToEnemy(e, effect.value, { source: 'PASSIVE', pierce: effect.pierce, isHit: true, label: implant.name });
              record.damage += this.totalDamageDealt - before;
              break;
            }
            case 'STATUS':
              if (effect.self) this.applyStatusToPlayer(effect.type, effect.value);
              else for (const e of (effect.all ? [...this.state.enemies] : target ? [target] : []))
                if (this.isAlive(e)) this.applyStatusToEnemy(e, effect.type, effect.value, 'PASSIVE');
              break;
            case 'SHIELD': {
              const before = this.state.playerShield;
              this.gainShield(effect.value, implant.name);
              record.shield += this.state.playerShield - before;
              break;
            }
            case 'DRAW': {
              const before = this.state.hand.length;
              this.drawCards(effect.value);
              record.cardsDrawn += Math.max(0, this.state.hand.length - before);
              break;
            }
            case 'ENERGY': this.state.energy += effect.value; record.energy += effect.value; break;
            case 'EXTEND_DRONES':
              for (const unit of this.state.deployables) {
                const before = unit.turnsLeft;
                unit.turnsLeft = Math.min(6, unit.turnsLeft + effect.value);
                record.droneTurns += unit.turnsLeft - before;
              }
              break;
            case 'SPREAD_CORROSION':
              for (const e of [...this.state.enemies]) this.applyStatusToEnemy(e, 'CORROSION', Math.min(effect.value, target?.statuses.CORROSION ?? 0), 'PASSIVE');
              break;
          }
        }
      }
    }
  }

  public dispose() {
    this.disposed = true;
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }

  private schedule(action: () => void, delay: number) {
    if (this.disposed) return;
    this.timer = setTimeout(() => { this.timer = null; if (!this.disposed) action(); }, delay / getPreferences().speed);
  }

  public resumePendingPhase(immediate = false) {
    if (this.disposed || this.state.isCombatOver || this.state.isPlayerTurn) return;
    if (this.timer !== null) return;
    if (immediate) this.runEnemyPhase(true);
    else this.schedule(() => this.runEnemyPhase(false), ENEMY_ACTION_DELAY);
  }

  /** Execute against an isolated copy: uses the real pipeline, never live RNG or FX. */
  public previewCard(cardId: string, targetId?: string) {
    const snapshot = this.getSnapshot();
    const before = snapshot.state;
    const copy = this.copyForPreview();
    copy.playCard(cardId, targetId);
    const after = copy.getState();
    return {
      hpDelta: after.playerHp - before.playerHp,
      shieldDelta: after.playerShield - before.playerShield,
      energyDelta: after.energy - before.energy,
      kills: after.defeatedEnemies.length - before.defeatedEnemies.length,
      resonanceActivations: Object.entries(after.resonanceCounts ?? {}).filter(([key, n]) => n > (before.resonanceCounts?.[key] ?? 0)).map(([key]) => key),
      result: after.result,
      targets: before.enemies.map(e => {
        const next = [...after.enemies, ...after.defeatedEnemies].find(n => n.instanceId === e.instanceId)!;
        return { name: e.name, hpLoss: e.hp - next.hp, shieldLoss: e.shield - next.shield, cloakSpent: (e.statuses.CLOAK ?? 0) - (next.statuses.CLOAK ?? 0) };
      })
    };
  }

  private copyForPreview() {
    const state = this.state;
    return new CombatEngine({ snapshot: this.getSnapshot(), silent: true, characterClass: state.characterClass,
      deck: [], enemies: [], implants: [], talents: [], currentHp: state.playerHp,
      maxHp: state.playerMaxHp, rng: createRng(state.seed), onStateChange: () => undefined });
  }
}
