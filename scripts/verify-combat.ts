import { CHARACTER_CLASSES } from '../src/data/classes';
import { CARD_DATABASE, createCardInstance, upgradeCard } from '../src/data/cards';
import { ENEMY_DATABASE, createEnemyInstance } from '../src/data/enemies';
import { IMPLANTS_DATABASE } from '../src/data/implants';
import { CombatEngine } from '../src/engine/CombatEngine';
import { Card } from '../src/types/game';

console.log('========================================================');
console.log('🚀 INICIANDO SUITE DE PRUEBAS DE COMBATE: VOIDCASTER');
console.log('========================================================\n');

let passedTests = 0;
let totalTests = 0;

function assert(condition: boolean, testName: string) {
  totalTests++;
  if (condition) {
    console.log(`  ✅ [PASS] ${testName}`);
    passedTests++;
  } else {
    console.error(`  ❌ [FAIL] ${testName}`);
    process.exit(1);
  }
}

// Test 1: Class & Starter Decks Integrity
console.log('1. Verificando Clases y Mazos Iniciales:');
assert(CHARACTER_CLASSES.length === 4, 'Existen exactamente 4 clases jugables diferenciadas');
CHARACTER_CLASSES.forEach(cls => {
  assert(cls.maxHp > 40, `Clase ${cls.name} tiene salud balanceada (${cls.maxHp} HP)`);
  assert(cls.weapon !== undefined, `Clase ${cls.name} tiene arma activa configurada (${cls.weapon.name})`);
  assert(cls.startingDeck.length >= 6, `Clase ${cls.name} tiene mazo inicial completo (${cls.startingDeck.length} cartas)`);
  
  cls.startingDeck.forEach(cardId => {
    assert(CARD_DATABASE[cardId] !== undefined, `Carta inicial [${cardId}] existe en CARD_DATABASE`);
  });
});

// Test 2: Card Upgrades
console.log('\n2. Verificando Sistema de Mejora de Cartas:');
const baseStrike = createCardInstance('KINETIC_STRIKE');
assert(baseStrike.level === 0, 'Carta nueva inicia a Nivel 0');
assert(baseStrike.damage === 6, 'Disparo Balístico base inflige 6 de daño');

const upgradedStrike = upgradeCard(baseStrike);
assert(upgradedStrike.level === 1, 'Carta mejorada tiene Nivel 1');
assert(upgradedStrike.name.includes('+1'), 'Nombre de carta contiene etiqueta +1');
assert(upgradedStrike.damage! > baseStrike.damage!, `Daño aumentó con la mejora (${baseStrike.damage} -> ${upgradedStrike.damage})`);

// Test 3: Combat Engine Simulation (Cyber-Operative vs Security Drone)
console.log('\n3. Simulando Combate: Cyber-Operativo vs Dron de Patrulla:');
const opClass = CHARACTER_CLASSES.find(c => c.id === 'CYBER_OPERATIVE')!;
const droneEnemy = createEnemyInstance('SECURITY_DRONE');
const starterDeck = opClass.startingDeck.map(id => createCardInstance(id));

let latestState: any = null;
const engine = new CombatEngine(
  opClass,
  starterDeck,
  droneEnemy,
  [],
  opClass.maxHp,
  (st) => { latestState = st; }
);

assert(latestState !== null, 'Motor de combate inicializado correctamente');
assert(latestState.playerStatuses.CLOAK === 1, 'Pasiva [Camuflaje Cuántico] activó 1 Evasión inicial');
assert(latestState.hand.length === 5, 'Cyber-Operativo robó 5 cartas en el turno 1 (+1 por pasiva)');
assert(latestState.energy === 3, 'Energía inicial es 3');

// Test 4: Playing an Attack Card
console.log('\n4. Jugando Carta de Ataque:');
const strikeCard = latestState.hand.find((c: Card) => c.type === 'ATTACK');
assert(strikeCard !== undefined, 'Hay al menos una carta de ataque en mano');

const initialEnemyShield = latestState.enemy.shield;
const initialEnemyHp = latestState.enemy.hp;
const initialEnergy = latestState.energy;

engine.playCard(strikeCard.id);

assert(latestState.energy === initialEnergy - strikeCard.energyCost, 'Energía descontada con precisión');
assert(latestState.cardsPlayedThisTurn === 1, 'Contador de cartas jugadas se incrementó');
assert(
  latestState.enemy.shield < initialEnemyShield || latestState.enemy.hp < initialEnemyHp,
  'El enemigo recibió daño en su escudo o vida'
);

// Test 5: Weapon Active Skill
console.log('\n5. Probando Activación de Arma:');
assert(engine.canUseWeapon(), 'Arma lista para disparar');
const prevEnemyHp = latestState.enemy.hp;
engine.useWeapon();
assert(latestState.weapon.currentCooldown === latestState.weapon.cooldown, 'Arma entró en recarga');
assert(latestState.enemy.hp < prevEnemyHp || latestState.enemy.shield === 0, 'Arma impactó al objetivo');

// Test 6: End Turn & AI Execution
console.log('\n6. Fin de Turno del Jugador y Ejecución de Turno Enemigo:');
assert(latestState.isPlayerTurn === true, 'Es el turno del jugador antes de finalizar');
// Manually advance turn
engine.endTurn();
assert(latestState.isPlayerTurn === false, 'Turno transferido al enemigo');

// Test 7: Boss Database Verification
console.log('\n7. Verificando Base de Datos de Jefes de Sector:');
const boss1 = createEnemyInstance('OVERSEER_NEXUS');
assert(boss1.isBoss === true, 'NEXUS-9 está catalogado como Jefe');
assert(boss1.hp >= 90, `NEXUS-9 tiene salud de jefe (${boss1.hp} HP)`);

const boss3 = createEnemyInstance('SINGULARITY_CORE');
assert(boss3.isBoss === true, 'Singularity Core está catalogado como Jefe Final');
assert(boss3.hp >= 180, `Singularity Core tiene salud colosal (${boss3.hp} HP)`);

// Test 8: Implants Verification
console.log('\n8. Verificando Implantes Cibernéticos:');
const allImplants = Object.values(IMPLANTS_DATABASE);
assert(allImplants.length >= 10, `Existen ${allImplants.length} implantes cibernéticos`);
allImplants.forEach(imp => {
  assert(imp.name.length > 0 && imp.description.length > 0, `Implante [${imp.id}] tiene nombre y reglas`);
});

console.log('\n========================================================');
console.log(`🎉 TODAS LAS PRUEBAS SUPERADAS: ${passedTests}/${totalTests} TESTS EXITOSOS!`);
console.log('========================================================\n');
