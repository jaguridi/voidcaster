import { 
  Card, 
  Enemy, 
  CharacterClass, 
  Weapon, 
  CyberwareImplant, 
  StatusEffectType,
  EnergyType
} from '../types/game';
import { SoundFX } from '../audio/SoundFX';
import { ParticleFX } from '../fx/ParticleSystem';

export interface CombatState {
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
  
  enemy: Enemy;
  weapon: Weapon;
  implants: CyberwareImplant[];
  characterClass: CharacterClass;

  cardsPlayedThisTurn: number;
  attacksPlayedThisTurn: number;
  combatLog: string[];
  isCombatOver: boolean;
  result: 'VICTORY' | 'DEFEAT' | null;
  emergencyCloakUsed?: boolean;
  creditsGained?: number;
}

export class CombatEngine {
  private state: CombatState;
  private onStateChange: (state: CombatState) => void;

  constructor(
    characterClass: CharacterClass,
    deck: Card[],
    enemy: Enemy,
    implants: CyberwareImplant[],
    currentHp: number,
    onStateChange: (state: CombatState) => void
  ) {
    this.onStateChange = onStateChange;

    // Shuffle deck
    const shuffledDeck = [...deck].sort(() => Math.random() - 0.5);

    // Initial state
    this.state = {
      isPlayerTurn: true,
      turnNumber: 1,
      playerHp: currentHp,
      playerMaxHp: characterClass.maxHp,
      playerShield: characterClass.startingShield,
      playerStatuses: {},
      energy: 3,
      maxEnergy: 3,
      primaryEnergyType: characterClass.primaryEnergy,
      
      hand: [],
      drawPile: shuffledDeck,
      discardPile: [],
      exhaustPile: [],
      
      enemy: { ...enemy, statuses: { ...enemy.statuses } },
      weapon: { ...characterClass.weapon, currentCooldown: 0 },
      implants: [...implants],
      characterClass,

      cardsPlayedThisTurn: 0,
      attacksPlayedThisTurn: 0,
      combatLog: [`¡Combate iniciado contra ${enemy.name}!`],
      isCombatOver: false,
      result: null
    };

    this.applyCombatStartEffects();
    this.startPlayerTurn(true);
  }

  public getState(): CombatState {
    return this.state;
  }

  private notify() {
    this.onStateChange({ ...this.state });
  }

  private addLog(msg: string) {
    this.state.combatLog.unshift(msg);
    if (this.state.combatLog.length > 20) {
      this.state.combatLog.pop();
    }
  }

  /** Triggers at the very beginning of combat */
  private applyCombatStartEffects() {
    // Class passives
    if (this.state.characterClass.id === 'CYBER_OPERATIVE') {
      this.state.playerStatuses.CLOAK = 1;
      this.addLog('Pasiva [Camuflaje Cuántico]: 1 Evasión activa.');
    }

    // Implants
    this.state.implants.forEach(imp => {
      if (imp.effectId === 'START_SHIELD' && imp.value) {
        this.state.playerShield += imp.value;
        this.addLog(`Implante [${imp.name}]: +${imp.value} de Escudo inicial.`);
      }
      if (imp.effectId === 'MAX_HP_BOOST' && imp.value) {
        this.state.playerMaxHp += imp.value;
        this.state.playerHp = Math.min(this.state.playerMaxHp, this.state.playerHp + imp.value);
      }
    });
  }

