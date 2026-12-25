// Rules added by the two expansions, the specializations and the laboratory.
// Run with: node scripts/run-ts.cjs scripts/expansion-tests.ts
import { CombatEngine, CombatSnapshot } from '../src/engine/CombatEngine';
import {
  ALARM_EVERY, CombatRules, ETERNAL_GUARD_SHIELD, FLOODED_LUNGS_PRESSURE, FORCED_IMPLOSION_PER_STACK, IMPLOSION_DAMAGE, MAX_ECHOES,
  PRESSURE_HULL, PRESSURE_LIMIT, PREVIOUS_DEATH, SYMBIOSIS_CORROSION, SYMBIOSIS_HEAL, SYMBIOSIS_PRESSURE, WINDING_ENERGY, TIGHT_LINE_PRESSURE, VENT_PER_ENERGY
} from '../src/engine/dynamics';
import { createRng } from '../src/engine/rng';
import { equipClass, lastBreathHp, openingOffers, shardReport, startingDeck } from '../src/engine/runRules';
import { parseRunSave } from '../src/engine/saveValidation';
import { createCardInstance } from '../src/data/cards';
import { enemyFactors, instantiateEncounter } from '../src/data/encounters';
import { createEnemyInstance } from '../src/data/enemies';
import { IMPLANTS_DATABASE } from '../src/data/implants';
import { attack, defend, mirror, summon } from '../src/data/intents';
import { META_UPGRADES_DATABASE, labBonuses } from '../src/data/metaUpgrades';
import { resolveClass } from '../src/data/subclasses';
import { TALENTS } from '../src/data/talents';
import type { Card, Enemy, EnemyIntent, StatusEffectType } from '../src/types/game';

let passed = 0, failed = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  if (Object.is(got, want)) { passed++; return; }
  failed++;
  console.log(`FAIL  ${name}: esperado ${String(want)}, obtenido ${String(got)}`);
};
const group = (name: string, run: () => void) => {
  const before = failed;
  try { run(); } catch (e) { failed++; console.log(`FAIL  ${name}: ${(e as Error).stack}`); }
  if (failed === before) console.log(`ok    ${name}`);
};

let uid = 0;
const card = (o: Partial<Card> = {}): Card => ({
  id: `T${++uid}`, baseId: 'T', name: 'Prueba', description: '', level: 0, energyCost: 0, energyType: 'NEUTRAL', type: 'PROTOCOL', rarity: 'COMMON', target: 'ENEMY', ...o
});
const foe = (intents: EnemyIntent[] = [defend('Espera', 0)], o: Partial<Enemy> = {}): Enemy => ({
  ...createEnemyInstance('DOCK_LOADER', ++uid), hp: 200, maxHp: 200, shield: 0, statuses: {}, intentSequence: intents, currentIntent: intents[0], intentIndex: 0, ...o
});
interface Setup { cls?: [string, string?]; enemies?: Enemy[]; deck?: Card[]; rules?: CombatRules; hp?: number; maxHp?: number; reviveHp?: number; implants?: string[]; talents?: string[]; snapshot?: CombatSnapshot }
const fight = (o: Setup = {}) => {
  const characterClass = { ...resolveClass(...(o.cls ?? ['EXO_DREADNOUGHT'])), startingShield: 0 };
  const engine = new CombatEngine({
    characterClass, deck: o.deck ?? [], enemies: o.enemies ?? [foe()], implants: (o.implants ?? []).map(id => IMPLANTS_DATABASE[id]), talents: (o.talents ?? []).map(id => TALENTS[id]),
    currentHp: o.hp ?? 80, maxHp: o.maxHp ?? 80, rng: createRng(7), rules: o.rules, reviveHp: o.reviveHp, snapshot: o.snapshot, onStateChange: () => {}
  });
  return { engine, s: () => engine.getState(), e: (i = 0) => engine.getState().enemies[i] };
};
type Fight = ReturnType<typeof fight>;
const play = (f: Fight, c: Card, target?: string) => { f.s().hand.unshift(c); f.s().energy = Math.max(f.s().energy, c.energyCost); f.engine.playCard(c.id, target); };
const turn = (f: Fight, energy = 0) => { f.s().energy = energy; f.engine.endTurn(true); };
const pressure = (value: number) => [{ type: 'PRESSURE' as StatusEffectType, value }];

