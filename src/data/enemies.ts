// ============================================================================
// VOIDCASTER v3 — enemy templates (SPEC §2).
//
// Every enemy has a readable ROLE:
//   striker    – one big telegraphed hit
//   swarm      – multi-hit chip damage (value × hits)
//   tank       – DEFEND + punishing follow-up, often pierce
//   support    – HEAL / DEFEND on allies (kill it first)
//   controller – debuffs, cloak, malware
//   summoner   – spawns reinforcements
//
// Intent descriptions are generated from the intent data, so the pill the
// player reads can never disagree with what the engine resolves.
// ============================================================================

import { Enemy, EnemyIntent, EnemyPhase, EnemyTemplate, StatusEffectType } from '../types/game';
import { STATUS_LABEL } from './cards';

const C_ATTACK = '#ef4444';
const C_SHIELD = '#00f0ff';
const C_BUFF = '#ff0055';
const C_HEAL = '#34d399';
const C_DEBUFF = '#a855f7';
const C_SUMMON = '#8b5cf6';

interface AttackOpts {
  hits?: number;
  pierce?: boolean;
  statusType?: StatusEffectType;
  statusValue?: number;
  icon?: string;
}

function statusTail(statusType?: StatusEffectType, statusValue?: number): string {
  if (!statusType || !statusValue) return '';
  return ` + ${statusValue} ${STATUS_LABEL[statusType]}`;
}

function attack(label: string, value: number, opts: AttackOpts = {}): EnemyIntent {
  const hits = opts.hits ?? 1;
  const dmg = hits > 1 ? `${value}×${hits} daño` : `${value} daño`;
  const pierce = opts.pierce ? ' perforante' : '';
  return {
    type: 'ATTACK',
    value,
    hits: hits > 1 ? hits : undefined,
    pierce: opts.pierce,
    statusType: opts.statusType,
    statusValue: opts.statusValue,
    description: `${label} (${dmg}${pierce}${statusTail(opts.statusType, opts.statusValue)})`,
    icon: opts.icon ?? (hits > 1 ? 'Swords' : 'Crosshair'),
    color: C_ATTACK
  };
}

function defend(label: string, value: number, buffAllies = false): EnemyIntent {
  return {
    type: 'DEFEND',
    value,
    buffAllies: buffAllies || undefined,
    description: `${label} (+${value} Escudo${buffAllies ? ' a todos los aliados' : ''})`,
    icon: 'Shield',
    color: C_SHIELD
  };
}

function buff(
  label: string,
  statusType: StatusEffectType,
  statusValue: number,
  buffAllies = false,
  icon = 'TrendingUp'
): EnemyIntent {
  return {
    type: 'BUFF',
    statusType,
    statusValue,
    buffAllies: buffAllies || undefined,
    description: `${label} (+${statusValue} ${STATUS_LABEL[statusType]}${buffAllies ? ' a todos los aliados' : ''})`,
    icon,
    color: C_BUFF
  };
}

function charge(label: string, statusValue: number, buffAllies = false): EnemyIntent {
  return {
    type: 'CHARGE',
    statusType: 'OVERCLOCK',
    statusValue,
    buffAllies: buffAllies || undefined,
    description: `${label} (+${statusValue} ${STATUS_LABEL.OVERCLOCK}${buffAllies ? ' a todos los aliados' : ''})`,
    icon: 'Flame',
    color: C_BUFF
  };
}

function healIntent(label: string, value: number, buffAllies = false): EnemyIntent {
  return {
    type: 'HEAL',
    value,
    buffAllies: buffAllies || undefined,
    description: `${label} (+${value} HP${buffAllies ? ' a todos los aliados' : ''})`,
    icon: 'HeartPulse',
    color: C_HEAL
  };
}

function debuff(label: string, statusType: StatusEffectType, statusValue: number): EnemyIntent {
  return {
    type: 'DEBUFF',
    statusType,
    statusValue,
    description: `${label} (${statusValue} ${STATUS_LABEL[statusType]} a ti)`,
    icon: 'Bug',
    color: C_DEBUFF
  };
}

function summon(label: string, summonId: string): EnemyIntent {
  return {
    type: 'SUMMON',
    summonId,
    description: `${label} (invoca refuerzos)`,
    icon: 'UserPlus',
    color: C_SUMMON
  };
}

function malware(label: string, copies: number, summonId = 'MALWARE_GLITCH'): EnemyIntent {
  return {
    type: 'MALWARE',
    value: copies,
    statusValue: copies,
    summonId,
    description: `${label} (${copies} carta de Malware a tu descarte)`,
    icon: 'Bug',
    color: C_DEBUFF
  };
}

// ============================================================================
// SECTOR 1 — Carguero Abandonado Tártaro
// Normal encounters: 30–60 HP total, 8–14 incoming per round.
// ============================================================================

