// Cards of the two expansions. Same contract as cards.ts: the text is generated from these fields.
import type { Card, ExpansionId } from '../types/game';

type Spec = Omit<Card, 'id' | 'description' | 'level'>;
const of = (expansion: ExpansionId, specs: Array<Omit<Spec, 'expansion'>>): Spec[] => specs.map(s => ({ ...s, expansion }));

const FOSA = of('FOSA', [
  {
    baseId: 'HARPOON_SHOT', name: 'Arpón de Cable', energyCost: 1, energyType: 'KINETIC', type: 'ATTACK', rarity: 'COMMON', target: 'ENEMY',
    damage: 5, statusesApplied: [{ type: 'PRESSURE', value: 2 }],
    flavorText: 'No hace falta que sea profundo. Solo que no se suelte.', costInShop: 40
  },
  {
    baseId: 'DEPTH_CHARGE', name: 'Carga de Profundidad', energyCost: 2, energyType: 'KINETIC', type: 'ATTACK', rarity: 'UNCOMMON', target: 'ALL_ENEMIES',
    damage: 7, statusesApplied: [{ type: 'PRESSURE', value: 3 }],
    flavorText: 'El agua hace el trabajo. La carga solo le da permiso.', costInShop: 70
  },
  {
    baseId: 'CABLE_SNAP', name: 'Latigazo de Cable', energyCost: 1, energyType: 'KINETIC', type: 'ATTACK', rarity: 'UNCOMMON', target: 'ENEMY',
    damage: 4, hits: 2, conditionalBonus: { condition: 'TARGET_PRESSURED', bonusDamage: 3 },
    flavorText: 'Once kilómetros de acero trenzado, soltados de golpe.', costInShop: 60
  },
  {
    baseId: 'BALLAST_PLATING', name: 'Placas de Lastre', energyCost: 1, energyType: 'PLASMA', type: 'PROTOCOL', rarity: 'COMMON', target: 'SELF',
    shield: 9, vent: 2,
    flavorText: 'Pesan para que bajes. Aguantan para que vuelvas.', costInShop: 40
  },
  {
    baseId: 'BOILING_VENT', name: 'Fumarola', energyCost: 1, energyType: 'PLASMA', type: 'ATTACK', rarity: 'UNCOMMON', target: 'ENEMY',
    damage: 6, statusesApplied: [{ type: 'BURN', value: 3 }], vent: 2,
    flavorText: 'Cuatrocientos grados que nunca llegan a hervir.', costInShop: 60
  },
  {
    baseId: 'CRUSH_DEPTH', name: 'Cota de Colapso', energyCost: 1, energyType: 'PLASMA', type: 'ATTACK', rarity: 'RARE', target: 'ENEMY',
    damage: 5, customEffectId: 'IMPLODE',
    flavorText: 'Todo casco tiene un número. Este es el suyo.', costInShop: 95
  },
  {
    baseId: 'SPORE_BLADDER', name: 'Vejiga de Esporas', energyCost: 1, energyType: 'CYBER', type: 'PROTOCOL', rarity: 'COMMON', target: 'ENEMY',
    statusesApplied: [{ type: 'PRESSURE', value: 3 }, { type: 'CORROSION', value: 2 }],
    flavorText: 'Se hincha con lo que respira el huésped.', costInShop: 45
  },
  {
    baseId: 'BATHYAL_BUOY', name: 'Boya Batial', energyCost: 2, energyType: 'CYBER', type: 'DEPLOYABLE', rarity: 'RARE', target: 'SELF',
    deployable: { name: 'Boya Batial', icon: 'Anchor', turns: 3, shieldPerTurn: 4, targetStatusPerTurn: { type: 'PRESSURE', value: 2 } },
    flavorText: 'Emite una luz para que sepan dónde estás. No dice quiénes.', costInShop: 95
  },
  {
    baseId: 'SONAR_PING', name: 'Pulso de Sonar', energyCost: 0, energyType: 'CYBER', type: 'PROTOCOL', rarity: 'UNCOMMON', target: 'ENEMY',
    statusesApplied: [{ type: 'VULNERABLE', value: 1 }, { type: 'PRESSURE', value: 1 }],
    flavorText: 'Un golpe. Silencio. Dos golpes de vuelta.', costInShop: 55
  },
  {
    baseId: 'DROWNING_GRASP', name: 'Abrazo de Ahogado', energyCost: 1, energyType: 'VOID', type: 'ATTACK', rarity: 'UNCOMMON', target: 'ENEMY',
    damage: 7, keywords: ['SIPHON'], statusesApplied: [{ type: 'PRESSURE', value: 2 }],
    flavorText: 'Quien se ahoga no quiere hacerte daño. Solo quiere subir.', costInShop: 60
  },
  {
    baseId: 'BLACK_TIDE', name: 'Marea Negra', energyCost: 2, energyType: 'VOID', type: 'PROTOCOL', rarity: 'RARE', target: 'ALL_ENEMIES',
    statusesApplied: [{ type: 'PRESSURE', value: 5 }], heal: -4,
    flavorText: 'Sube por el cable, despacio, contra toda lógica.', costInShop: 100
  },
  {
    baseId: 'YIELD_TO_DEPTH', name: 'Ceder a la Hondura', energyCost: 1, energyType: 'VOID', type: 'PROTOCOL', rarity: 'RARE', target: 'ENEMY',
    shield: 6, customEffectId: 'TRANSFER_PRESSURE',
    flavorText: 'Deja de empujar. Que empuje otro.', costInShop: 95
  },
  {
    baseId: 'DECOMPRESSION', name: 'Descompresión', energyCost: 0, energyType: 'NEUTRAL', type: 'PROTOCOL', rarity: 'COMMON', target: 'SELF',
    vent: 3, drawCards: 1,
    flavorText: 'Contar hasta trescientos. Volver a contar.', costInShop: 40
  },
  {
    baseId: 'EMERGENCY_ASCENT', name: 'Ascenso de Emergencia', energyCost: 1, energyType: 'NEUTRAL', type: 'PROTOCOL', rarity: 'UNCOMMON', target: 'SELF',
    vent: 6, heal: 7, keywords: ['PURGE'],
    flavorText: 'Prohibido por el manual. Subrayado por todos.', costInShop: 65
  },
  {
    baseId: 'MALWARE_WATER', name: 'Agua en el Casco', energyCost: 0, energyType: 'NEUTRAL', type: 'MALWARE', rarity: 'COMMON', target: 'SELF',
    selfStatusesApplied: [{ type: 'PRESSURE', value: 2 }],
    flavorText: 'Te llega por los tobillos. No recuerdas cuándo empezó.'
  }
]);