group('la Presión no baja sola e implosiona al llegar al límite', () => {
  const f = fight();
  play(f, card({ statusesApplied: pressure(4) }));
  turn(f); turn(f);
  eq('se conserva entre turnos', f.e().statuses.PRESSURE, 4);
  f.e().shield = 50;
  play(f, card({ statusesApplied: pressure(PRESSURE_LIMIT - 1) }));
  eq('el sobrante queda', f.e().statuses.PRESSURE, 3);
  eq('ignora el escudo', f.e().hp, 200 - IMPLOSION_DAMAGE);
  eq('no rompe el escudo', f.e().shield, 50);
  play(f, card({ statusesApplied: pressure(PRESSURE_LIMIT * 2) }));
  eq('dos límites, dos implosiones', f.e().hp, 200 - IMPLOSION_DAMAGE * 3);
});

group('implosión forzada, traspaso y mejoras', () => {
  const f = fight({ enemies: [foe(), foe()], implants: ['PRESSURE_GAUGE', 'ABYSSAL_HEART'], talents: ['SHOCK_WAVE', 'TIRED_SEALS'] });
  play(f, card({ statusesApplied: pressure(5) }));
  eq('el talento suma 1', f.e().statuses.PRESSURE, 6);
  play(f, card({ customEffectId: 'IMPLODE' }));
  eq('gasta la Presión', f.e().statuses.PRESSURE ?? 0, 0);
  eq('daño por punto más implante', f.e().hp, 200 - 6 * FORCED_IMPLOSION_PER_STACK - 8);
  eq('la onda alcanza al otro', f.e(1).hp, 192);
  eq('el manómetro da escudo', f.s().playerShield, 6);
  f.s().playerStatuses.PRESSURE = 7;
  play(f, card({ customEffectId: 'TRANSFER_PRESSURE' }), f.e(1).instanceId);
  eq('el jugador la suelta', f.s().playerStatuses.PRESSURE ?? 0, 0);
  eq('el objetivo la recibe', f.e(1).statuses.PRESSURE, 8);
  play(f, card({ damage: 4, type: 'ATTACK', conditionalBonus: { condition: 'TARGET_PRESSURED', bonusDamage: 3 } }), f.e(1).instanceId);
  eq('el bono la reconoce', f.e(1).hp, 185);
});

group('la Presión también te aplasta a ti y la energía sobrante la saca', () => {
  const f = fight({ rules: { depth: 2 } });
  eq('el primer turno no cuenta', f.s().playerStatuses.PRESSURE ?? 0, 0);
  turn(f);
  eq('la profundidad suma', f.s().playerStatuses.PRESSURE, 2);
  f.s().playerStatuses.PRESSURE = 9;
  f.s().playerShield = 30;
  turn(f, 2);
  eq('2 de energía sacan 4 antes de sumar 2', f.s().playerStatuses.PRESSURE, 9 - 2 * VENT_PER_ENERGY + 2);
  f.s().playerStatuses.PRESSURE = PRESSURE_LIMIT - 1;
  turn(f);
  eq('implosiona', f.s().playerHp, 80 - IMPLOSION_DAMAGE);
  eq('y conserva el resto', f.s().playerStatuses.PRESSURE, 1);
  f.s().playerStatuses.PRESSURE = 8;
  play(f, card({ target: 'SELF', vent: 3 }));
  eq('las cartas la liberan', f.s().playerStatuses.PRESSURE, 5);
  const dead = fight({ rules: { depth: 1 }, hp: 10 });
  dead.s().playerStatuses.PRESSURE = PRESSURE_LIMIT - 1;
  turn(dead);
  eq('puede matarte', dead.s().result, 'DEFEAT');
});