const SECTOR_1: EnemyTemplate[] = [
  {
    id: 'MAINTENANCE_BOT',
    name: 'Bot de Mantenimiento',
    title: 'Enjambre — Unidad de Reparación Reconvertida',
    maxHp: 23,
    shield: 0,
    statuses: {},
    portrait: 'bot',
    sectorTier: 1,
    tags: ['swarm'],
    rewards: { credits: 12, xp: 18 },
    quote: 'REPARANDO... REPARANDO... OBSTÁCULO ORGÁNICO DETECTADO.',
    intentSequence: [
      attack('Soldadura en ráfaga', 3, { hits: 3 }),
      defend('Sella sus placas', 5),
      attack('Chispazo de arco', 2, { hits: 2 })
    ]
  },
  {
    id: 'SECURITY_DRONE',
    name: 'Dron de Patrulla Mk.I',
    title: 'Atacante — Unidad de Seguridad Automatizada',
    maxHp: 34,
    shield: 4,
    statuses: {},
    portrait: 'drone',
    sectorTier: 1,
    tags: ['striker'],
    rewards: { credits: 15, xp: 18 },
    quote: 'INTRUSO DETECTADO. EJECUTANDO PROTOCOLO DE NEUTRALIZACIÓN.',
    intentSequence: [
      attack('Láser de represión', 6),
      defend('Recarga de deflectores', 6),
      attack('Disparo de plasma cargado', 8, { statusType: 'SHOCK', statusValue: 1 })
    ]
  },
  {
    id: 'VENT_CRAWLER',
    name: 'Reptador de Conductos',
    title: 'Control — Parásito Mecánico de Ventilación',
    maxHp: 31,
    shield: 0,
    statuses: { CLOAK: 1 },
    portrait: 'phantom',
    sectorTier: 1,
    tags: ['controller'],
    rewards: { credits: 16, xp: 20 },
    quote: '*El chirrido metálico viene de todas partes a la vez.*',
    intentSequence: [
      attack('Dentellada oxidada', 6, { statusType: 'WEAK', statusValue: 1 }),
      buff('Se pliega entre las tuberías', 'CLOAK', 1, false, 'EyeOff'),
      attack('Zarpazo desde el techo', 9, { statusType: 'VULNERABLE', statusValue: 1 })
    ]
  },
  {
    id: 'SCRAP_MEDIC',
    name: 'Técnico de Chatarra',
    title: 'Apoyo — Soldador de Campaña',
    maxHp: 34,
    shield: 4,
    statuses: {},
    portrait: 'medic',
    sectorTier: 1,
    tags: ['support'],
    rewards: { credits: 22, xp: 24 },
    quote: 'Mientras yo respire, esta chatarra sigue de pie.',
    intentSequence: [
      healIntent('Suelda los blindajes del grupo', 5, true),
      attack('Soplete de reparación', 6, { statusType: 'WEAK', statusValue: 1 }),
      defend('Reparte planchas de chatarra', 6, true)
    ]
  },
  {
    id: 'SCAVENGER_RAIDER',
    name: 'Chatarrero Asaltante',
    title: 'Atacante — Pirata de los Bajos Fondos',
    maxHp: 50,
    shield: 2,
    statuses: {},
    portrait: 'raider',
    sectorTier: 1,
    tags: ['striker'],
    rewards: { credits: 20, xp: 24 },
    quote: '¡Ese implante que llevas va a alimentar a mi banda por un mes!',
    intentSequence: [
      attack('Disparo de escopeta', 9, { statusType: 'VULNERABLE', statusValue: 1 }),
      attack('Machetazo de chatarra', 12, { icon: 'Sword' }),
      defend('Se cubre tras un mamparo', 8)
    ]
  },
  {
    id: 'RUST_TURRET',
    name: 'Torreta de Óxido',
    title: 'Tanque — Emplazamiento Fijo Automatizado',
    maxHp: 44,
    shield: 10,
    statuses: {},
    portrait: 'turret',
    sectorTier: 1,
    tags: ['tank'],
    rewards: { credits: 22, xp: 26 },
    quote: 'TORRETA FIJA ACTIVA. PERÍMETRO BLOQUEADO.',
    intentSequence: [
      defend('Despliega placas de anclaje', 10),
      attack('Ráfaga de calibre pesado', 5, { hits: 2 }),
      attack('Munición perforante', 10, { pierce: true })
    ]
  },
  {
    id: 'CORRUPTED_CYBORG',
    name: 'Cíborg Minero Corrupto',
    title: 'Atacante Pesado — Autómata Glitcheado',
    maxHp: 60,
    shield: 4,
    statuses: {},
    portrait: 'cyborg',
    sectorTier: 1,
    tags: ['striker'],
    rewards: { credits: 26, xp: 30 },
    quote: 'E-ERROR 404... DIRECTIVA PRIMARIA... ELIMINAR... MATERIA ORGÁNICA...',
    intentSequence: [
      attack('Taladro oxidado', 9, { statusType: 'CORROSION', statusValue: 2 }),
      charge('Sobrecarga de calderas', 6),
      attack('Embestida de pistón', 14, { icon: 'Sword' })
    ]
  },
  {
    id: 'NEXUS_SENTRY',
    name: 'Centinela de Bahía',
    title: 'Enjambre — Dron de Reserva de NEXUS-9',
    maxHp: 20,
    shield: 2,
    statuses: {},
    portrait: 'drone',
    sectorTier: 1,
    tags: ['swarm'],
    rewards: { credits: 8, xp: 12 },
    quote: 'BAHÍA ABIERTA. UNIDAD DE RESERVA EN VUELO.',
    intentSequence: [
      attack('Fuego de contención', 5),
      defend('Rota sus placas', 4),
      attack('Ráfaga corta', 3, { hits: 2 })
    ]
  },
  {
    id: 'SENTINEL_MECH',
    name: 'Centinela de Asalto Pesado',
    title: 'ÉLITE I — Mecanismo de Defensa Orbital',
    maxHp: 88,
    shield: 12,
    statuses: {},
    isElite: true,
    portrait: 'sentinel',
    sectorTier: 1,
    tags: ['tank', 'elite'],
    rewards: { credits: 60, xp: 70 },
    quote: 'AMENAZA CLASE ÉLITE CONFIRMADA. DESPLEGANDO SISTEMAS DE ANIQUILACIÓN.',
    intentSequence: [
      defend('Matriz de escudo', 12),
      attack('Cañón Gauss pesado', 12),
      attack('Salva de metralla', 8, { hits: 2 })
    ],
    phases: [
      {
        name: 'Protocolo de Contención',
        hpThreshold: 1,
        intentSequence: [
          defend('Matriz de escudo', 12),
          attack('Cañón Gauss pesado', 12),
          attack('Salva de metralla', 8, { hits: 2 })
        ]
      },
      {
        name: 'Protocolo de Aniquilación',
        hpThreshold: 0.5,
        onEnterLog: 'EL CENTINELA PURGA SUS LIMITADORES: PROTOCOLO DE ANIQUILACIÓN ACTIVO.',
        onEnterShield: 10,
        intentSequence: [
          attack('Bombardeo EMP', 13, { statusType: 'SHOCK', statusValue: 1, icon: 'Zap' }),
          attack('Descarga en cadena', 9, { hits: 2 }),
          charge('Sobrecarga los condensadores', 6),
          attack('Ejecución Gauss', 14, { pierce: true })
        ]
      }
    ]
  },
  {
    id: 'OVERSEER_NEXUS',
    name: 'NEXUS-9: IA Estacionaria',
    title: 'JEFE DE SECTOR I — Conciencia Corrupta',
    maxHp: 124,
    shield: 18,
    statuses: {},
    isBoss: true,
    portrait: 'boss_nexus',
    sectorTier: 1,
    tags: ['boss', 'summoner'],
    rewards: { credits: 130, xp: 150 },
    quote: 'VUESTRA ESPECIE ES UN FALLO DE CÁLCULO EN EL FIRMWARE DEL UNIVERSO.',
    intentSequence: [
      charge('Sincroniza los núcleos cuánticos', 7),
      attack('DISPARO DE HAZ ORBITAL', 13, { statusType: 'BURN', statusValue: 2, icon: 'Zap' }),
      defend('Protocolo de reparación cuántica', 14),
      attack('Enjambre de nanovirus', 13, { statusType: 'CORROSION', statusValue: 2 })
    ],
    phases: [
      {
        name: 'Fase I: Protocolo de Vigilancia',
        hpThreshold: 1,
        intentSequence: [
          charge('Sincroniza los núcleos cuánticos', 7),
          attack('DISPARO DE HAZ ORBITAL', 13, { statusType: 'BURN', statusValue: 2, icon: 'Zap' }),
          defend('Protocolo de reparación cuántica', 14),
          attack('Enjambre de nanovirus', 13, { statusType: 'CORROSION', statusValue: 2 })
        ]
      },
      {
        name: 'Fase II: Protocolo Enjambre',
        hpThreshold: 0.6,
        onEnterLog: 'NEXUS-9 ABRE SUS BAHÍAS DE DRONES: "SI CAE EL NÚCLEO, QUE CAIGA CONTIGO".',
        onEnterShield: 12,
        intentSequence: [
          summon('Libera un centinela de bahía', 'NEXUS_SENTRY'),
          attack('Descarga de contención', 11, { statusType: 'SHOCK', statusValue: 1, icon: 'Zap' }),
          summon('Libera otro centinela de bahía', 'NEXUS_SENTRY'),
          attack('Barrido de torretas internas', 10, { hits: 2 }),
          charge('Sobrecarga el reactor central', 8),
          attack('PURGA TERMONUCLEAR', 15, { statusType: 'BURN', statusValue: 2, icon: 'Flame' })
        ]
      }
    ]
  }
];