const BUCLE = of('BUCLE', [
  {
    baseId: 'DEJA_VU_SHOT', name: 'Disparo Repetido', energyCost: 1, energyType: 'KINETIC', type: 'ATTACK', rarity: 'COMMON', target: 'ENEMY',
    damage: 5, keywords: ['ECHO'],
    flavorText: 'Una bala. Dos informes de balística.', costInShop: 45
  },
  {
    baseId: 'HEAD_START', name: 'Ventaja', energyCost: 1, energyType: 'KINETIC', type: 'ATTACK', rarity: 'COMMON', target: 'ENEMY',
    damage: 7, conditionalBonus: { condition: 'FIRST_CARD', bonusDamage: 5 },
    flavorText: 'Sabes por qué puerta van a entrar. Ya entraron ayer.', costInShop: 40
  },
  {
    baseId: 'LAST_SECOND', name: 'Último Segundo', energyCost: 2, energyType: 'KINETIC', type: 'ATTACK', rarity: 'RARE', target: 'ENEMY',
    damage: 11, keywords: ['EXECUTE', 'ECHO'],
    flavorText: 'Siempre queda uno. Es siempre el mismo.', costInShop: 100
  },
  {
    baseId: 'YESTERDAY_SHIELD', name: 'Escudo de Ayer', energyCost: 1, energyType: 'PLASMA', type: 'PROTOCOL', rarity: 'COMMON', target: 'SELF',
    shield: 6, keywords: ['ECHO'],
    flavorText: 'Las abolladuras son de mañana.', costInShop: 45
  },
  {
    baseId: 'STANDING_ORDER', name: 'Orden Permanente', energyCost: 2, energyType: 'PLASMA', type: 'PROTOCOL', rarity: 'UNCOMMON', target: 'SELF',
    shield: 9, selfStatusesApplied: [{ type: 'OVERCLOCK', value: 3 }], keywords: ['ECHO'],
    flavorText: 'Firmada, sellada y cumplida cada noche desde hace nueve años.', costInShop: 70
  },
  {
    baseId: 'LOOPED_FIRE', name: 'Fuego en Bucle', energyCost: 2, energyType: 'PLASMA', type: 'ATTACK', rarity: 'UNCOMMON', target: 'ALL_ENEMIES',
    damage: 5, statusesApplied: [{ type: 'BURN', value: 2 }], keywords: ['ECHO'],
    flavorText: 'El incendio empezó aquí. Y aquí. Y aquí.', costInShop: 70
  },
  {
    baseId: 'SCHEDULED_TASK', name: 'Tarea Programada', energyCost: 1, energyType: 'CYBER', type: 'PROTOCOL', rarity: 'COMMON', target: 'ENEMY',
    statusesApplied: [{ type: 'CORROSION', value: 3 }], keywords: ['ECHO'],
    flavorText: 'Se ejecuta a las 03:14. Nadie recuerda quién la creó.', costInShop: 45
  },
  {
    baseId: 'CLOCKWORK_DRONE', name: 'Dron de Cuerda', energyCost: 2, energyType: 'CYBER', type: 'DEPLOYABLE', rarity: 'RARE', target: 'SELF',
    deployable: { name: 'Dron de Cuerda', icon: 'Timer', turns: 4, damagePerTurn: 5, shieldPerTurn: 3 },
    flavorText: 'Sin batería. Alguien le da cuerda por la noche.', costInShop: 100
  },
  {
    baseId: 'ROLLBACK', name: 'Restauración', energyCost: 1, energyType: 'CYBER', type: 'PROTOCOL', rarity: 'UNCOMMON', target: 'SELF',
    shield: 5, customEffectId: 'REWIND',
    flavorText: 'Punto de restauración encontrado: hace un instante.', costInShop: 65
  },
  {
    baseId: 'WOUND_TO_COME', name: 'Herida por Venir', energyCost: 1, energyType: 'VOID', type: 'ATTACK', rarity: 'UNCOMMON', target: 'ENEMY',
    damage: 6, keywords: ['PIERCE', 'ECHO'], heal: -2,
    flavorText: 'Primero la cicatriz. Luego el corte.', costInShop: 60
  },
  {
    baseId: 'DEBT_TO_TOMORROW', name: 'Deuda con Mañana', energyCost: 0, energyType: 'VOID', type: 'PROTOCOL', rarity: 'RARE', target: 'SELF',
    energyGain: 2, drawCards: 1, heal: -4, keywords: ['PURGE'],
    flavorText: 'Mañana no va a venir a cobrarla. Nunca viene.', costInShop: 90
  },
  {
    baseId: 'STOLEN_HOUR', name: 'Hora Robada', energyCost: 2, energyType: 'VOID', type: 'PROTOCOL', rarity: 'RARE', target: 'ENEMY',
    statusesApplied: [{ type: 'STUN', value: 1 }, { type: 'WEAK', value: 2 }], keywords: ['PURGE'],
    flavorText: 'Entre las dos y las tres de la madrugada falta algo.', costInShop: 105
  },
  {
    baseId: 'RECALL', name: 'Rellamada', energyCost: 1, energyType: 'NEUTRAL', type: 'PROTOCOL', rarity: 'UNCOMMON', target: 'SELF',
    shield: 5, customEffectId: 'RECALL',
    flavorText: 'Marca el último número. Contesta tu voz.', costInShop: 60
  },
  {
    baseId: 'REHEARSAL', name: 'Ensayo General', energyCost: 0, energyType: 'NEUTRAL', type: 'PROTOCOL', rarity: 'UNCOMMON', target: 'SELF',
    drawCards: 1, keywords: ['ECHO', 'PURGE'],
    flavorText: 'Esta vez te sabes el texto. Ellos también.', costInShop: 55
  },
  {
    baseId: 'MALWARE_DEJA_VU', name: 'Déjà Vu', energyCost: 0, energyType: 'NEUTRAL', type: 'MALWARE', rarity: 'COMMON', target: 'SELF',
    heal: -1, selfStatusesApplied: [{ type: 'VULNERABLE', value: 1 }],
    flavorText: 'Esto ya lo has leído.'
  }
]);

export const EXPANSION_CARDS: Spec[] = [...FOSA, ...BUCLE];