group('el Eco se repite una vez, gratis y sin encadenarse', () => {
  const f = fight({ enemies: [foe(), foe()], talents: ['PERFECT_TAKE', 'MUSCLE_MEMORY'], implants: ['LOOP_RECORDER'], deck: Array.from({ length: 30 }, () => card()) });
  const second = f.e(1).instanceId;
  play(f, card({ type: 'ATTACK', damage: 5, heal: -3, keywords: ['ECHO', 'PURGE'], energyCost: 1 }), second);
  eq('paga HP al jugarla', f.s().playerHp, 77);
  eq('una en espera', f.s().echoes?.length, 1);
  f.s().selectedTargetId = f.e(0).instanceId;
  turn(f);
  eq('mismo objetivo, con el talento', f.e(1).hp, 200 - 5 - 8);
  eq('la repetición no paga HP', f.s().playerHp, 77);
  eq('no cuenta como jugada', f.s().cardsPlayedThisTurn, 0);
  eq('no deja otro eco', f.s().echoes?.length, 0);
  eq('la grabadora da escudo', f.s().playerShield, 4);
  eq('la memoria roba una más', f.s().hand.length, 5);
  turn(f);
  eq('no vuelve a repetirse', f.e(1).hp, 187);
  for (let i = 0; i < MAX_ECHOES + 2; i++) play(f, card({ shield: 1, target: 'SELF', keywords: ['ECHO'] }));
  eq('hay un máximo en espera', f.s().echoes?.length, MAX_ECHOES);
});

group('un Eco sin objetivo vivo busca otro, y puede ganar el combate', () => {
  const f = fight({ enemies: [foe(undefined, { hp: 5 }), foe(undefined, { hp: 5 })] });
  play(f, card({ type: 'ATTACK', damage: 5, keywords: ['ECHO'] }), f.e(0).instanceId);
  eq('muere el primero', f.s().enemies.length, 1);
  turn(f);
  eq('el eco remata al otro', f.s().result, 'VICTORY');
});

group('la alarma devuelve la mitad de lo perdido desde la anterior', () => {
  const f = fight({ rules: { alarm: ALARM_EVERY }, enemies: [foe(), foe(undefined, { hp: 4 })] });
  play(f, card({ type: 'ATTACK', damage: 40 }), f.e(0).instanceId);
  play(f, card({ type: 'ATTACK', damage: 9 }), f.e(1).instanceId);
  f.s().playerHp = 60;
  eq('cuenta atrás', f.engine.turnsToAlarm(), ALARM_EVERY);
  for (let i = 1; i < ALARM_EVERY; i++) turn(f);
  eq('último turno', f.engine.turnsToAlarm(), 1);
  eq('todavía no', f.e().hp, 160);
  turn(f);
  eq('el enemigo recupera la mitad', f.e().hp, 180);
  eq('tú también', f.s().playerHp, 70);
  eq('los muertos siguen muertos', f.s().enemies.length, 1);
  for (let i = 0; i < ALARM_EVERY; i++) turn(f);
  eq('sin pérdidas nuevas no hay nada que devolver', f.e().hp, 180);
});

group('los refuerzos entran con la dificultad del combate', () => {
  const f = fight({ rules: { alarm: ALARM_EVERY, reinforcements: { attack: 1.5, health: 2 } }, enemies: [foe([summon('Llama', 'LAMPREY_FRY'), defend('Espera', 0)])] });
  turn(f);
  eq('vida', f.e(1).maxHp, 28);
  eq('ataque', f.e(1).currentIntent.value, 8);
  eq('el texto lo dice', /8 daño/.test(f.e(1).currentIntent.description), true);
});

group('los ataques que imitan crecen con tus cartas y la previsión lo sabe', () => {
  const f = fight({ enemies: [foe([mirror('Copia', 6, 2)])] });
  eq('sin cartas', f.engine.getIntentPreviews()[0].hpLoss, 6);
  play(f, card()); play(f, card());
  eq('con dos', f.engine.getIntentPreviews()[0].hpLoss, 10);
  turn(f);
  eq('golpea lo anunciado', f.s().playerHp, 70);
  turn(f);
  eq('y se olvida al turno siguiente', f.s().playerHp, 64);
});