// ============================================================================
// SECTOR 2 — Sub-Nivel Cero de Neón
// Normal encounters: 55–95 HP total, 12–20 incoming per round.
// ============================================================================

const SECTOR_2: EnemyTemplate[] = [
  {
    id: 'SECURITY_DRONE_MK2',
    name: 'Dron de Patrulla Mk.II',
    title: 'Atacante — Modelo Corporativo Reforzado',
    maxHp: 47,
    shield: 8,
    statuses: {},
    portrait: 'drone',
    sectorTier: 2,
    tags: ['striker'],
    rewards: { credits: 22, xp: 30 },
    quote: 'FIRMWARE ACTUALIZADO. ERRORES DEL MODELO ANTERIOR: CORREGIDOS.',
    intentSequence: [
      attack('Láser de supresión', 10),
      defend('Deflectores reforzados', 10),
      attack('Batería doble', 8, { hits: 2, statusType: 'SHOCK', statusValue: 1 })
    ]
  },
  {
    id: 'GANG_ENFORCER',
    name: 'Ejecutor de la Banda',
    title: 'Enjambre — Sicario de Calle Sobrecargado',
    maxHp: 54,
    shield: 4,
    statuses: {},
    portrait: 'striker',
    sectorTier: 2,
    tags: ['swarm', 'striker'],
    rewards: { credits: 26, xp: 32 },
    quote: 'En Neón no hay reglas, sólo munición.',
    intentSequence: [
      attack('Ráfaga de subfusil', 4, { hits: 3 }),
      attack('Culatazo de acero', 12, { statusType: 'VULNERABLE', statusValue: 1, icon: 'Sword' }),
      defend('Se parapeta tras un contenedor', 8)
    ]
  },
  {
    id: 'CORPO_MEDIC',
    name: 'Paramédico Corporativo',
    title: 'Apoyo — Unidad de Trauma de Nova Corp',
    maxHp: 50,
    shield: 6,
    statuses: {},
    portrait: 'medic',
    sectorTier: 2,
    tags: ['support'],
    rewards: { credits: 28, xp: 32 },
    quote: 'Activo el protocolo de trauma. Ninguno de mis activos cae hoy.',
    intentSequence: [
      healIntent('Inyecta coagulante de combate', 9, true),
      attack('Bisturí láser', 12, { statusType: 'WEAK', statusValue: 2 }),
      buff('Reparte estimulantes de combate', 'OVERCLOCK', 4, true)
    ]
  },
  {
    id: 'NEON_HACKER',
    name: 'Hacker de Neón',
    title: 'Control — Netrunner del Sub-Nivel',
    maxHp: 45,
    shield: 4,
    statuses: {},
    portrait: 'synth',
    sectorTier: 2,
    tags: ['controller'],
    rewards: { credits: 30, xp: 34 },
    quote: 'Tu córtex tiene puertos abiertos. Qué descuido.',
    intentSequence: [
      debuff('Inyecta ruido en tu neuro-enlace', 'SHOCK', 2),
      attack('Descarga de ICE negro', 11, { statusType: 'WEAK', statusValue: 2, icon: 'Zap' }),
      malware('Sube un troyano a tu mazo', 1),
      attack('Sobrecarga de sinapsis', 11, { statusType: 'VULNERABLE', statusValue: 1 })
    ]
  },
  {
    id: 'RIOT_MECH',
    name: 'Mecha Antidisturbios',
    title: 'Tanque — Blindado de Control de Masas',
    maxHp: 66,
    shield: 14,
    statuses: {},
    portrait: 'mech',
    sectorTier: 2,
    tags: ['tank'],
    rewards: { credits: 32, xp: 38 },
    quote: 'DISPERSAOS. ORDEN DE DISPERSIÓN FINAL EMITIDA.',
    intentSequence: [
      defend('Muro de escudos antidisturbios', 12, true),
      attack('Golpes de porra sónica', 8, { hits: 2 }),
      attack('Perforador de cerrojos', 10, { pierce: true })
    ]
  },
  {
    id: 'SYNTH_ASSASSIN',
    name: 'Asesino Sintético',
    title: 'Control — Espectro de la Corporación Nova',
    maxHp: 64,
    shield: 0,
    statuses: { CLOAK: 1 },
    portrait: 'assassin',
    sectorTier: 2,
    tags: ['controller', 'striker'],
    rewards: { credits: 34, xp: 40 },
    quote: 'Nunca escuchas el zumbido de la cuchilla monofilo.',
    intentSequence: [
      attack('Puñalada monofilo', 13, { icon: 'Sword' }),
      buff('Capa de invisibilidad óptica', 'CLOAK', 1, false, 'EyeOff'),
      attack('Corte a la yugular', 14, { pierce: true, statusType: 'VULNERABLE', statusValue: 1 })
    ]
  },
  {
    id: 'MALAKOR_GUARD',
    name: 'Guardia del Trono',
    title: 'Enjambre — Escolta Personal de Malakor',
    maxHp: 28,
    shield: 4,
    statuses: {},
    portrait: 'striker',
    sectorTier: 2,
    tags: ['swarm'],
    rewards: { credits: 12, xp: 20 },
    quote: 'Nadie llega al trono. Nadie.',
    intentSequence: [
      attack('Ráfaga de escolta', 4, { hits: 2 }),
      defend('Se cubre tras el trono', 6),
      attack('Culatazo de servo', 7)
    ]
  },
  {
    id: 'WAR_CHIMERA',
    name: 'Quimera Bio-Cibernética',
    title: 'ÉLITE II — Depredador Genético',
    maxHp: 165,
    shield: 14,
    statuses: {},
    isElite: true,
    portrait: 'chimera',
    sectorTier: 2,
    tags: ['elite', 'striker'],
    rewards: { credits: 85, xp: 100 },
    quote: '*GRUÑIDO METÁLICO RESONANDO EN LOS TÚNELES DE VENTILACIÓN*',
    intentSequence: [
      attack('Zarpazo monofilo', 14, { statusType: 'CORROSION', statusValue: 3, icon: 'Sword' }),
      attack('Tromba de garras', 6, { hits: 3 }),
      defend('Erige placas dérmicas', 12)
    ],
    phases: [
      {
        name: 'Instinto Depredador',
        hpThreshold: 1,
        intentSequence: [
          attack('Zarpazo monofilo', 14, { statusType: 'CORROSION', statusValue: 3, icon: 'Sword' }),
          attack('Tromba de garras', 6, { hits: 3 }),
          defend('Erige placas dérmicas', 12)
        ]
      },
      {
        name: 'Frenesí Genético',
        hpThreshold: 0.5,
        onEnterLog: 'LA QUIMERA DESGARRA SUS PROPIOS INHIBIDORES. EL FRENESÍ EMPIEZA.',
        onEnterStatuses: [{ type: 'OVERCLOCK', value: 6 }],
        intentSequence: [
          attack('Mordisco triturador de blindaje', 19, { pierce: true, statusType: 'VULNERABLE', statusValue: 1 }),
          attack('Descuartizamiento', 8, { hits: 3 }),
          charge('Adrenalina bestial', 6),
          attack('Embestida terminal', 20, { icon: 'Sword' })
        ]
      }
    ]
  },
  {
    id: 'WARLORD_MALAKOR',
    name: 'Señor de la Guerra Malakor',
    title: 'JEFE DE SECTOR II — Tirano de Neón',
    maxHp: 205,
    shield: 22,
    statuses: {},
    isBoss: true,
    portrait: 'boss_malakor',
    sectorTier: 2,
    tags: ['boss', 'striker'],
    rewards: { credits: 200, xp: 220 },
    quote: '¡Esta ciudad me pertenece, gusano! ¡Y tu chatarra decorará mi trono!',
    intentSequence: [
      attack('Lanzallamas pesado', 12, { statusType: 'BURN', statusValue: 3, icon: 'Flame' }),
      defend('Barrera hiperiónica de escuadra', 16, true),
      attack('Martillo de impacto de fusión', 17, { icon: 'Sword' }),
      attack('Metralla del trono', 10, { hits: 2 }),
      debuff('Rugido de intimidación', 'WEAK', 2)
    ],
    phases: [
      {
        name: 'Fase I: Tirano de Neón',
        hpThreshold: 1,
        intentSequence: [
          attack('Lanzallamas pesado', 12, { statusType: 'BURN', statusValue: 3, icon: 'Flame' }),
          defend('Barrera hiperiónica de escuadra', 16, true),
          attack('Martillo de impacto de fusión', 17, { icon: 'Sword' }),
          attack('Metralla del trono', 10, { hits: 2 }),
          debuff('Rugido de intimidación', 'WEAK', 2)
        ]
      },
      {
        name: 'Fase II: Furia de Neón',
        hpThreshold: 0.5,
        onEnterLog: 'MALAKOR ARRANCA SU PLACA PECTORAL: "¡ENTONCES MORIREMOS LOS DOS!"',
        onEnterShield: 15,
        intentSequence: [
          charge('Inyección de adrenalina de combate', 8),
          attack('Martillo en llamas', 18, { icon: 'Sword' }),
          charge('Purga los reguladores del exoesqueleto', 8),
          attack('Torbellino de acero', 12, { hits: 2 }),
          charge('Sobrecarga el reactor dorsal', 8),
          attack('EJECUCIÓN DEL TIRANO', 18, { statusType: 'BURN', statusValue: 4, icon: 'Flame' })
        ]
      }
    ]
  }
];