  /** Begins a new player turn */
  public startPlayerTurn(isFirstTurn: boolean = false) {
    this.state.isPlayerTurn = true;
    this.state.cardsPlayedThisTurn = 0;
    this.state.attacksPlayedThisTurn = 0;

    // In Dawncaster / roguelikes: shields dissipate at the start of rounds (except combat setup on turn 1)
    if (!isFirstTurn) {
      this.state.playerShield = 0;
    }

    // Reset Energy (+ Focus bonus if any)
    const focusBonus = this.state.playerStatuses.FOCUS || 0;
    this.state.energy = this.state.maxEnergy + focusBonus;
    if (focusBonus > 0) {
      this.state.playerStatuses.FOCUS = 0;
      this.addLog(`[Enfoque]: +${focusBonus} de Energía este turno.`);
    }

    // Reserve Cell meta/implant check on turn 1
    if (isFirstTurn && this.state.implants.some(i => i.effectId === 'STARTING_ENERGY' || i.id === 'RESERVE_CELL')) {
      this.state.energy += 1;
      this.addLog('Implante [Célula de Reserva]: +1 Energía inicial en Turno 1.');
    }

    // Cooldown decrement for weapon
    if (this.state.weapon.currentCooldown > 0) {
      this.state.weapon.currentCooldown--;
    }

    // Resolve Player Regeneration
    if ((this.state.playerStatuses.REGENERATION || 0) > 0) {
      const healAmount = this.state.playerStatuses.REGENERATION!;
      this.healPlayer(healAmount);
      this.addLog(`[Regeneración]: Recuperas +${healAmount} HP.`);
    }

    // Resolve Player Burn
    if ((this.state.playerStatuses.BURN || 0) > 0) {
      const burnDmg = this.state.playerStatuses.BURN!;
      this.damagePlayer(burnDmg, 'BURN');
      this.state.playerStatuses.BURN = Math.max(0, burnDmg - 1);
      this.addLog(`[Quemadura]: Sufres ${burnDmg} daño de calor.`);
    }

    // Resolve Player Corrosion
    if ((this.state.playerStatuses.CORROSION || 0) > 0) {
      const corrDmg = this.state.playerStatuses.CORROSION!;
      this.damagePlayer(corrDmg, 'CORROSION');
      this.state.playerStatuses.CORROSION = Math.max(0, corrDmg - 1);
      this.addLog(`[Corrosión de Nanitos]: Sufres ${corrDmg} daño por nanobots.`);
    }

    // Draw cards: standard 4 cards (+1 if Cyber-Operative first turn)
    let cardsToDraw = 4;
    if (isFirstTurn && this.state.characterClass.id === 'CYBER_OPERATIVE') {
      cardsToDraw += 1;
    }
    this.drawCards(cardsToDraw);

    // Class check: Void-Stalker passive low HP shield
    if (this.state.characterClass.id === 'VOID_STALKER' && this.state.playerHp < this.state.playerMaxHp * 0.5) {
      this.state.playerShield += 6;
      this.addLog('Pasiva [Firma de Singularidad]: Generas 6 de Escudo de Vacío.');
    }

    this.notify();
  }

  /** Draw N cards from drawPile, reshuffling discardPile if needed */
  public drawCards(count: number) {
    for (let i = 0; i < count; i++) {
      if (this.state.hand.length >= 7) {
        this.addLog('¡Mano llena! No puedes robar más cartas.');
        break;
      }

      if (this.state.drawPile.length === 0) {
        if (this.state.discardPile.length === 0) break;
        // Reshuffle discard into draw
        this.state.drawPile = [...this.state.discardPile].sort(() => Math.random() - 0.5);
        this.state.discardPile = [];
        this.addLog('Mazo de robo recargado y barajado.');
      }

      const drawnCard = this.state.drawPile.pop();
      if (drawnCard) {
        this.state.hand.push(drawnCard);
      }
    }
    SoundFX.cardWhoosh();
  }

  /** Calculate current energy cost for a card (considering implants) */
  public getCardEffectiveCost(card: Card): number {
    let cost = card.energyCost;
    if (card.type === 'ATTACK' && this.state.attacksPlayedThisTurn === 0) {
      const hasAutoLoader = this.state.implants.some(i => i.effectId === 'FIRST_ATTACK_DISCOUNT');
      if (hasAutoLoader) {
        cost = Math.max(0, cost - 1);
      }
    }
    return cost;
  }

  public canPlayCard(card: Card): boolean {
    if (!this.state.isPlayerTurn || this.state.isCombatOver) return false;
    if (card.type === 'MALWARE') return false; // Non-playable directly
    const cost = this.getCardEffectiveCost(card);
    return this.state.energy >= cost;
  }

