import { CHARACTER_CLASSES } from '../src/data/classes';
import { CARD_DATABASE, createCardInstance, upgradeCard } from '../src/data/cards';
import { ENEMY_DATABASE, createEnemyInstance } from '../src/data/enemies';
import { IMPLANTS_DATABASE } from '../src/data/implants';
import { SECTORS, generateFloorChoices } from '../src/data/sectors';
import { CombatEngine, CombatState } from '../src/engine/CombatEngine';
import { Card, CyberwareImplant, Enemy } from '../src/types/game';

interface SimulationReport {
  totalRuns: number;
  victories: number;
  winRate: number;
  classStats: Record<string, { runs: number; wins: number; avgFloor: number; winRate: number }>;
  killerStats: Record<string, number>;
  avgTurnsPerFight: number;
}

class AutoTacticianBot {
  public static playTurn(engine: CombatEngine) {
    let safetyCounter = 0;
    while (engine.getState().isPlayerTurn && !engine.getState().isCombatOver && safetyCounter < 15) {
      safetyCounter++;
      const state = engine.getState();
      const hand = state.hand;
      const energy = state.energy;
      const enemy = state.enemy;

      // 1. Calculate lethal: can we finish the enemy this turn?
      let playableAttacks = hand.filter(c => c.type === 'ATTACK' && engine.canPlayCard(c));
      let totalPotentialDamage = playableAttacks.reduce((acc, c) => acc + (c.damage || 0), 0);
      if (engine.canUseWeapon()) totalPotentialDamage += (state.weapon.damage || 0);

      if (totalPotentialDamage >= (enemy.hp + enemy.shield)) {
        // Lethal attempt!
        if (engine.canUseWeapon() && state.weapon.damage) {
          engine.useWeapon();
          continue;
        }
        if (playableAttacks.length > 0) {
          engine.playCard(playableAttacks[0].id);
          continue;
        }
      }

      // 2. Defense Priority: If enemy attacks and unblocked damage > 5, play Shield
      const enemyDmg = (enemy.currentIntent.type === 'ATTACK' ? (enemy.currentIntent.value || 0) : 0);
      if (enemyDmg > state.playerShield) {
        const shieldCard = hand.find(c => (c.shield || 0) > 0 && engine.canPlayCard(c));
        if (shieldCard) {
          engine.playCard(shieldCard.id);
          continue;
        }
        const cloakCard = hand.find(c => c.selfStatusesApplied?.some(s => s.type === 'CLOAK') && engine.canPlayCard(c));
        if (cloakCard) {
          engine.playCard(cloakCard.id);
          continue;
        }
      }

      // 3. Play free/energy gain cards
      const energyCard = hand.find(c => (c.energyGain || 0) > 0 && engine.canPlayCard(c));
      if (energyCard) {
        engine.playCard(energyCard.id);
        continue;
      }

      // 4. Use weapon if ready
      if (engine.canUseWeapon()) {
        engine.useWeapon();
        continue;
      }

      // 5. Play debuff / status cards
      const debuffCard = hand.find(c => (c.statusesApplied?.length || 0) > 0 && engine.canPlayCard(c));
      if (debuffCard) {
        engine.playCard(debuffCard.id);
        continue;
      }

      // 6. Play highest damage attack available
      if (playableAttacks.length > 0) {
        playableAttacks.sort((a, b) => (b.damage || 0) - (a.damage || 0));
        engine.playCard(playableAttacks[0].id);
        continue;
      }

      // 7. Play any remaining affordable card
      const anyPlayable = hand.find(c => engine.canPlayCard(c) && c.type !== 'MALWARE');
      if (anyPlayable) {
        engine.playCard(anyPlayable.id);
        continue;
      }

      break;
    }

    // End turn when no more optimal actions remain
    if (engine.getState().isPlayerTurn && !engine.getState().isCombatOver) {
      engine.endTurn(true);
    }
  }
}