group('rebobinar y rellamada', () => {
  const f = fight({ enemies: [foe([attack('Golpe', 11)])] });
  play(f, card({ customEffectId: 'REWIND', target: 'SELF' }));
  eq('sin daño previo no cura', f.s().playerHp, 80);
  turn(f);
  play(f, card({ customEffectId: 'REWIND', target: 'SELF' }));
  eq('recupera la mitad, hacia arriba', f.s().playerHp, 75);
  play(f, card({ customEffectId: 'REWIND', target: 'SELF' }));
  eq('una sola vez por turno perdido', f.s().playerHp, 75);
  const g = fight();
  const useful = card({ name: 'Útil' });
  play(g, useful);
  play(g, card({ customEffectId: 'RECALL', target: 'SELF' }));
  eq('vuelve la última', g.s().hand[0]?.id, useful.id);
  g.s().hand = [];
  g.s().discardPile = [card({ customEffectId: 'RECALL' }), createCardInstance('MALWARE_WATER')];
  play(g, card({ customEffectId: 'RECALL', target: 'SELF' }));
  eq('ni otra rellamada ni malware', g.s().hand.length, 0);
});

group('primera carta del turno', () => {
  const f = fight();
  const head = () => card({ type: 'ATTACK', damage: 7, conditionalBonus: { condition: 'FIRST_CARD', bonusDamage: 5 } });
  const c = head();
  f.s().hand.unshift(c);
  eq('la previsión lo cuenta', f.engine.previewCard(c.id).targets[0].hpLoss, 12);
  f.engine.playCard(c.id);
  eq('la primera', f.e().hp, 188);
  play(f, head());
  eq('la segunda no', f.e().hp, 181);
});

group('las ocho subclases', () => {
  let f = fight({ cls: ['CYBER_OPERATIVE', 'HARPOONER'] });
  play(f, card({ type: 'ATTACK', damage: 1 })); play(f, card({ type: 'ATTACK', damage: 1 }));
  eq('Arponero: solo el primer ataque', f.e().statuses.PRESSURE, TIGHT_LINE_PRESSURE);
  eq('Arponero: sin el camuflaje de la clase', f.s().playerStatuses.CLOAK ?? 0, 0);

  f = fight({ cls: ['CYBER_OPERATIVE', 'CHRONOSHOOTER'] });
  for (let i = 0; i < 3; i++) play(f, card({ type: 'ATTACK', damage: 1 }));
  eq('Cronotirador: el segundo ataque deja eco', f.s().echoes?.length, 1);

  f = fight({ cls: ['EXO_DREADNOUGHT', 'BATHYNAUT'], enemies: [foe([attack('Golpe', 4, { hits: 2 })])] });
  play(f, card({ shield: 7, target: 'SELF' }));
  turn(f);
  eq('Batinauta: cada impacto que toca el Escudo', f.e().statuses.PRESSURE, 2 * PRESSURE_HULL);
  f = fight({ cls: ['EXO_DREADNOUGHT', 'BATHYNAUT'], enemies: [foe([attack('Golpe', 4)])] });
  turn(f);
  eq('Batinauta: sin Escudo no hay Presión', f.e().statuses.PRESSURE ?? 0, 0);

  f = fight({ cls: ['EXO_DREADNOUGHT', 'SHIFT_WARDEN'] });
  play(f, card({ shield: 30, target: 'SELF' }));
  turn(f);
  eq('Centinela: conserva escudo hasta su tope', f.s().playerShield, ETERNAL_GUARD_SHIELD);

  const unit = { name: 'Dron', icon: 'Bot', turns: 2, damagePerTurn: 3 };
  f = fight({ cls: ['NANO_MANCER', 'ABYSSAL_BREEDER'], hp: 50 });
  play(f, card({ type: 'DEPLOYABLE', target: 'SELF', deployable: unit }));
  turn(f);
  eq('Criador: su dron aplica Presión', f.e().statuses.PRESSURE, SYMBIOSIS_PRESSURE);
  eq('Criador: y Corrosión', f.e().statuses.CORROSION, SYMBIOSIS_CORROSION);
  eq('Criador: y le devuelve HP', f.s().playerHp, 50 + SYMBIOSIS_HEAL);

  f = fight({ cls: ['NANO_MANCER', 'CLOCKMAKER'] });
  play(f, card({ type: 'DEPLOYABLE', target: 'SELF', deployable: unit }));
  eq('Relojero: actúa al desplegarse', f.e().hp, 197);
  eq('Relojero: sin gastar turnos', f.s().deployables[0]?.turnsLeft, 2);
  turn(f); turn(f);
  eq('Relojero: y luego sus dos turnos', f.e().hp, 191);
  f = fight({ cls: ['NANO_MANCER', 'CLOCKMAKER'] });
  const before = f.s().energy;
  play(f, card({ type: 'DEPLOYABLE', target: 'SELF', energyCost: 1, deployable: unit }));
  eq('Relojero: el despliegue devuelve Energía', f.s().energy, before - 1 + WINDING_ENERGY);

  f = fight({ cls: ['VOID_STALKER', 'DROWNED'], enemies: [foe(), foe()] });
  play(f, card({ heal: -3 }));
  eq('Ahogado: Presión a todos', f.e(0).statuses.PRESSURE === FLOODED_LUNGS_PRESSURE && f.e(1).statuses.PRESSURE === FLOODED_LUNGS_PRESSURE, true);

  f = fight({ cls: ['VOID_STALKER', 'REOFFENDER'], enemies: [foe([attack('Golpe', 30)])], hp: 50 });
  turn(f);
  eq('Reincidente: se recompone', f.s().playerHp, 20 + PREVIOUS_DEATH.heal);
  eq('Reincidente: y se esconde', f.s().playerStatuses.CLOAK, PREVIOUS_DEATH.cloak);
  turn(f); turn(f);
  eq('Reincidente: una sola vez', f.s().result, 'DEFEAT');
});