  /** Play a card from hand */
  public playCard(cardId: string) {
    const cardIndex = this.state.hand.findIndex(c => c.id === cardId);
    if (cardIndex === -1) return;

    const card = this.state.hand[cardIndex];
    if (!this.canPlayCard(card)) {
      SoundFX.errorBuzz();
      return;
    }

    const cost = this.getCardEffectiveCost(card);
    this.state.energy -= cost;
    this.state.cardsPlayedThisTurn++;
    if (card.type === 'ATTACK') {
      this.state.attacksPlayedThisTurn++;
    }

    // Remove from hand
    this.state.hand.splice(cardIndex, 1);

    // Play sound depending on energy type & card type
    if (card.type === 'ATTACK') {
      if (card.energyType === 'PLASMA') SoundFX.plasmaBlast();
      else if (card.energyType === 'CYBER') SoundFX.shock();
      else SoundFX.laser();
    } else {
      if (card.shield) SoundFX.shield();
      else SoundFX.click();
    }

    this.addLog(`Jugaste: [${card.name}].`);

    // 1. Resolve Damage
    if (card.damage && card.damage > 0) {
      let finalDamage = card.damage;

      // Semantic Card Bonuses:
      if (card.baseId === 'THERMAL_LANCE' && (this.state.enemy.statuses.BURN || 0) > 0) {
        finalDamage += 6;
        this.applyStatusToEnemy('BURN', 2);
        this.addLog('[Lanza Térmica]: +6 daño y +2 Quemadura contra objetivo ardiendo.');
      }

      if (card.baseId === 'SEISMIC_SLAM' && this.state.enemy.shield > 0) {
        finalDamage = 26;
        this.addLog('[Impacto Sísmico]: ¡26 de daño demoledor contra blindaje cargado!');
      }

      if (card.baseId === 'GAUSS_SNIPER_SHOT' && this.state.enemy.shield > 0) {
        finalDamage += 8;
        this.addLog('[Francotirador Gauss]: +8 daño perforante extra contra blindaje.');
      }

      if (card.baseId === 'ELDRITCH_RESONANCE' && this.state.playerHp < this.state.playerMaxHp * 0.5) {
        finalDamage = 16;
        this.addLog('[Resonancia Eldritch]: ¡Daño duplicado a 16 por salud crítica!');
      }

      if (card.baseId === 'ZERO_DAY_EXPLOIT' && this.state.enemy.hp < this.state.enemy.maxHp * 0.5) {
        finalDamage = 30;
        this.addLog('[Zero-Day Exploit]: ¡Ejecución militar de 30 daño activada!');
      }

      // Overclock bonus
      const overclock = this.state.playerStatuses.OVERCLOCK || 0;
      if (overclock > 0) {
        finalDamage += overclock;
        this.state.playerStatuses.OVERCLOCK = 0;
        this.addLog(`[Sobrecarga]: +${overclock} daño adicional.`);
      }

      // Enemy Vulnerable (+25%)
      if ((this.state.enemy.statuses.VULNERABLE || 0) > 0) {
        finalDamage = Math.round(finalDamage * 1.25);
      }

      // Enemy EMP Shock (+50% or +75% with Superconductor)
      if ((this.state.enemy.statuses.SHOCK || 0) > 0) {
        const hasSuperconductor = this.state.implants.some(i => i.effectId === 'BOOST_EMP');
        const multiplier = hasSuperconductor ? 1.75 : 1.5;
        finalDamage = Math.round(finalDamage * multiplier);
        this.state.enemy.statuses.SHOCK = Math.max(0, (this.state.enemy.statuses.SHOCK || 1) - 1);
        this.addLog(`[EMP]: ¡Impacto potenciado por resonancia eléctrica!`);
      }

      // Player Weakness (-25%)
      if ((this.state.playerStatuses.WEAK || 0) > 0) {
        finalDamage = Math.round(finalDamage * 0.75);
      }

      // Execute keyword
      if (card.keywords?.includes('EXECUTE') && card.baseId !== 'ZERO_DAY_EXPLOIT' && this.state.enemy.hp < this.state.enemy.maxHp * 0.3) {
        finalDamage = Math.round(finalDamage * 2);
        this.addLog('¡[EJECUTAR]: Daño crítico duplicado por baja salud enemiga!');
      }

      const isPierce = card.keywords?.includes('PIERCE') || false;
      const actualDmg = this.damageEnemy(finalDamage, isPierce);

      // Siphon keyword (Only heals when actual HP damage penetrates shields)
      if (card.keywords?.includes('SIPHON') || this.state.implants.some(i => i.effectId === 'SIPHON_BONUS')) {
        if (actualDmg > 0) {
          const bonus = this.state.implants.some(i => i.effectId === 'SIPHON_BONUS') ? 2 : 0;
          const siphonHeal = Math.max(1, Math.round(actualDmg * 0.4) + bonus);
          this.healPlayer(siphonHeal);
          this.addLog(`[Sifón]: Drenas +${siphonHeal} HP del objetivo.`);
        }
      }

      // PSIONIC_DRAIN (heal 8 on kill)
      if (card.baseId === 'PSIONIC_DRAIN' && this.state.enemy.hp <= 0) {
        this.healPlayer(8);
        this.addLog('[Drenaje Psiónico]: +8 HP cosechados por eliminación del enemigo.');
      }
    }

    // Special Card Actions:
    // SHRAPNEL_BURST (deals 4 damage twice)
    if (card.baseId === 'SHRAPNEL_BURST') {
      this.damageEnemy(4, false);
      this.damageEnemy(4, false);
      this.addLog('[Ráfaga de Metralla]: 2 impactos sucesivos de metralla.');
    }

    // GLITCH_CASCADE (doubles corrosion and shock on enemy)
    if (card.baseId === 'GLITCH_CASCADE') {
      if ((this.state.enemy.statuses.CORROSION || 0) > 0) {
        this.state.enemy.statuses.CORROSION! *= 2;
        this.addLog(`[Cascada de Glitch]: Corrosión duplicada a ${this.state.enemy.statuses.CORROSION}.`);
      }
      if ((this.state.enemy.statuses.SHOCK || 0) > 0) {
        this.state.enemy.statuses.SHOCK! *= 2;
        this.addLog(`[Cascada de Glitch]: Sobrecarga EMP duplicada a ${this.state.enemy.statuses.SHOCK}.`);
      }
    }

    // SYSTEM_PURGE (removes 1 debuff from player)
    if (card.baseId === 'SYSTEM_PURGE') {
      const debuffs: StatusEffectType[] = ['CORROSION', 'SHOCK', 'WEAK', 'VULNERABLE', 'BURN'];
      for (const d of debuffs) {
        if ((this.state.playerStatuses[d] || 0) > 0) {
          delete this.state.playerStatuses[d];
          this.addLog(`[Purga de Sistema]: Eliminaste estado negativo [${d}].`);
          break;
        }
      }
    }

    // PHASE_FIREWALL (cloaks against next status/attack)
    if (card.baseId === 'PHASE_FIREWALL') {
      this.state.playerStatuses.CLOAK = (this.state.playerStatuses.CLOAK || 0) + 1;
      this.addLog('[Cortafuegos de Fase]: Evasión de estados hostiles activa.');
    }

    // SCRAP_MAGNET (+12 credits)
    if (card.baseId === 'SCRAP_MAGNET') {
      this.state.creditsGained = (this.state.creditsGained || 0) + 12;
      this.addLog('[Electroimán de Chatarra]: +12 Créditos saqueados de la nave.');
    }

    // 2. Resolve Shield
    if (card.shield && card.shield > 0) {
      this.state.playerShield += card.shield;
      ParticleFX.spawnShieldRipple(200, 480, '#00f0ff');
      this.addLog(`[Escudo]: +${card.shield} de protección.`);
    }

    // 3. Resolve Healing & Self-Sacrifice
    if (card.heal) {
      if (card.heal > 0) {
        // ECLIPSE_BARRIER (heals only if HP < 50%)
        if (card.baseId === 'ECLIPSE_BARRIER') {
          if (this.state.playerHp < this.state.playerMaxHp * 0.5) {
            this.healPlayer(card.heal);
            this.addLog('[Barrera de Eclipse]: Sanación por umbral umbrío (+4 HP).');
          }
        } else {
          this.healPlayer(card.heal);
        }
      } else {
        // Real self sacrifice: bypasses shield and evasion completely!
        this.sacrificePlayerHp(Math.abs(card.heal));
      }
    }

    // 4. Resolve Energy Gain
    if (card.energyGain) {
      this.state.energy += card.energyGain;
      this.addLog(`[Energía]: +${card.energyGain} punto(s) de energía.`);
    }

    // 5. Resolve Card Draw
    if (card.drawCards) {
      // FIREWALL_BURST (draws only if implants > 0)
      if (card.baseId === 'FIREWALL_BURST') {
        if (this.state.implants.length > 0) {
          this.drawCards(card.drawCards);
          this.addLog('[Estallido de Cortafuegos]: Robas 1 carta gracias a tus implantes activos.');
        }
      } else {
        this.drawCards(card.drawCards);
      }
    }

    // 6. Apply Enemy Statuses
    if (card.statusesApplied) {
      card.statusesApplied.forEach(st => {
        this.applyStatusToEnemy(st.type, st.value);
      });
    }

    // 7. Apply Self Statuses
    if (card.selfStatusesApplied) {
      card.selfStatusesApplied.forEach(st => {
        this.applyStatusToPlayer(st.type, st.value);
      });
    }

    // 8. Class Passives & Implants
    if (this.state.characterClass.id === 'NANO_MANCER' && (card.type === 'PROTOCOL' || card.type === 'DEPLOYABLE')) {
      this.applyStatusToEnemy('CORROSION', 1);
      this.addLog('Pasiva [Enjambre Replicante]: Enemigo recibe 1 de Corrosión.');
    }

    // Plasma Recirculator implant: Gain 3 Shield when applying Burn
    if (card.statusesApplied?.some(s => s.type === 'BURN')) {
      const hasRecirculator = this.state.implants.some(i => i.effectId === 'BURN_TO_SHIELD');
      if (hasRecirculator) {
        this.state.playerShield += 3;
        this.addLog('Implante [Recirculador Térmico]: +3 Escudo por Quemadura.');
      }
    }

    // 9. Send to Exhaust or Discard Pile
    if (card.keywords?.includes('PURGE')) {
      this.state.exhaustPile.push(card);
      this.addLog(`Carta [${card.name}] ha sido purgada (agotada).`);
    } else {
      this.state.discardPile.push(card);
    }

    // Check Victory
    this.checkCombatEnd();
    this.notify();
  }