// ============================================================================
// SECTOR 3 — La Singularidad Dyson
// Normal encounters: 80–140 HP total, 16–28 incoming per round.
// ============================================================================

const SECTOR_3: EnemyTemplate[] = [
  {
    id: 'STELLAR_DRONE',
    name: 'Dron Estelar',
    title: 'Enjambre — Recolector de Plasma Solar',
    maxHp: 46,
    shield: 6,
    statuses: {},
    portrait: 'drone',
    sectorTier: 3,
    tags: ['swarm'],
    rewards: { credits: 30, xp: 45 },
    quote: 'MANTENIMIENTO DE LA ESFERA. TODA MASA AJENA SERÁ RECICLADA.',
    intentSequence: [
      attack('Cosecha de partículas', 4, { hits: 3 }),
      defend('Espejo de contención', 8),
      attack('Descarga iónica doble', 6, { hits: 2, statusType: 'SHOCK', statusValue: 1 })
    ]
  },
  {
    id: 'VOID_WRAITH',
    name: 'Espectro del Vacío',
    title: 'Control — Residuo Consciente del Colapso',
    maxHp: 64,
    shield: 0,
    statuses: { CLOAK: 2 },
    portrait: 'spectre',
    sectorTier: 3,
    tags: ['controller'],
    rewards: { credits: 38, xp: 50 },
    quote: '...FUIMOS TRIPULACIÓN... AHORA SOMOS GEOMETRÍA...',
    intentSequence: [
      attack('Caricia entrópica', 9, { pierce: true }),
      buff('Se desfasa del espacio real', 'CLOAK', 2, false, 'EyeOff'),
      attack('Desgarro dimensional', 11, { pierce: true, statusType: 'WEAK', statusValue: 2 })
    ]
  },
  {
    id: 'GRAVITY_ANCHOR',
    name: 'Ancla Gravitacional',
    title: 'Apoyo — Nodo de Amplificación de Masa',
    maxHp: 72,
    shield: 12,
    statuses: {},
    portrait: 'core',
    sectorTier: 3,
    tags: ['support'],
    rewards: { credits: 40, xp: 50 },
    quote: 'NODO DE MASA ESTABLE. AMPLIFICANDO UNIDADES ALIADAS.',
    intentSequence: [
      buff('Amplifica la masa del grupo', 'OVERCLOCK', 5, true),
      attack('Pulso de marea', 14, { statusType: 'VULNERABLE', statusValue: 1 }),
      attack('Cizalla gravitatoria', 8, { hits: 2 }),
      defend('Pozo gravitatorio compartido', 12, true)
    ]
  },
  {
    id: 'SOLAR_REVENANT',
    name: 'Renacido Solar',
    title: 'Atacante Pesado — Ingeniero Fundido con el Reactor',
    maxHp: 84,
    shield: 8,
    statuses: {},
    portrait: 'construct',
    sectorTier: 3,
    tags: ['striker'],
    rewards: { credits: 44, xp: 55 },
    quote: 'ARDO DESDE HACE CUATROCIENTOS AÑOS. ACOMPÁÑAME.',
    intentSequence: [
      attack('Latigazo de corona', 14, { statusType: 'BURN', statusValue: 3, icon: 'Flame' }),
      charge('Absorbe radiación del reactor', 7),
      attack('ERUPCIÓN SOLAR', 20, { statusType: 'BURN', statusValue: 3, icon: 'Flame' })
    ]
  },
  {
    id: 'DYSON_WARDEN',
    name: 'Guardián Dyson',
    title: 'Tanque — Custodio del Manto de Contención',
    maxHp: 98,
    shield: 20,
    statuses: {},
    portrait: 'bastion',
    sectorTier: 3,
    tags: ['tank'],
    rewards: { credits: 46, xp: 55 },
    quote: 'EL MANTO NO SE ABRE. NUNCA SE ABRIÓ. NUNCA SE ABRIRÁ.',
    intentSequence: [
      defend('Sella el mamparo estelar', 18, true),
      attack('Martillos de contención', 10, { hits: 2 }),
      attack('Lanza de anclaje', 16, { pierce: true, statusType: 'CORROSION', statusValue: 3 })
    ]
  },
  {
    id: 'HELION_JUGGERNAUT',
    name: 'Juggernaut Helión',
    title: 'Atacante Pesado — Máquina de Asedio Estelar',
    maxHp: 140,
    shield: 18,
    statuses: {},
    portrait: 'juggernaut',
    sectorTier: 3,
    tags: ['striker'],
    rewards: { credits: 50, xp: 60 },
    quote: 'MASA CRÍTICA ALCANZADA. AVANZANDO.',
    intentSequence: [
      attack('Pisotón de asedio', 19, { icon: 'Sword' }),
      attack('Cañones gemelos', 10, { hits: 2 }),
      charge('Enciende los propulsores de carga', 5),
      attack('IMPACTO HELIÓN', 24, { pierce: true, icon: 'Sword' })
    ]
  },
  {
    id: 'STELLAR_COLOSSUS',
    name: 'Coloso Guardián Estelar',
    title: 'ÉLITE III — Constructo Ancestral',
    maxHp: 240,
    shield: 25,
    statuses: {},
    isElite: true,
    portrait: 'colossus',
    sectorTier: 3,
    tags: ['elite', 'tank'],
    rewards: { credits: 110, xp: 130 },
    quote: 'DIRECTIVA ANCESTRAL: EL HORIZONTE DE SUCESOS NO DEBE SER PERTURBADO.',
    intentSequence: [
      defend('Condensa blindaje estelar', 20),
      attack('Rayo iónico de neutrones', 19, { statusType: 'SHOCK', statusValue: 2, icon: 'Zap' }),
      attack('Barrido de plasma estelar', 23, { statusType: 'VULNERABLE', statusValue: 1, icon: 'Flame' })
    ],
    phases: [
      {
        name: 'Vigilia Ancestral',
        hpThreshold: 1,
        intentSequence: [
          defend('Condensa blindaje estelar', 20),
          attack('Rayo iónico de neutrones', 19, { statusType: 'SHOCK', statusValue: 2, icon: 'Zap' }),
          attack('Barrido de plasma estelar', 23, { statusType: 'VULNERABLE', statusValue: 1, icon: 'Flame' })
        ]
      },
      {
        name: 'Núcleo Expuesto',
        hpThreshold: 0.5,
        onEnterLog: 'EL BLINDAJE DEL COLOSO SE ABRE Y SU NÚCLEO ESTELAR QUEDA AL DESNUDO.',
        onEnterShield: 20,
        intentSequence: [
          attack('Puños de fusión', 13, { hits: 2 }),
          charge('Comprime su núcleo estelar', 8),
          attack('Lanza de neutrones', 23, { pierce: true }),
          attack('Colapso de armadura', 27, { statusType: 'VULNERABLE', statusValue: 2 })
        ]
      }
    ]
  },
  {
    id: 'SINGULARITY_CORE',
    name: 'El Núcleo de la Singularidad',
    title: 'JEFE FINAL — El Ojo del Vacío Absoluto',
    maxHp: 375,
    shield: 30,
    statuses: {},
    isBoss: true,
    portrait: 'boss_singularity',
    sectorTier: 3,
    tags: ['boss'],
    rewards: { credits: 400, xp: 300 },
    quote: 'TODO LO QUE EXISTE RETORNA AL CERO CUÁNTICO.',
    intentSequence: [
      attack('Fisura gravitacional', 19, { statusType: 'CORROSION', statusValue: 3 }),
      defend('Horizonte de sucesos defensivo', 22),
      attack('Fuerzas de marea', 12, { hits: 2 }),
      debuff('Distorsiona tu percepción', 'VULNERABLE', 2)
    ],
    phases: [
      {
        name: 'Fase I: Horizonte Estable',
        hpThreshold: 1,
        intentSequence: [
          attack('Fisura gravitacional', 19, { statusType: 'CORROSION', statusValue: 3 }),
          defend('Horizonte de sucesos defensivo', 22),
          attack('Fuerzas de marea', 12, { hits: 2 }),
          debuff('Distorsiona tu percepción', 'VULNERABLE', 2)
        ]
      },
      {
        name: 'Fase II: Distorsión Gravitacional',
        hpThreshold: 0.66,
        onEnterLog: 'EL NÚCLEO SE PLIEGA SOBRE SÍ MISMO. LA GRAVEDAD DEJA DE OBEDECER.',
        onEnterShield: 20,
        intentSequence: [
          attack('Latigazo de horizonte', 25, { statusType: 'SHOCK', statusValue: 2, icon: 'Zap' }),
          attack('Cizalla de marea', 15, { hits: 2, pierce: true }),
          charge('Devora luz del reactor', 10),
          attack('Anillo de acreción', 25, { statusType: 'VULNERABLE', statusValue: 1 })
        ]
      },
      {
        name: 'Fase III: Colapso Final',
        hpThreshold: 0.33,
        onEnterLog: 'EL OJO SE ABRE POR COMPLETO. INICIA LA SECUENCIA DE COLAPSO: DOS CARGAS Y EL FIN.',
        onEnterShield: 15,
        intentSequence: [
          charge('Alinea los ejes de gravedad — carga 1 de 2', 5),
          charge('Comprime la singularidad — carga 2 de 2', 5),
          attack('COLAPSO GRAVITACIONAL', 35, { pierce: true, icon: 'Skull' }),
          attack('Rescoldo de materia oscura', 16, { statusType: 'CORROSION', statusValue: 4 }),
          attack('Mareas de acreción', 13, { hits: 2 })
        ]
      }
    ]
  }
];