function simulateSingleRun(classId: string, corruptionLevel: number = 0): { won: boolean; floorReached: number; killer?: string; totalTurns: number } {
  const chosenClass = CHARACTER_CLASSES.find(c => c.id === classId)!;
  let deck = chosenClass.startingDeck.map(id => createCardInstance(id));
  
  // Corruption 2: Malware in starting deck
  if (corruptionLevel >= 2) {
    deck.push(createCardInstance('MALWARE_GLITCH'));
  }

  let hp = chosenClass.maxHp;
  let implants: CyberwareImplant[] = [];
  let currentSector = 1;
  let currentFloor = 1;
  let totalTurns = 0;

  while (currentSector <= 3 && hp > 0) {
    const floorIndex = currentFloor;
    const globalFloor = (currentSector - 1) * 6 + floorIndex;
    const choices = generateFloorChoices(currentSector, floorIndex);

    // AI selects best node: if HP < 45%, prioritize Rest
    let chosenNode = choices[0];
    if (hp < chosenClass.maxHp * 0.45) {
      const restOrMed = choices.find(c => c.type === 'REST' || c.eventId === 'ABANDONED_MED_BAY');
      if (restOrMed) chosenNode = restOrMed;
    }

    if (chosenNode.type === 'REST') {
      hp = Math.min(chosenClass.maxHp, hp + Math.round(chosenClass.maxHp * 0.25));
    } else if (chosenNode.type === 'COMBAT' || chosenNode.type === 'ELITE' || chosenNode.type === 'BOSS') {
      const enemyId = chosenNode.enemyId || 'SECURITY_DRONE';
      let enemy = createEnemyInstance(enemyId);

      // Corruption 1: Enemies deal +15% damage
      if (corruptionLevel >= 1) {
        enemy.intentSequence = enemy.intentSequence.map(intent => {
          if (intent.type === 'ATTACK' && intent.value) {
            return { ...intent, value: Math.round(intent.value * 1.15) };
          }
          return intent;
        });
        enemy.currentIntent = { ...enemy.intentSequence[0] };
      }

      // Corruption 4: Elites gain +25% HP
      if (corruptionLevel >= 4 && enemy.isElite) {
        enemy.maxHp = Math.round(enemy.maxHp * 1.25);
        enemy.hp = enemy.maxHp;
        enemy.statuses.OVERCLOCK = 5;
      }

      // Corruption 5: Boss Singularity Core gains +50 HP
      if (corruptionLevel >= 5 && enemy.isBoss && enemy.id === 'SINGULARITY_CORE') {
        enemy.maxHp += 50;
        enemy.hp = enemy.maxHp;
        enemy.shield += 25;
      }

      const engine = new CombatEngine(
        chosenClass,
        deck,
        enemy,
        implants,
        hp,
        () => {}
      );

      let fightTurns = 0;
      while (!engine.getState().isCombatOver && fightTurns < 30) {
        fightTurns++;
        totalTurns++;
        if (engine.getState().isPlayerTurn) {
          AutoTacticianBot.playTurn(engine);
        }
      }

      const finalState = engine.getState();
      hp = finalState.playerHp;

      if (finalState.result === 'DEFEAT' || hp <= 0) {
        return { won: false, floorReached: globalFloor, killer: enemy.name, totalTurns };
      }

      // Victory 3-card realistic draft (simulates actual in-game card selection)
      const allDraftable = Object.values(CARD_DATABASE).filter(c => c.type !== 'MALWARE');
      const sample3 = [...allDraftable].sort(() => Math.random() - 0.5).slice(0, 3);
      const picked = sample3.find(c => c.energyType === chosenClass.primaryEnergy || c.energyType === 'NEUTRAL') || sample3[0];
      deck.push(createCardInstance(picked.baseId));

      // Elite/Boss bonus implant
      if (chosenNode.type === 'ELITE' || chosenNode.type === 'BOSS') {
        const availableImplants = Object.values(IMPLANTS_DATABASE).filter(imp => !implants.some(i => i.id === imp.id));
        if (availableImplants.length > 0) {
          implants.push(availableImplants[0]);
        }
      }
    }

    currentFloor++;
    if (currentFloor > 6) {
      currentSector++;
      currentFloor = 1;
    }
  }

  return { won: hp > 0, floorReached: 18, totalTurns };
}

export function runFullSimulation(runsPerClass: number = 30, corruptionLevel: number = 0): SimulationReport {
  console.log(`\n⚙️ Simulación Monte-Carlo | Nivel de Corrupción: ${corruptionLevel} (${runsPerClass * 4} partidas)`);

  const classStats: Record<string, { runs: number; wins: number; avgFloor: number; winRate: number }> = {};
  const killerStats: Record<string, number> = {};
  let totalWins = 0;
  let totalTurnsSum = 0;
  const totalRuns = runsPerClass * CHARACTER_CLASSES.length;

  for (const cls of CHARACTER_CLASSES) {
    let wins = 0;
    let floorSum = 0;

    for (let i = 0; i < runsPerClass; i++) {
      const result = simulateSingleRun(cls.id, corruptionLevel);
      floorSum += result.floorReached;
      totalTurnsSum += result.totalTurns;

      if (result.won) {
        wins++;
        totalWins++;
      } else if (result.killer) {
        killerStats[result.killer] = (killerStats[result.killer] || 0) + 1;
      }
    }

    classStats[cls.name] = {
      runs: runsPerClass,
      wins,
      avgFloor: parseFloat((floorSum / runsPerClass).toFixed(1)),
      winRate: parseFloat(((wins / runsPerClass) * 100).toFixed(1))
    };
  }

  const report: SimulationReport = {
    totalRuns,
    victories: totalWins,
    winRate: parseFloat(((totalWins / totalRuns) * 100).toFixed(1)),
    classStats,
    killerStats,
    avgTurnsPerFight: parseFloat((totalTurnsSum / totalRuns).toFixed(1))
  };

  console.log('--------------------------------------------------------');
  console.log(`Victorias: ${report.victories}/${report.totalRuns} (${report.winRate}% winrate) | Turnos prom.: ${report.avgTurnsPerFight}`);
  Object.entries(report.classStats).forEach(([className, st]) => {
    console.log(`  • ${className.padEnd(20)}: ${st.winRate}% | Piso prom: ${st.avgFloor}/18`);
  });

  const sortedKillers = Object.entries(report.killerStats).sort((a, b) => b[1] - a[1]);
  if (sortedKillers.length > 0) {
    console.log('  Top Causas de Muerte:');
    sortedKillers.slice(0, 3).forEach(([killer, count]) => {
      console.log(`    ⚠️ ${killer}: ${count} muertes`);
    });
  }
  console.log('--------------------------------------------------------');

  return report;
}

console.log('\n========================================================');
console.log('🧪 MATRIZ COMPLETA DE QA & DIFICULTAD ESCALONADA');
console.log('========================================================');
runFullSimulation(25, 0); // Standard
runFullSimulation(25, 2); // Infección de Firmware
runFullSimulation(25, 5); // Colapso de la Singularidad