  /** Use player's equipped weapon */
  public canUseWeapon(): boolean {
    if (!this.state.isPlayerTurn || this.state.isCombatOver) return false;
    if (this.state.weapon.currentCooldown > 0) return false;
    return this.state.energy >= this.state.weapon.energyCost;
  }

  public useWeapon() {
    if (!this.canUseWeapon()) {
      SoundFX.errorBuzz();
      return;
    }

    this.state.energy -= this.state.weapon.energyCost;
    this.state.weapon.currentCooldown = this.state.weapon.cooldown;

    this.addLog(`Activaste arma: [${this.state.weapon.name}]!`);
    SoundFX.critHit();

    if (this.state.weapon.damage) {
      let finalWeaponDmg = this.state.weapon.damage;
      if ((this.state.enemy.statuses.VULNERABLE || 0) > 0) {
        finalWeaponDmg = Math.round(finalWeaponDmg * 1.25);
      }
      if ((this.state.enemy.statuses.SHOCK || 0) > 0) {
        finalWeaponDmg = Math.round(finalWeaponDmg * 1.5);
        this.state.enemy.statuses.SHOCK = Math.max(0, (this.state.enemy.statuses.SHOCK || 1) - 1);
        this.addLog('[EMP]: ¡Impacto de arma aumentado por sobrecarga!');
      }
      if ((this.state.playerStatuses.WEAK || 0) > 0) {
        finalWeaponDmg = Math.round(finalWeaponDmg * 0.75);
      }
      const isPierce = this.state.weapon.id === 'GAUSS_SIDEARM';
      this.damageEnemy(finalWeaponDmg, isPierce);
    }

    if (this.state.weapon.shield) {
      this.state.playerShield += this.state.weapon.shield;
      ParticleFX.spawnShieldRipple(200, 480, '#00f0ff');
    }

    if (this.state.weapon.statusType && this.state.weapon.statusValue) {
      this.applyStatusToEnemy(this.state.weapon.statusType, this.state.weapon.statusValue);
    }

    // Void harvester weapon heals
    if (this.state.weapon.id === 'VOID_HARVESTER') {
      this.healPlayer(2);
    }

    this.checkCombatEnd();
    this.notify();
  }