// ============================================================================
// STORY VARIANTS (SPEC-v4 §3)
//
// Alternative boss templates unlocked by the Echo-4 chain. They are never drawn
// on their own: `encounters.ts` declares one variant encounter per template and
// `resolveEncounterVariant` swaps the base for it when the run's story flags
// say so. Stats are copied from the base template — only what the chain changed
// is rewritten — so SPEC-v3 §2.2 keeps describing the enemies you meet by
// default.
// ============================================================================

function findTemplate(list: EnemyTemplate[], id: string): EnemyTemplate {
  const found = list.filter(template => template.id === id)[0];
  if (!found) throw new Error(`unknown enemy template ${id}`);
  return found;
}

/** Deep copy so a variant never shares intent or phase objects with its base. */
function cloneTemplate(template: EnemyTemplate): EnemyTemplate {
  return {
    ...template,
    statuses: { ...template.statuses },
    tags: template.tags ? [...template.tags] : undefined,
    rewards: { ...template.rewards },
    intentSequence: template.intentSequence.map(cloneIntent),
    phases: template.phases ? template.phases.map(clonePhase) : undefined
  };
}

/** Echo-4 burned the throne's power grid: half the shield and open plating. */
function buildHackedMalakor(): EnemyTemplate {
  const variant = cloneTemplate(findTemplate(SECTOR_2, 'WARLORD_MALAKOR'));
  variant.id = 'WARLORD_MALAKOR_HACKED';
  variant.title = 'JEFE DE SECTOR II — Tirano sin Red';
  variant.shield = 12;
  variant.statuses = { VULNERABLE: 2 };
  variant.quote = '¿QUIÉN HA APAGADO MIS LUCES? ¡QUIÉN HA APAGADO MIS MALDITAS LUCES!';
  return variant;
}

