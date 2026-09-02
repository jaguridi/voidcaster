import { Enemy } from '../types/game';

export const ENEMY_DATABASE: Record<string, Enemy> = {
  // ==========================================
  // SECTOR 1: THE DERELICT FREIGHTER
  // ==========================================
  SECURITY_DRONE: {
    id: 'SECURITY_DRONE',
    name: 'Dron de Patrulla Mk.I',
    title: 'Unidad de Seguridad Automatizada',
    maxHp: 28,
    hp: 28,
    shield: 6,
    statuses: {},
    intentIndex: 0,
    portrait: 'drone',
    rewards: { credits: 18, xp: 20 },
    quote: 'INTRUSO DETECTADO. EJECUTANDO PROTOCOLO DE NEUTRALIZACIÓN.',
    currentIntent: {
      type: 'ATTACK',
      value: 7,
      description: 'Láser de represión (7 daño)',
      icon: 'Crosshair',
      color: '#ef4444'
    },
    intentSequence: [
      { type: 'ATTACK', value: 7, description: 'Láser de represión (7 daño)', icon: 'Crosshair', color: '#ef4444' },
      { type: 'DEFEND', value: 8, description: 'Recarga de deflectores (+8 escudo)', icon: 'Shield', color: '#00f0ff' },
      { type: 'ATTACK', value: 10, description: 'Disparo de plasma cargado (10 daño)', icon: 'Zap', color: '#ef4444' }
    ]
  },
  SCAVENGER_RAIDER: {
    id: 'SCAVENGER_RAIDER',
    name: 'Chatarrero Asaltante',
    title: 'Pirata de los Bajos Fondos',
    maxHp: 36,
    hp: 36,
    shield: 0,
    statuses: {},
    intentIndex: 0,
    portrait: 'raider',
    rewards: { credits: 24, xp: 25 },
    quote: '¡Ese implante que llevas va a alimentar a mi banda por un mes!',
    currentIntent: {
      type: 'ATTACK',
      value: 6,
      description: 'Disparo de escopeta de metralla (6 daño + 1 Vulnerable)',
      statusType: 'VULNERABLE',
      statusValue: 1,
      icon: 'Crosshair',
      color: '#ef4444'
    },
    intentSequence: [
      { type: 'ATTACK', value: 6, statusType: 'VULNERABLE', statusValue: 1, description: 'Disparo de escopeta (6 daño + Vulnerable)', icon: 'Crosshair', color: '#ef4444' },
      { type: 'ATTACK', value: 9, description: 'Machetazo de chatarra (9 daño)', icon: 'Sword', color: '#ef4444' },
      { type: 'DEFEND', value: 7, description: 'Se cubre tras un mamparo (+7 escudo)', icon: 'Shield', color: '#00f0ff' }
    ]
  },
  CORRUPTED_CYBORG: {
    id: 'CORRUPTED_CYBORG',
    name: 'Cíborg Minero Corrupto',
    title: 'Autómata Glitcheado',
    maxHp: 44,
    hp: 44,
    shield: 4,
    statuses: {},
    intentIndex: 0,
    portrait: 'cyborg',
    rewards: { credits: 30, xp: 35 },
    quote: 'E-ERROR 404... DIRECTIVA PRIMARIA... ELIMINAR... MATERIA ORGÁNICA...',
    currentIntent: {
      type: 'ATTACK',
      value: 8,
      statusType: 'CORROSION',
      statusValue: 3,
      description: 'Taladro neumático oxidado (8 daño + 3 Corrosión)',
      icon: 'Zap',
      color: '#ef4444'
    },
    intentSequence: [
      { type: 'ATTACK', value: 8, statusType: 'CORROSION', statusValue: 3, description: 'Taladro oxidado (8 daño + 3 Corrosión)', icon: 'Zap', color: '#ef4444' },
      { type: 'CHARGE', value: 0, statusType: 'OVERCLOCK', statusValue: 5, description: 'Sobrecarga de calderas (+5 Sobrecarga)', icon: 'Flame', color: '#f59e0b' },
      { type: 'ATTACK', value: 14, description: 'Embestida de pistón brutal (14 daño)', icon: 'Sword', color: '#ef4444' }
    ]
  },
  SENTINEL_MECH: {
    id: 'SENTINEL_MECH',
    name: 'Centinela de Asalto Pesado',
    title: 'Élite: Mecanismo de Defensa Orbital',
    maxHp: 68,
    hp: 68,
    shield: 16,
    statuses: {},
    isElite: true,
    intentIndex: 0,
    portrait: 'sentinel',
    rewards: { credits: 55, xp: 60 },
    quote: 'AMENAZA CLASE ÉLITE CONFIRMADA. DESPLEGANDO SISTEMAS DE ANIQUILACIÓN.',
    currentIntent: {
      type: 'DEFEND',
      value: 12,
      description: 'Despliega matriz de escudo de titanio (+12 escudo)',
      icon: 'Shield',
      color: '#00f0ff'
    },
    intentSequence: [
      { type: 'DEFEND', value: 12, description: 'Matriz de escudo (+12 escudo)', icon: 'Shield', color: '#00f0ff' },
      { type: 'ATTACK', value: 12, description: 'Cañón Gauss pesado (12 daño)', icon: 'Crosshair', color: '#ef4444' },
      { type: 'ATTACK', value: 16, statusType: 'SHOCK', statusValue: 2, description: 'Bombardeo EMP (16 daño + 2 EMP)', icon: 'Zap', color: '#ef4444' }
    ]
  },
  OVERSEER_NEXUS: {
    id: 'OVERSEER_NEXUS',
    name: 'NEXUS-9: IA Estacionaria',
    title: 'JEFE DE SECTOR I: Conciencia Corrupta',
    maxHp: 105,
    hp: 105,
    shield: 20,
    statuses: {},
    isBoss: true,
    intentIndex: 0,
    portrait: 'boss_nexus',
    rewards: { credits: 120, xp: 150 },
    quote: 'VUESTRA ESPECIE ES UN FALLO DE CÁLCULO EN EL FIRMWARE DEL UNIVERSO.',
    currentIntent: {
      type: 'CHARGE',
      value: 0,
      description: 'Sincroniza núcleos cuánticos y carga el Haz Orbital (+6 Sobrecarga)',
      icon: 'Flame',
      color: '#a855f7'
    },
    intentSequence: [
      { type: 'CHARGE', value: 0, statusType: 'OVERCLOCK', statusValue: 6, description: 'Carga Haz Orbital (+6 Sobrecarga)', icon: 'Flame', color: '#a855f7' },
      { type: 'ATTACK', value: 16, statusType: 'BURN', statusValue: 3, description: 'DISPARO DE HAZ ORBITAL (16 daño + 3 Quemadura)', icon: 'Zap', color: '#ef4444' },
      { type: 'DEFEND', value: 18, description: 'Protocolo Reparación Cuántica (+18 escudo)', icon: 'Shield', color: '#00f0ff' },
      { type: 'ATTACK', value: 12, statusType: 'CORROSION', statusValue: 3, description: 'Enjambre de Nanovirus (12 daño + 3 Corrosión)', icon: 'Skull', color: '#39ff14' }
    ]
  },

  // ==========================================
  // SECTOR 2: NEON UNDERCITY
  // ==========================================
  WAR_CHIMERA: {
    id: 'WAR_CHIMERA',
    name: 'Quimera Bio-Cibernética',
    title: 'ÉLITE DE SECTOR II: Depredador Genético',
    maxHp: 88,
    hp: 88,
    shield: 12,
    statuses: {},
    isElite: true,
    intentIndex: 0,
    portrait: 'chimera',
    rewards: { credits: 70, xp: 85 },
    quote: '*GRUÑIDO METÁLICO RESONANDO EN LOS TÚNELES DE VENTILACIÓN*',
    currentIntent: {
      type: 'ATTACK',
      value: 14,
      statusType: 'CORROSION',
      statusValue: 3,
      description: 'Zarpazo monofilo con nanovirus (14 daño + 3 Corrosión)',
      icon: 'Sword',
      color: '#ef4444'
    },
    intentSequence: [
      { type: 'ATTACK', value: 14, statusType: 'CORROSION', statusValue: 3, description: 'Zarpazo monofilo (14 daño + 3 Corrosión)', icon: 'Sword', color: '#ef4444' },
      { type: 'CHARGE', value: 0, statusType: 'OVERCLOCK', statusValue: 7, description: 'Frenesí de adrenalina bestial (+7 Sobrecarga)', icon: 'Flame', color: '#ff0055' },
      { type: 'ATTACK', value: 20, statusType: 'VULNERABLE', statusValue: 2, description: 'Mordisco triturador de blindaje (20 daño + 2 Vulnerable)', icon: 'Crosshair', color: '#ef4444' }
    ]
  },
  SYNTH_ASSASSIN: {
    id: 'SYNTH_ASSASSIN',
    name: 'Asesino Sintético',
    title: 'Espectro de la Corporación Nova',
    maxHp: 58,
    hp: 58,
    shield: 0,
    statuses: { CLOAK: 1 },
    intentIndex: 0,
    portrait: 'assassin',
    rewards: { credits: 45, xp: 50 },
    quote: 'Nunca escuchas el zumbido de la cuchilla monofilo.',
    currentIntent: {
      type: 'ATTACK',
      value: 15,
      description: 'Puñalada trapera de monofilo (15 daño crítico)',
      icon: 'Sword',
      color: '#ef4444'
    },
    intentSequence: [
      { type: 'ATTACK', value: 15, description: 'Puñalada monofilo (15 daño)', icon: 'Sword', color: '#ef4444' },
      { type: 'BUFF', value: 1, statusType: 'CLOAK', description: 'Capa de invisibilidad óptica (Camuflaje)', icon: 'EyeOff', color: '#94a3b8' },
      { type: 'ATTACK', value: 18, statusType: 'VULNERABLE', statusValue: 2, description: 'Corte a la yugular sintética (18 daño + 2 Vulnerable)', icon: 'Crosshair', color: '#ef4444' }
    ]
  },
  WARLORD_MALAKOR: {
    id: 'WARLORD_MALAKOR',
    name: 'Señor de la Guerra Malakor',
    title: 'JEFE DE SECTOR II: Tirano de Neón',
    maxHp: 150,
    hp: 150,
    shield: 25,
    statuses: {},
    isBoss: true,
    intentIndex: 0,
    portrait: 'boss_malakor',
    rewards: { credits: 200, xp: 250 },
    quote: '¡Esta ciudad me pertenece, gusano! ¡Y tu chatarra decorará mi trono!',
    currentIntent: {
      type: 'ATTACK',
      value: 15,
      statusType: 'BURN',
      statusValue: 4,
      description: 'Lanzallamas pesado de plasma (15 daño + 4 Quemadura)',
      icon: 'Flame',
      color: '#f59e0b'
    },
    intentSequence: [
      { type: 'ATTACK', value: 15, statusType: 'BURN', statusValue: 4, description: 'Lanzallamas pesado (15 daño + 4 Quemadura)', icon: 'Flame', color: '#f59e0b' },
      { type: 'DEFEND', value: 20, description: 'Barrera de escudo hiperiónica (+20 escudo)', icon: 'Shield', color: '#00f0ff' },
      { type: 'ATTACK', value: 20, description: 'Martillo de impacto de fusión (20 daño masivo)', icon: 'Sword', color: '#ef4444' },
      { type: 'CHARGE', value: 0, statusType: 'OVERCLOCK', statusValue: 7, description: 'Inyección de adrenalina de combate (+7 Sobrecarga)', icon: 'Zap', color: '#ff0055' }
    ]
  },

  // ==========================================
  // SECTOR 3: THE DYSON SINGULARITY
  // ==========================================
  STELLAR_COLOSSUS: {
    id: 'STELLAR_COLOSSUS',
    name: 'Coloso Guardián Estelar',
    title: 'ÉLITE DE SECTOR III: Constructo Ancestral',
    maxHp: 110,
    hp: 110,
    shield: 20,
    statuses: {},
    isElite: true,
    intentIndex: 0,
    portrait: 'colossus',
    rewards: { credits: 90, xp: 120 },
    quote: 'DIRECTIVA ANCESTRAL: EL HORIZONTE DE SUCESOS NO DEBE SER PERTURBADO.',
    currentIntent: {
      type: 'DEFEND',
      value: 15,
      description: 'Condensación de blindaje estelar (+15 escudo)',
      icon: 'Shield',
      color: '#00f0ff'
    },
    intentSequence: [
      { type: 'DEFEND', value: 15, description: 'Blindaje estelar (+15 escudo)', icon: 'Shield', color: '#00f0ff' },
      { type: 'ATTACK', value: 16, statusType: 'SHOCK', statusValue: 3, description: 'Rayo iónico de neutrones (16 daño + 3 EMP)', icon: 'Zap', color: '#ef4444' },
      { type: 'ATTACK', value: 20, statusType: 'VULNERABLE', statusValue: 2, description: 'Barrido de plasma estelar (20 daño + 2 Vulnerable)', icon: 'Flame', color: '#ef4444' }
    ]
  },
  SINGULARITY_CORE: {
    id: 'SINGULARITY_CORE',
    name: 'El Núcleo de la Singularidad',
    title: 'JEFE FINAL: El Ojo del Vacío Absoluto',
    maxHp: 190,
    hp: 190,
    shield: 30,
    statuses: {},
    isBoss: true,
    intentIndex: 0,
    portrait: 'boss_singularity',
    rewards: { credits: 500, xp: 1000 },
    quote: 'TODO LO QUE EXISTE RETORNA AL CERO QUANTUM.',
    currentIntent: {
      type: 'ATTACK',
      value: 15,
      statusType: 'CORROSION',
      statusValue: 4,
      description: 'Fisura gravitacional (15 daño + 4 Corrosión)',
      icon: 'Skull',
      color: '#a855f7'
    },
    intentSequence: [
      { type: 'ATTACK', value: 15, statusType: 'CORROSION', statusValue: 4, description: 'Fisura gravitacional (15 daño + 4 Corrosión)', icon: 'Skull', color: '#a855f7' },
      { type: 'DEFEND', value: 25, description: 'Horizonte de sucesos defensivo (+25 escudo)', icon: 'Shield', color: '#00f0ff' },
      { type: 'ATTACK', value: 22, statusType: 'VULNERABLE', statusValue: 2, description: 'COLAPSO DE AGUJERO NEGRO (22 daño + 2 Vulnerable)', icon: 'Zap', color: '#ef4444' },
      { type: 'CHARGE', value: 0, statusType: 'OVERCLOCK', statusValue: 10, description: 'Compresión hiper-espacial (+10 Sobrecarga)', icon: 'Flame', color: '#ff0055' }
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
