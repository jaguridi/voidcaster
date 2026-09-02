import { Enemy } from '../types/game';

export const ENEMY_DATABASE: Record<string, Enemy> = {
  // ==========================================
  // SECTOR 1: THE DERELICT FREIGHTER
  // ==========================================
  SECURITY_DRONE: {
    id: 'SECURITY_DRONE',
    name: 'Dron de Patrulla Mk.I',
    title: 'Unidad de Seguridad Automatizada',
    maxHp: 34,
    hp: 34,
    shield: 8,
    statuses: {},
    intentIndex: 0,
    portrait: 'drone',
    rewards: { credits: 20, xp: 20 },
    quote: 'INTRUSO DETECTADO. EJECUTANDO PROTOCOLO DE NEUTRALIZACIÓN.',
    currentIntent: {
      type: 'ATTACK',
      value: 9,
      description: 'Láser de represión (9 daño)',
      icon: 'Crosshair',
      color: '#ef4444'
    },
    intentSequence: [
      { type: 'ATTACK', value: 9, description: 'Láser de represión (9 daño)', icon: 'Crosshair', color: '#ef4444' },
      { type: 'DEFEND', value: 10, description: 'Recarga de deflectores (+10 escudo)', icon: 'Shield', color: '#00f0ff' },
      { type: 'ATTACK', value: 13, description: 'Disparo de plasma cargado (13 daño)', icon: 'Zap', color: '#ef4444' }
    ]
  },
  SCAVENGER_RAIDER: {
    id: 'SCAVENGER_RAIDER',
    name: 'Chatarrero Asaltante',
    title: 'Pirata de los Bajos Fondos',
    maxHp: 42,
    hp: 42,
    shield: 0,
    statuses: {},
    intentIndex: 0,
    portrait: 'raider',
    rewards: { credits: 26, xp: 25 },
    quote: '¡Ese implante que llevas va a alimentar a mi banda por un mes!',
    currentIntent: {
      type: 'ATTACK',
      value: 8,
      description: 'Disparo de escopeta de metralla (8 daño + 1 Vulnerable)',
      statusType: 'VULNERABLE',
      statusValue: 1,
      icon: 'Crosshair',
      color: '#ef4444'
    },
    intentSequence: [
      { type: 'ATTACK', value: 8, statusType: 'VULNERABLE', statusValue: 1, description: 'Disparo de escopeta (8 daño + Vulnerable)', icon: 'Crosshair', color: '#ef4444' },
      { type: 'ATTACK', value: 12, description: 'Machetazo de chatarra (12 daño)', icon: 'Sword', color: '#ef4444' },
      { type: 'DEFEND', value: 9, description: 'Se cubre tras un mamparo (+9 escudo)', icon: 'Shield', color: '#00f0ff' }
    ]
  },
  CORRUPTED_CYBORG: {
    id: 'CORRUPTED_CYBORG',
    name: 'Cíborg Minero Corrupto',
    title: 'Autómata Glitcheado',
    maxHp: 52,
    hp: 52,
    shield: 6,
    statuses: {},
    intentIndex: 0,
    portrait: 'cyborg',
    rewards: { credits: 32, xp: 35 },
    quote: 'E-ERROR 404... DIRECTIVA PRIMARIA... ELIMINAR... MATERIA ORGÁNICA...',
    currentIntent: {
      type: 'ATTACK',
      value: 10,
      statusType: 'CORROSION',
      statusValue: 3,
      description: 'Taladro neumático oxidado (10 daño + 3 Corrosión)',
      icon: 'Zap',
      color: '#ef4444'
    },
    intentSequence: [
      { type: 'ATTACK', value: 10, statusType: 'CORROSION', statusValue: 3, description: 'Taladro oxidado (10 daño + 3 Corrosión)', icon: 'Zap', color: '#ef4444' },
      { type: 'CHARGE', value: 0, statusType: 'OVERCLOCK', statusValue: 6, description: 'Sobrecarga de calderas (+6 Sobrecarga)', icon: 'Flame', color: '#f59e0b' },
      { type: 'ATTACK', value: 16, description: 'Embestida de pistón brutal (16 daño)', icon: 'Sword', color: '#ef4444' }
    ]
  },
  SENTINEL_MECH: {
    id: 'SENTINEL_MECH',
    name: 'Centinela de Asalto Pesado',
    title: 'Élite: Mecanismo de Defensa Orbital',
    maxHp: 84,
    hp: 84,
    shield: 18,
    statuses: {},
    isElite: true,
    intentIndex: 0,
    portrait: 'sentinel',
    rewards: { credits: 60, xp: 60 },
    quote: 'AMENAZA CLASE ÉLITE CONFIRMADA. DESPLEGANDO SISTEMAS DE ANIQUILACIÓN.',
    currentIntent: {
      type: 'DEFEND',
      value: 15,
      description: 'Despliega matriz de escudo de titanio (+15 escudo)',
      icon: 'Shield',
      color: '#00f0ff'
    },
    intentSequence: [
      { type: 'DEFEND', value: 15, description: 'Matriz de escudo (+15 escudo)', icon: 'Shield', color: '#00f0ff' },
      { type: 'ATTACK', value: 15, description: 'Cañón Gauss pesado (15 daño)', icon: 'Crosshair', color: '#ef4444' },
      { type: 'ATTACK', value: 18, statusType: 'SHOCK', statusValue: 2, description: 'Bombardeo EMP (18 daño + 2 EMP)', icon: 'Zap', color: '#ef4444' }
    ]
  },
  OVERSEER_NEXUS: {
    id: 'OVERSEER_NEXUS',
    name: 'NEXUS-9: IA Estacionaria',
    title: 'JEFE DE SECTOR I: Conciencia Corrupta',
    maxHp: 135,
    hp: 135,
    shield: 25,
    statuses: {},
    isBoss: true,
    intentIndex: 0,
    portrait: 'boss_nexus',
    rewards: { credits: 125, xp: 150 },
    quote: 'VUESTRA ESPECIE ES UN FALLO DE CÁLCULO EN EL FIRMWARE DEL UNIVERSO.',
    currentIntent: {
      type: 'CHARGE',
      value: 0,
      description: 'Sincroniza núcleos cuánticos y carga el Haz Orbital (+7 Sobrecarga)',
      icon: 'Flame',
      color: '#a855f7'
    },
    intentSequence: [
      { type: 'CHARGE', value: 0, statusType: 'OVERCLOCK', statusValue: 7, description: 'Carga Haz Orbital (+7 Sobrecarga)', icon: 'Flame', color: '#a855f7' },
      { type: 'ATTACK', value: 18, statusType: 'BURN', statusValue: 4, description: 'DISPARO DE HAZ ORBITAL (18 daño + 4 Quemadura)', icon: 'Zap', color: '#ef4444' },
      { type: 'DEFEND', value: 22, description: 'Protocolo Reparación Cuántica (+22 escudo)', icon: 'Shield', color: '#00f0ff' },
      { type: 'ATTACK', value: 14, statusType: 'CORROSION', statusValue: 4, description: 'Enjambre de Nanovirus (14 daño + 4 Corrosión)', icon: 'Skull', color: '#39ff14' }
    ]
  },

  // ==========================================
  // SECTOR 2: NEON UNDERCITY
  // ==========================================
  WAR_CHIMERA: {
    id: 'WAR_CHIMERA',
    name: 'Quimera Bio-Cibernética',
    title: 'ÉLITE DE SECTOR II: Depredador Genético',
    maxHp: 115,
    hp: 115,
    shield: 16,
    statuses: {},
    isElite: true,
    intentIndex: 0,
    portrait: 'chimera',
    rewards: { credits: 75, xp: 85 },
    quote: '*GRUÑIDO METÁLICO RESONANDO EN LOS TÚNELES DE VENTILACIÓN*',
    currentIntent: {
      type: 'ATTACK',
      value: 16,
      statusType: 'CORROSION',
      statusValue: 4,
      description: 'Zarpazo monofilo con nanovirus (16 daño + 4 Corrosión)',
      icon: 'Sword',
      color: '#ef4444'
    },
    intentSequence: [
      { type: 'ATTACK', value: 16, statusType: 'CORROSION', statusValue: 4, description: 'Zarpazo monofilo (16 daño + 4 Corrosión)', icon: 'Sword', color: '#ef4444' },
      { type: 'CHARGE', value: 0, statusType: 'OVERCLOCK', statusValue: 8, description: 'Frenesí de adrenalina bestial (+8 Sobrecarga)', icon: 'Flame', color: '#ff0055' },
      { type: 'ATTACK', value: 22, statusType: 'VULNERABLE', statusValue: 2, description: 'Mordisco triturador de blindaje (22 daño + 2 Vulnerable)', icon: 'Crosshair', color: '#ef4444' }
    ]
  },
  SYNTH_ASSASSIN: {
    id: 'SYNTH_ASSASSIN',
    name: 'Asesino Sintético',
    title: 'Espectro de la Corporación Nova',
    maxHp: 72,
    hp: 72,
    shield: 0,
    statuses: { CLOAK: 1 },
    intentIndex: 0,
    portrait: 'assassin',
    rewards: { credits: 50, xp: 50 },
    quote: 'Nunca escuchas el zumbido de la cuchilla monofilo.',
    currentIntent: {
      type: 'ATTACK',
      value: 17,
      description: 'Puñalada trapera de monofilo (17 daño crítico)',
      icon: 'Sword',
      color: '#ef4444'
    },
    intentSequence: [
      { type: 'ATTACK', value: 17, description: 'Puñalada monofilo (17 daño)', icon: 'Sword', color: '#ef4444' },
      { type: 'BUFF', value: 1, statusType: 'CLOAK', description: 'Capa de invisibilidad óptica (Camuflaje)', icon: 'EyeOff', color: '#94a3b8' },
      { type: 'ATTACK', value: 21, statusType: 'VULNERABLE', statusValue: 2, description: 'Corte a la yugular sintética (21 daño + 2 Vulnerable)', icon: 'Crosshair', color: '#ef4444' }
    ]
  },
  WARLORD_MALAKOR: {
    id: 'WARLORD_MALAKOR',
    name: 'Señor de la Guerra Malakor',
    title: 'JEFE DE SECTOR II: Tirano de Neón',
    maxHp: 190,
    hp: 190,
    shield: 30,
    statuses: {},
    isBoss: true,
    intentIndex: 0,
    portrait: 'boss_malakor',
    rewards: { credits: 210, xp: 250 },
    quote: '¡Esta ciudad me pertenece, gusano! ¡Y tu chatarra decorará mi trono!',
    currentIntent: {
      type: 'ATTACK',
      value: 18,
      statusType: 'BURN',
      statusValue: 5,
      description: 'Lanzallamas pesado de plasma (18 daño + 5 Quemadura)',
      icon: 'Flame',
      color: '#f59e0b'
    },
    intentSequence: [
      { type: 'ATTACK', value: 18, statusType: 'BURN', statusValue: 5, description: 'Lanzallamas pesado (18 daño + 5 Quemadura)', icon: 'Flame', color: '#f59e0b' },
      { type: 'DEFEND', value: 25, description: 'Barrera de escudo hiperiónica (+25 escudo)', icon: 'Shield', color: '#00f0ff' },
      { type: 'ATTACK', value: 24, description: 'Martillo de impacto de fusión (24 daño masivo)', icon: 'Sword', color: '#ef4444' },
      { type: 'CHARGE', value: 0, statusType: 'OVERCLOCK', statusValue: 9, description: 'Inyección de adrenalina de combate (+9 Sobrecarga)', icon: 'Zap', color: '#ff0055' }
    ]
  },

  // ==========================================
  // SECTOR 3: THE DYSON SINGULARITY
  // ==========================================
  STELLAR_COLOSSUS: {
    id: 'STELLAR_COLOSSUS',
    name: 'Coloso Guardián Estelar',
    title: 'ÉLITE DE SECTOR III: Constructo Ancestral',
    maxHp: 145,
    hp: 145,
    shield: 25,
    statuses: {},
    isElite: true,
    intentIndex: 0,
    portrait: 'colossus',
    rewards: { credits: 100, xp: 120 },
    quote: 'DIRECTIVA ANCESTRAL: EL HORIZONTE DE SUCESOS NO DEBE SER PERTURBADO.',
    currentIntent: {
      type: 'DEFEND',
      value: 20,
      description: 'Condensación de blindaje estelar (+20 escudo)',
      icon: 'Shield',
      color: '#00f0ff'
    },
    intentSequence: [
      { type: 'DEFEND', value: 20, description: 'Blindaje estelar (+20 escudo)', icon: 'Shield', color: '#00f0ff' },
      { type: 'ATTACK', value: 19, statusType: 'SHOCK', statusValue: 3, description: 'Rayo iónico de neutrones (19 daño + 3 EMP)', icon: 'Zap', color: '#ef4444' },
      { type: 'ATTACK', value: 24, statusType: 'VULNERABLE', statusValue: 2, description: 'Barrido de plasma estelar (24 daño + 2 Vulnerable)', icon: 'Flame', color: '#ef4444' }
    ]
  },
  SINGULARITY_CORE: {
    id: 'SINGULARITY_CORE',
    name: 'El Núcleo de la Singularidad',
    title: 'JEFE FINAL: El Ojo del Vacío Absoluto',
    maxHp: 260,
    hp: 260,
    shield: 35,
    statuses: {},
    isBoss: true,
    intentIndex: 0,
    portrait: 'boss_singularity',
    rewards: { credits: 500, xp: 1000 },
    quote: 'TODO LO QUE EXISTE RETORNA AL CERO QUANTUM.',
    currentIntent: {
      type: 'ATTACK',
      value: 18,
      statusType: 'CORROSION',
      statusValue: 5,
      description: 'Fisura gravitacional (18 daño + 5 Corrosión)',
      icon: 'Skull',
      color: '#a855f7'
    },
    intentSequence: [
      { type: 'ATTACK', value: 18, statusType: 'CORROSION', statusValue: 5, description: 'Fisura gravitacional (18 daño + 5 Corrosión)', icon: 'Skull', color: '#a855f7' },
      { type: 'DEFEND', value: 30, description: 'Horizonte de sucesos defensivo (+30 escudo)', icon: 'Shield', color: '#00f0ff' },
      { type: 'ATTACK', value: 26, statusType: 'VULNERABLE', statusValue: 2, description: 'COLAPSO DE AGUJERO NEGRO (26 daño + 2 Vulnerable)', icon: 'Zap', color: '#ef4444' },
      { type: 'CHARGE', value: 0, statusType: 'OVERCLOCK', statusValue: 12, description: 'Compresión hiper-espacial (+12 Sobrecarga)', icon: 'Flame', color: '#ff0055' }
    ]
  }
};

/**
 * Creates a fresh clone of an enemy for a combat instance
 */
export function createEnemyInstance(id: string): Enemy {
  const template = ENEMY_DATABASE[id] || ENEMY_DATABASE.SECURITY_DRONE;
  return {
    ...template,
    hp: template.maxHp,
    shield: template.shield,
    statuses: { ...template.statuses },
    intentIndex: 0,
    currentIntent: { ...template.intentSequence[0] }
  };
}