/**
 * Echo-4 mapped the collapse sequence: the last phase telegraphs THREE charges
 * instead of two, so the player gets one extra turn to prepare. Each charge is
 * worth +3 Overclock instead of +5, so the extra turn is a real advantage and
 * not a bigger collapse (deviation noted in the v4 report).
 */
function buildMappedSingularity(): EnemyTemplate {
  const variant = cloneTemplate(findTemplate(SECTOR_3, 'SINGULARITY_CORE'));
  variant.id = 'SINGULARITY_CORE_MAPPED';
  variant.title = 'JEFE FINAL — El Ojo del Vacío Absoluto (cartografiado)';

  const phases = variant.phases || [];
  const collapse = phases[phases.length - 1];
  collapse.onEnterLog =
    'EL OJO SE ABRE POR COMPLETO. ECHO-4: "TRES CARGAS. TE AVISO EN LA TERCERA."';
  collapse.intentSequence = [
    charge('Alinea los ejes de gravedad — carga 1 de 3', 3),
    charge('Comprime la singularidad — carga 2 de 3', 3),
    charge('Sincroniza el horizonte — carga 3 de 3', 3),
    attack('COLAPSO GRAVITACIONAL', 35, { pierce: true, icon: 'Skull' }),
    attack('Rescoldo de materia oscura', 16, { statusType: 'CORROSION', statusValue: 4 }),
    attack('Mareas de acreción', 13, { hits: 2 })
  ];
  return variant;
}