  /** Apply damage to enemy, handling shields and effects */
  public damageEnemy(rawAmount: number, isPierce: boolean = false): number {
    let dmg = rawAmount;

    // Check enemy Cloak (Evasion)
    if ((this.state.enemy.statuses.CLOAK || 0) > 0) {
      this.state.enemy.statuses.CLOAK = Math.max(0, (this.state.enemy.statuses.CLOAK || 1) - 1);
      ParticleFX.addDamageText(200, 160, '0', 'EVADE');
      this.addLog(`¡${this.state.enemy.name} esquivó el ataque con Camuflaje!`);
      return 0;
    }

    let actualDamageToHp = dmg;

    if (!isPierce && this.state.enemy.shield > 0) {
      if (this.state.enemy.shield >= dmg) {
        this.state.enemy.shield -= dmg;
        actualDamageToHp = 0;
        ParticleFX.addDamageText(200, 150, dmg, 'SHIELD');
      } else {
        const remainingDmg = dmg - this.state.enemy.shield;
        ParticleFX.addDamageText(200, 140, this.state.enemy.shield, 'SHIELD');
        this.state.enemy.shield = 0;
        actualDamageToHp = remainingDmg;

        // Broken shield trigger for Exo-Dreadnought passive
        if (this.state.characterClass.id === 'EXO_DREADNOUGHT') {
          this.applyStatusToEnemy('BURN', 4);
          this.addLog('Pasiva [Horno de Fusión]: ¡Escudo quebrado! Enemigo sufre 4 Quemadura.');
        }
      }
    }

    if (actualDamageToHp > 0) {
      this.state.enemy.hp = Math.max(0, this.state.enemy.hp - actualDamageToHp);
      ParticleFX.addDamageText(200, 170, actualDamageToHp, dmg > 14 ? 'CRIT' : 'DAMAGE');
    }

    return actualDamageToHp;
  }