group('segundo aliento', () => {
  const f = fight({ enemies: [foe([attack('Golpe', 50)])], hp: 30, reviveHp: 24 });
  turn(f);
  eq('te levantas', f.s().playerHp, 24);
  eq('queda anotado', f.s().revived, true);
  turn(f);
  eq('no hay otro', f.s().result, 'DEFEAT');
});

group('la previsión no esconde un golpe mortal ni olvida las bombas', () => {
  const f = fight({ enemies: [foe([attack('Golpe', 50)])], hp: 30, reviveHp: 24 });
  eq('anuncia el golpe entero', f.engine.getIntentPreviews()[0].hpLoss >= 30, true);
  const g = fight({ enemies: [foe([attack('Agua', 5, { statusType: 'PRESSURE', statusValue: 3 })])] });
  g.s().playerStatuses.PRESSURE = 8;
  g.s().energy = 1;
  eq('la energía sobrante evita la implosión', g.engine.getIntentPreviews()[0].hpLoss, 5);
  g.s().energy = 0;
  eq('sin ella, implosiona', g.engine.getIntentPreviews()[0].hpLoss, 5 + IMPLOSION_DAMAGE);
  turn(g);
  eq('y es lo que ocurre', g.s().playerHp, 80 - 5 - IMPLOSION_DAMAGE);
});

group('implantes de arranque', () => {
  const f = fight({ implants: ['BALLAST_TANK', 'POCKET_WATCH', 'SPARE_HOUR'] });
  eq('lastre', f.e().statuses.PRESSURE, 3);
  play(f, card({ shield: 2, target: 'SELF' })); play(f, card({ shield: 2, target: 'SELF' }));
  eq('reloj: solo la primera carta', f.s().echoes?.length, 1);
  const base = f.s().energy;
  turn(f); const second = f.s().energy; turn(f);
  eq('hora de repuesto en el turno 3', f.s().energy, second + 1);
  void base;
});

group('guardar a mitad de combate conserva las reglas nuevas', () => {
  const f = fight({ rules: { alarm: ALARM_EVERY, depth: 1 }, enemies: [foe([attack('Golpe', 9)])], reviveHp: 20 });
  play(f, card({ type: 'ATTACK', damage: 5, keywords: ['ECHO'] }));
  f.s().playerStatuses.PRESSURE = 4;
  const copy = fight({ snapshot: JSON.parse(JSON.stringify(f.engine.getSnapshot())) });
  for (const x of [f, copy]) for (let i = 0; i < ALARM_EVERY + 1; i++) turn(x);
  eq('mismo resultado', JSON.stringify(copy.s()), JSON.stringify(f.s()));
  const old = JSON.parse(JSON.stringify(f.engine.getSnapshot()));
  for (const k of ['rules', 'echoes', 'alarmMarks', 'reviveHp', 'hpAtTurnEnd', 'hpLostLastPhase']) delete old.state[k];
  const resumed = fight({ snapshot: old });
  turn(resumed); turn(resumed);
  eq('un guardado anterior a 4.0 sigue funcionando', resumed.s().isCombatOver, false);
});