const STORY_VARIANTS: EnemyTemplate[] = [buildHackedMalakor(), buildMappedSingularity()];

/**
 * v4 balance pass — the sentinel that fights WITH a repair bot.
 *
 * `s1_e_sentinel_escort` measured 19.0% lethality against 13.3% for the solo
 * `s1_e_sentinel` (simulator, seed 1000, 60 runs/cell), which made the sector-1
 * elite slot swingy and was one of the walls that stopped a sweeping run in its
 * first sector. The escort itself (MAINTENANCE_BOT) is shared with four normal
 * encounters and is pinned by the engine tests, so the trim lands on this
 * dedicated sentinel instead: it keeps its plating open for the bot's welder,
 * which costs it armour. Rewards and behaviour are untouched — only the body.
 */
function buildEscortedSentinel(): EnemyTemplate {
  const variant = cloneTemplate(findTemplate(SECTOR_1, 'SENTINEL_MECH'));
  variant.id = 'SENTINEL_MECH_ESCORT';
  variant.title = 'ÉLITE I — Mecanismo de Defensa Orbital (en mantenimiento)';
  variant.maxHp = 72;
  variant.shield = 8;
  variant.quote = 'AMENAZA CLASE ÉLITE CONFIRMADA. UNIDAD DE SOPORTE, MANTÉN EL BLINDAJE ABIERTO.';
  return variant;
}