  /** Damage player */
  public damagePlayer(rawAmount: number, _typeLabel: string = 'NORMAL') {
    // Check player Cloak
    if ((this.state.playerStatuses.CLOAK || 0) > 0) {
      this.state.playerStatuses.CLOAK = Math.max(0, (this.state.playerStatuses.CLOAK || 1) - 1);
      ParticleFX.addDamageText(200, 520, '0', 'EVADE');
      this.addLog('¡Esquivaste el ataque enemigo con tu Camuflaje Táctico!');
      return;
    }

    let dmg = rawAmount;
    if ((this.state.playerStatuses.VULNERABLE || 0) > 0) {
      dmg = Math.round(dmg * 1.25);
    }

    let unblockedHpDamage = 0;

    if (this.state.playerShield > 0) {
      if (this.state.playerShield >= dmg) {
        this.state.playerShield -= dmg;
        ParticleFX.addDamageText(200, 500, dmg, 'SHIELD');
        SoundFX.shield();
      } else {
        const remaining = dmg - this.state.playerShield;
        ParticleFX.addDamageText(200, 490, this.state.playerShield, 'SHIELD');
        this.state.playerShield = 0;
        this.state.playerHp = Math.max(0, this.state.playerHp - remaining);
        unblockedHpDamage = remaining;
        ParticleFX.addDamageText(200, 520, remaining, 'DAMAGE');
        SoundFX.plasmaBlast();
      }
    } else {
      this.state.playerHp = Math.max(0, this.state.playerHp - dmg);
      unblockedHpDamage = dmg;
      ParticleFX.addDamageText(200, 520, dmg, 'DAMAGE');
      SoundFX.plasmaBlast();
    }

    // Emergency Cloak implant check on lethal damage
    if (this.state.playerHp <= 0 && this.state.implants.some(i => i.effectId === 'EMERGENCY_CLOAK') && !this.state.emergencyCloakUsed) {
      this.state.emergencyCloakUsed = true;
      this.state.playerHp = 1;
      this.state.playerStatuses.CLOAK = (this.state.playerStatuses.CLOAK || 0) + 1;
      this.addLog('¡[PROYECTOR DE EMERGENCIA ACTIVADO]: Daño mortal prevenido! HP fijado en 1 y obtienes Camuflaje Cuántico.');
      ParticleFX.addDamageText(200, 520, 'SALVADO', 'HEAL');
      SoundFX.shield();
      this.notify();
      return;
    }

    // Reactive Armor Implant: Gain 5 shield on taking HP damage
    if (unblockedHpDamage > 0) {
      const hasReactive = this.state.implants.some(i => i.effectId === 'DAMAGE_TO_SHIELD');
      if (hasReactive) {
        this.state.playerShield += 5;
        this.addLog('Implante [Placas Reactivas]: +5 Escudo tras impacto directo.');
      }
    }

    this.checkCombatEnd();
  }

  /** Direct HP sacrifice that bypasses shields and evasion (for Entropic cards and Malware) */
  public sacrificePlayerHp(amount: number) {
    if (this.state.isCombatOver) return;
    this.state.playerHp = Math.max(0, this.state.playerHp - amount);
    ParticleFX.addDamageText(200, 520, amount, 'DAMAGE');
    this.addLog(`[Sacrificio Vital]: Pagas ${amount} HP directamente de tu reserva.`);
    this.checkCombatEnd();
  }