group('el laboratorio equipa la partida', () => {
  const full = labBonuses(Object.fromEntries(META_UPGRADES_DATABASE.map(u => [u.id, u.maxLevel])));
  const none = labBonuses();
  const base = resolveClass('EXO_DREADNOUGHT');
  eq('sin laboratorio, la clase tal cual', JSON.stringify(equipClass(base, none)), JSON.stringify(base));
  const cls = equipClass(base, full);
  eq('HP', cls.maxHp, base.maxHp + full.HULL_REINFORCEMENT);
  eq('arma', cls.weapon.damage, (base.weapon.damage ?? 0) + full.WEAPON_OVERCLOCK);
  eq('mazo entero mejorado', startingDeck(base, full, 0).every(c => c.level === 1), true);
  eq('dos cartas con el primer nivel', startingDeck(base, labBonuses({ HONED_DECK: 1 }), 0).filter(c => c.level === 1).length, 2);
  const offers = openingOffers(5, base, full, ['FOSA']);
  eq('tres implantes y tres cartas', `${offers.implants.length}/${offers.cards.length}`, '3/3');
  eq('la misma semilla ofrece lo mismo', openingOffers(5, base, full, ['FOSA']).cards.map(c => c.baseId).join(), offers.cards.map(c => c.baseId).join());
  eq('nada sin laboratorio', openingOffers(5, base, none, []).cards.length, 0);
  eq('segundo aliento', lastBreathHp(full, 100), full.LAST_BREATH);
  const report = (over: object) => shardReport({ sectorId: 1, floor: 1, enemiesDefeated: 0, corruption: 0, victory: false, lab: none, ...over }).total;
  eq('morir enseguida da algo', report({}) > 0, true);
  eq('llegar más lejos da más', report({ sectorId: 2 }) > report({ floor: 6 }), true);
  eq('ganar da más que caer en el jefe', report({ sectorId: 3, floor: 6, victory: true }) > report({ sectorId: 3, floor: 6 }), true);
  eq('más dificultad, más esquirlas', report({ corruption: 3 }) > report({}), true);
});

group('la hostilidad de cada sector llega a sus enemigos y a su texto', () => {
  for (const id of ['s1_n_patrol', 's3_boss_choir', 's11_n_diver', 's22_boss_first']) for (const level of [0, 5]) {
    for (const e of instantiateEncounter(id, level, createRng(1), 0)) for (const intent of [e.intentSequence, ...(e.phases ?? []).map(p => p.intentSequence)].flat())
      if (intent.type === 'ATTACK') eq(`${id} ${intent.description}`, intent.description.includes(String(intent.value)), true);
  }
  eq('más nivel, más ataque', enemyFactors(12, 3).attack > enemyFactors(12, 0).attack, true);
});

group('los guardados aceptan los sectores nuevos y rechazan los inventados', () => {
  const save = (sectorId: number) => JSON.stringify({ version: 2, screen: 'SECTOR_MAP', classId: 'VOID_STALKER', selectedClass: resolveClass('VOID_STALKER', 'DROWNED'), seed: 1, sectorId, floor: 2, deck: [], playerHp: 5, playerMaxHp: 9, credits: 0, implants: [], talents: [], floorChoices: [], stats: {} });
  eq('sector 22 con subclase', parseRunSave(save(22)).selectedClass.subclass, 'DROWNED');
  let rejected = false;
  try { parseRunSave(save(4)); } catch { rejected = true; }
  eq('sector 4', rejected, true);
});

console.log(`\nExpansiones: ${passed} comprobaciones ok, ${failed} fallidas`);
process.exit(failed ? 1 : 0);