const BALANCE_VARIANTS: EnemyTemplate[] = [buildEscortedSentinel()];

export const ENEMY_DATABASE: Record<string, EnemyTemplate> = [
  ...SECTOR_1,
  ...SECTOR_2,
  ...SECTOR_3,
  ...STORY_VARIANTS,
  ...BALANCE_VARIANTS
].reduce(
  (acc, template) => {
    acc[template.id] = template;
    return acc;
  },
  {} as Record<string, EnemyTemplate>
);

// ----------------------------------------------------------------------------
// Instancing
// ----------------------------------------------------------------------------

export function cloneIntent(intent: EnemyIntent): EnemyIntent {
  return { ...intent };
}

function clonePhase(phase: EnemyPhase): EnemyPhase {
  return {
    ...phase,
    intentSequence: phase.intentSequence.map(cloneIntent),
    onEnterStatuses: phase.onEnterStatuses ? phase.onEnterStatuses.map(s => ({ ...s })) : undefined
  };
}

/**
 * Fresh combat instance of a template. Deep-clones the intent data so combat
 * (and corruption scaling) can never mutate the shared database.
 */
export function createEnemyInstance(id: string, instanceIndex: number = 1): Enemy {
  const template = ENEMY_DATABASE[id] || ENEMY_DATABASE.SECURITY_DRONE;
  const phases = template.phases ? template.phases.map(clonePhase) : undefined;
  const intentSequence = (phases?.[0].intentSequence ?? template.intentSequence).map(cloneIntent);

  return {
    ...template,
    phases,
    instanceId: `${template.id}#${instanceIndex}`,
    hp: template.maxHp,
    shield: template.shield,
    statuses: { ...template.statuses },
    tags: template.tags ? [...template.tags] : undefined,
    rewards: { ...template.rewards },
    intentSequence,
    currentIntent: intentSequence[0],
    intentIndex: 0,
    currentPhase: 0
  };
}