  /** Heal player HP */
  public healPlayer(amount: number) {
    const prev = this.state.playerHp;
    this.state.playerHp = Math.min(this.state.playerMaxHp, this.state.playerHp + amount);
    const healed = this.state.playerHp - prev;
    if (healed > 0) {
      ParticleFX.addDamageText(200, 480, healed, 'HEAL');
      SoundFX.heal();
    }
  }

  public applyStatusToEnemy(type: StatusEffectType, value: number) {
    this.state.enemy.statuses[type] = (this.state.enemy.statuses[type] || 0) + value;
    this.addLog(`Enemigo recibe: +${value} [${type}].`);
  }

  public applyStatusToPlayer(type: StatusEffectType, value: number) {
    this.state.playerStatuses[type] = (this.state.playerStatuses[type] || 0) + value;
    this.addLog(`Jugador recibe: +${value} [${type}].`);
  }

  /** Ends player's turn and triggers enemy action */
  public endTurn(immediate: boolean = false) {
    if (!this.state.isPlayerTurn || this.state.isCombatOver) return;

    this.state.isPlayerTurn = false;
    this.addLog('--- Fin del Turno del Jugador ---');

    // Trigger Malware Glitch if kept in hand
    const glitchCards = this.state.hand.filter(c => c.baseId === 'MALWARE_GLITCH' || c.id.includes('MALWARE_GLITCH'));
    if (glitchCards.length > 0) {
      const glitchDmg = glitchCards.length * 2;
      this.sacrificePlayerHp(glitchDmg);
      this.addLog(`[Malware Glitch]: Pierdes ${glitchDmg} HP por retener datos corruptos.`);
    }

    // Discard non-retain cards
    const retainedCards: Card[] = [];
    this.state.hand.forEach(card => {
      if (card.keywords?.includes('RETAIN')) {
        retainedCards.push(card);
      } else {
        this.state.discardPile.push(card);
      }
    });
    this.state.hand = retainedCards;

    // Player debuff decay (Weak & Vulnerable decay by 1 stack per round)
    if ((this.state.playerStatuses.WEAK || 0) > 0) {
      this.state.playerStatuses.WEAK = Math.max(0, this.state.playerStatuses.WEAK! - 1);
    }
    if ((this.state.playerStatuses.VULNERABLE || 0) > 0) {
      this.state.playerStatuses.VULNERABLE = Math.max(0, this.state.playerStatuses.VULNERABLE! - 1);
    }

    this.notify();

    if (immediate) {
      this.executeEnemyTurn(true);
    } else {
      // Trigger Enemy Actions with timed sequence for visual clarity
      setTimeout(() => {
        this.executeEnemyTurn(false);
      }, 650);
    }
  }

  /** Execute enemy turn AI */
  public executeEnemyTurn(immediate: boolean = false) {
    if (this.state.isCombatOver) return;

    const enemy = this.state.enemy;
    // Enemy shield expires at turn start
    enemy.shield = 0;
    const intent = enemy.currentIntent;

    this.addLog(`[${enemy.name}] ejecuta: ${intent.description}`);

    // Laser beam animation from enemy to player
    ParticleFX.spawnLaserBeam(200, 160, 200, 500, intent.color || '#ef4444');

    switch (intent.type) {
      case 'ATTACK': {
        let baseDmg = intent.value || 8;
        // Enemy Weakness
        if ((enemy.statuses.WEAK || 0) > 0) {
          baseDmg = Math.round(baseDmg * 0.75);
        }
        // Enemy Overclock
        if ((enemy.statuses.OVERCLOCK || 0) > 0) {
          baseDmg += enemy.statuses.OVERCLOCK!;
          enemy.statuses.OVERCLOCK = 0;
        }
        // Player Vulnerable
        if ((this.state.playerStatuses.VULNERABLE || 0) > 0) {
          baseDmg = Math.round(baseDmg * 1.25);
        }
        // Player Shock (EMP): Enemy deals +25% damage and consumes 1 shock stack
        if ((this.state.playerStatuses.SHOCK || 0) > 0) {
          baseDmg = Math.round(baseDmg * 1.25);
          this.state.playerStatuses.SHOCK = Math.max(0, this.state.playerStatuses.SHOCK! - 1);
          this.addLog('[EMP]: ¡Impacto aumentado por sobrecarga en tus circuitos!');
        }

        this.damagePlayer(baseDmg, 'ENEMY_ATTACK');

        if (intent.statusType && intent.statusValue) {
          this.applyStatusToPlayer(intent.statusType, intent.statusValue);
        }
        break;
      }
      case 'DEFEND': {
        const shieldVal = intent.value || 10;
        enemy.shield += shieldVal;
        ParticleFX.spawnShieldRipple(200, 160, '#00f0ff');
        SoundFX.shield();
        break;
      }
      case 'CHARGE': {
        if (intent.statusType && intent.statusValue) {
          this.applyStatusToEnemy(intent.statusType, intent.statusValue);
        }
        SoundFX.laser();
        break;
      }
      case 'BUFF': {
        if (intent.statusType) {
          this.applyStatusToEnemy(intent.statusType, intent.value || 1);
        }
        break;
      }
      case 'DEBUFF': {
        if (intent.statusType && intent.statusValue) {
          this.applyStatusToPlayer(intent.statusType, intent.statusValue);
        }
        break;
      }
    }

    // Resolve Enemy Burn at end of enemy turn
    if ((enemy.statuses.BURN || 0) > 0) {
      const burnDmg = enemy.statuses.BURN!;
      this.damageEnemy(burnDmg, true); // Pierce
      enemy.statuses.BURN = Math.max(0, burnDmg - 1);
      this.addLog(`[Quemadura]: ${enemy.name} sufre ${burnDmg} de daño de plasma.`);
      ParticleFX.addDamageText(200, 150, burnDmg, 'BURN');
    }

    // Resolve Enemy Corrosion
    if ((enemy.statuses.CORROSION || 0) > 0) {
      const corrDmg = enemy.statuses.CORROSION!;
      this.damageEnemy(corrDmg, false);
      enemy.statuses.CORROSION = Math.max(0, corrDmg - 1);
      this.addLog(`[Nanitos]: ${enemy.name} sufre ${corrDmg} de daño por corrosión.`);
      ParticleFX.addDamageText(200, 170, corrDmg, 'CORROSION');
    }

    // Enemy debuff decay
    if ((enemy.statuses.WEAK || 0) > 0) {
      enemy.statuses.WEAK = Math.max(0, enemy.statuses.WEAK! - 1);
    }
    if ((enemy.statuses.VULNERABLE || 0) > 0) {
      enemy.statuses.VULNERABLE = Math.max(0, enemy.statuses.VULNERABLE! - 1);
    }

    // Advance Enemy Intent Sequence
    enemy.intentIndex = (enemy.intentIndex + 1) % enemy.intentSequence.length;
    enemy.currentIntent = { ...enemy.intentSequence[enemy.intentIndex] };

    this.checkCombatEnd();

    if (!this.state.isCombatOver) {
      if (immediate) {
        this.state.turnNumber++;
        this.startPlayerTurn(false);
      } else {
        // Resume Player Turn
        setTimeout(() => {
          this.state.turnNumber++;
          this.startPlayerTurn(false);
        }, 700);
      }
    } else {
      this.notify();
    }
  }

  /** Check if combat has reached victory or defeat */
  private checkCombatEnd() {
    if (this.state.isCombatOver) return;

    // Player death check is terminal
    if (this.state.playerHp <= 0) {
      this.state.isCombatOver = true;
      this.state.result = 'DEFEAT';
      this.addLog('¡Sistemas colapsados! Has sido derrotado.');
      SoundFX.defeat();
      this.notify();
      return;
    }

    // Enemy death check
    if (this.state.enemy.hp <= 0) {
      this.state.isCombatOver = true;
      this.state.result = 'VICTORY';
      this.addLog(`¡${this.state.enemy.name} ha sido neutralizado! ¡Victoria!`);
      SoundFX.victory();

      // On Kill Implants: Adrenal valve heal
      const hasAdrenal = this.state.implants.some(i => i.effectId === 'KILL_HEAL_ENERGY');
      if (hasAdrenal) {
        this.healPlayer(8);
        this.addLog('Implante [Válvula Adrenal]: +8 HP al eliminar al objetivo.');
      }
      this.notify();
      return;
    }
  }
}
