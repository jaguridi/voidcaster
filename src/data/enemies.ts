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
// PROLOGUE — Dock 7. Tuned to teach, not to kill; worth nothing, because the
// run starts over when the prologue ends (see prologue.ts).
// ============================================================================

const PROLOGUE: EnemyTemplate[] = [
  {
    id: 'DOCK_LOADER',
    name: 'Cargador de Muelle',
    title: 'Muelle 7 — Grúa sin Operador',
    maxHp: 34,
    shield: 0,
    statuses: {},
    portrait: 'bot',
    sectorTier: 0,
    tags: ['striker'],
    rewards: { credits: 0, xp: 0 },
    quote: 'CARGA SIN ETIQUETAR. RETIRANDO DEL MUELLE.',
    intentSequence: [
      attack('Cierra la pinza', 11),
      defend('Se atranca tras un contenedor', 6),
      attack('Deja caer el contenedor', 13),
      attack('Barre la cubierta', 4, { hits: 2 })
    ]
  },
  {
    id: 'EMPTY_SUIT',
    name: 'Traje Vacío',
    title: 'Muelle 7 — Nadie Dentro',
    maxHp: 28,
    shield: 0,
    statuses: {},
    portrait: 'phantom',
    sectorTier: 0,
    tags: ['controller'],
    rewards: { credits: 0, xp: 0 },
    quote: '*Por la radio del casco se oye respirar.*',
    intentSequence: [
      attack('Tirón de gancho', 6),
      debuff('Se te cuelga del arnés', 'WEAK', 1),
      attack('Golpe de casco', 8)
    ]
  },
  {
    id: 'DOCK_WELDER',
    name: 'Soldador de Casco',
    title: 'Muelle 7 — Unidad de Sellado',
    maxHp: 20,
    shield: 0,
    statuses: {},
    portrait: 'bot',
    sectorTier: 0,
    tags: ['striker'],
    rewards: { credits: 0, xp: 0 },
    quote: 'FUGA LOCALIZADA. SELLANDO.',
    intentSequence: [
      attack('Soplete', 8, { statusType: 'BURN', statusValue: 4 }),
      defend('Baja la visera', 4),
      attack('Chispazo', 6)
    ]
  }
];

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
      attack('Machetazo de chatarra', 13, { icon: 'Sword' }),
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
      attack('Embestida de pistón', 15, { icon: 'Sword' })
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
    maxHp: 101,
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
      attack('Cañón Gauss pesado', 14),
      attack('Salva de metralla', 9, { hits: 2 })
    ],
    phases: [
      {
        name: 'Protocolo de Contención',
        hpThreshold: 1,
        intentSequence: [
          defend('Matriz de escudo', 12),
          attack('Cañón Gauss pesado', 14),
          attack('Salva de metralla', 9, { hits: 2 })
        ]
      },
      {
        name: 'Protocolo de Aniquilación',
        hpThreshold: 0.5,
        onEnterLog: 'EL CENTINELA PURGA SUS LIMITADORES: PROTOCOLO DE ANIQUILACIÓN ACTIVO.',
        onEnterShield: 10,
        intentSequence: [
          attack('Bombardeo EMP', 15, { statusType: 'SHOCK', statusValue: 1, icon: 'Zap' }),
          attack('Descarga en cadena', 10, { hits: 2 }),
          charge('Sobrecarga los condensadores', 6),
          attack('Ejecución Gauss', 16, { pierce: true })
        ]
      }
    ]
  },
  {
    id: 'OVERSEER_NEXUS',
    name: 'NEXUS-9: IA Estacionaria',
    title: 'JEFE DE SECTOR I — Conciencia Corrupta',
    maxHp: 155,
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
      attack('DISPARO DE HAZ ORBITAL', 15, { statusType: 'BURN', statusValue: 2, icon: 'Zap' }),
      defend('Protocolo de reparación cuántica', 14),
      attack('Enjambre de nanovirus', 15, { statusType: 'CORROSION', statusValue: 2 })
    ],
    phases: [
      {
        name: 'Fase I: Protocolo de Vigilancia',
        hpThreshold: 1,
        intentSequence: [
          charge('Sincroniza los núcleos cuánticos', 7),
          attack('DISPARO DE HAZ ORBITAL', 15, { statusType: 'BURN', statusValue: 2, icon: 'Zap' }),
          defend('Protocolo de reparación cuántica', 14),
          attack('Enjambre de nanovirus', 15, { statusType: 'CORROSION', statusValue: 2 })
        ]
      },
      {
        name: 'Fase II: Protocolo Enjambre',
        hpThreshold: 0.6,
        onEnterLog: 'NEXUS-9 ABRE SUS BAHÍAS DE DRONES: «SI CAE EL NÚCLEO, QUE CAIGA CONTIGO».',
        onEnterShield: 12,
        intentSequence: [
          summon('Libera un centinela de bahía', 'NEXUS_SENTRY'),
          attack('Descarga de contención', 12, { statusType: 'SHOCK', statusValue: 1, icon: 'Zap' }),
          summon('Libera otro centinela de bahía', 'NEXUS_SENTRY'),
          attack('Barrido de torretas internas', 11, { hits: 2 }),
          charge('Sobrecarga el reactor central', 8),
          attack('PURGA TERMONUCLEAR', 17, { statusType: 'BURN', statusValue: 2, icon: 'Flame' })
        ]
      }
    ]
  },
  // --- 3.0: second elite and second boss of the sector ---
  {
    id: 'BOSUN_GOLEM',
    name: 'Gólem del Contramaestre',
    title: 'ÉLITE I — Exotraje de Carga Sellado',
    maxHp: 110,
    shield: 0,
    statuses: {},
    isElite: true,
    portrait: 'golem',
    sectorTier: 1,
    tags: ['striker', 'elite'],
    rewards: { credits: 60, xp: 70 },
    quote: 'EL PILOTO LLEVA NUEVE AÑOS MUERTO. EL TURNO NO HA TERMINADO.',
    intentSequence: [charge('Presuriza las pinzas', 4), attack('Pinza hidráulica', 15, { statusType: 'VULNERABLE', statusValue: 1, icon: 'Sword' }), attack('Estiba por aplastamiento', 7, { hits: 2 })],
    phases: [
      {
        name: 'Turno de Carga',
        hpThreshold: 1,
        intentSequence: [charge('Presuriza las pinzas', 4), attack('Pinza hidráulica', 15, { statusType: 'VULNERABLE', statusValue: 1, icon: 'Sword' }), attack('Estiba por aplastamiento', 7, { hits: 2 })]
      },
      {
        name: 'Horas Extra',
        hpThreshold: 0.5,
        onEnterLog: 'LA CABINA SE AGRIETA Y EL GÓLEM SUELTA LOS FRENOS. NADIE LE HA DICHO QUE PARE.',
        onEnterStatuses: [{ type: 'OVERCLOCK', value: 2 }],
        intentSequence: [attack('Contenedor lanzado', 16, { icon: 'Sword' }), attack('Pisotón de bodega', 7, { hits: 2, statusType: 'WEAK', statusValue: 1 }), defend('Se atrinchera tras la carga', 12), attack('Descarga total', 20)]
      }
    ]
  },
  {
    id: 'HULL_HATCHLING',
    name: 'Cría del Casco',
    title: 'Enjambre — Recién Eclosionada',
    maxHp: 14,
    shield: 0,
    statuses: {},
    portrait: 'phantom',
    sectorTier: 1,
    isSummon: true,
    tags: ['swarm'],
    rewards: { credits: 2, xp: 4 },
    quote: '*Un chirrido agudo que pide comida.*',
    intentSequence: [attack('Mordisco de rebaba', 4), attack('Mordisco de rebaba', 5)]
  },
  {
    id: 'HULL_MATRIARCH',
    name: 'Matriarca del Casco',
    title: 'JEFA DE SECTOR I — Reina de Chatarra Viva',
    maxHp: 148,
    shield: 10,
    statuses: {},
    isBoss: true,
    portrait: 'boss_matriarch',
    sectorTier: 1,
    tags: ['boss', 'summoner'],
    rewards: { credits: 130, xp: 150 },
    quote: '*Cien ojos blancos se encienden a la vez. Todos miran a la misma presa.*',
    intentSequence: [summon('Rompe un huevo', 'HULL_HATCHLING'), attack('Patas cuchilla', 8, { hits: 2 }), attack('Baba de soldadura', 14, { statusType: 'CORROSION', statusValue: 2 }), defend('Envuelve a su camada', 9, true)],
    phases: [
      {
        name: 'Fase I: La Puesta',
        hpThreshold: 1,
        intentSequence: [summon('Rompe un huevo', 'HULL_HATCHLING'), attack('Patas cuchilla', 8, { hits: 2 }), attack('Baba de soldadura', 14, { statusType: 'CORROSION', statusValue: 2 }), defend('Envuelve a su camada', 9, true)]
      },
      {
        name: 'Fase II: Hambre',
        hpThreshold: 0.55,
        onEnterLog: 'LA MATRIARCA SE ARRANCA EL ABDOMEN. LAS CRÍAS QUE QUEDAN DENTRO DESPIERTAN CON HAMBRE.',
        onEnterShield: 10,
        intentSequence: [charge('Chillido de la colmena', 3, true), attack('Tijera de compuerta', 18, { statusType: 'VULNERABLE', statusValue: 1, icon: 'Sword' }), summon('Rompe un huevo', 'HULL_HATCHLING'), attack('Tormenta de patas', 6, { hits: 3 }), attack('Aplasta contra el mamparo', 20)]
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
    maxHp: 65,
    shield: 8,
    statuses: {},
    portrait: 'drone',
    sectorTier: 2,
    tags: ['striker'],
    rewards: { credits: 15, xp: 30 },
    quote: 'FIRMWARE ACTUALIZADO. ERRORES DEL MODELO ANTERIOR: CORREGIDOS.',
    intentSequence: [
      attack('Láser de supresión', 13),
      defend('Deflectores reforzados', 10),
      attack('Batería doble', 11, { hits: 2, statusType: 'SHOCK', statusValue: 1 })
    ]
  },
  {
    id: 'GANG_ENFORCER',
    name: 'Ejecutor de la Banda',
    title: 'Enjambre — Sicario de Calle Sobrecargado',
    maxHp: 78,
    shield: 4,
    statuses: {},
    portrait: 'striker',
    sectorTier: 2,
    tags: ['swarm', 'striker'],
    rewards: { credits: 18, xp: 32 },
    quote: 'En Neón no hay reglas, sólo munición.',
    intentSequence: [
      attack('Ráfaga de subfusil', 7, { hits: 3 }),
      attack('Culatazo de acero', 21, { statusType: 'VULNERABLE', statusValue: 1, icon: 'Sword' }),
      defend('Se parapeta tras un contenedor', 8)
    ]
  },
  {
    id: 'CORPO_MEDIC',
    name: 'Paramédico Corporativo',
    title: 'Apoyo — Unidad de Trauma de Nova Corp',
    maxHp: 72,
    shield: 6,
    statuses: {},
    portrait: 'medic',
    sectorTier: 2,
    tags: ['support'],
    rewards: { credits: 20, xp: 32 },
    quote: 'Activo el protocolo de trauma. Ninguno de mis activos cae hoy.',
    intentSequence: [
      healIntent('Inyecta coagulante de combate', 9, true),
      attack('Bisturí láser', 19, { statusType: 'WEAK', statusValue: 2 }),
      buff('Reparte estimulantes de combate', 'OVERCLOCK', 4, true)
    ]
  },
  {
    id: 'NEON_HACKER',
    name: 'Hacker de Neón',
    title: 'Control — Netrunner del Sub-Nivel',
    maxHp: 65,
    shield: 4,
    statuses: {},
    portrait: 'synth',
    sectorTier: 2,
    tags: ['controller'],
    rewards: { credits: 21, xp: 34 },
    quote: 'Tu córtex tiene puertos abiertos. Qué descuido.',
    intentSequence: [
      debuff('Inyecta ruido en tu neuro-enlace', 'SHOCK', 2),
      attack('Descarga de ICE negro', 18, { statusType: 'WEAK', statusValue: 2, icon: 'Zap' }),
      malware('Sube un troyano a tu mazo', 1),
      attack('Sobrecarga de sinapsis', 18, { statusType: 'VULNERABLE', statusValue: 1 })
    ]
  },
  {
    id: 'RIOT_MECH',
    name: 'Mecha Antidisturbios',
    title: 'Tanque — Blindado de Control de Masas',
    maxHp: 96,
    shield: 14,
    statuses: {},
    portrait: 'mech',
    sectorTier: 2,
    tags: ['tank'],
    rewards: { credits: 22, xp: 38 },
    quote: 'DISPERSAOS. ORDEN DE DISPERSIÓN FINAL EMITIDA.',
    intentSequence: [
      defend('Muro de escudos antidisturbios', 12, true),
      attack('Golpes de porra sónica', 13, { hits: 2 }),
      attack('Perforador de cerrojos', 16, { pierce: true })
    ]
  },
  {
    id: 'SYNTH_ASSASSIN',
    name: 'Asesino Sintético',
    title: 'Control — Espectro de la Corporación Nova',
    maxHp: 93,
    shield: 0,
    statuses: { CLOAK: 1 },
    portrait: 'assassin',
    sectorTier: 2,
    tags: ['controller', 'striker'],
    rewards: { credits: 24, xp: 40 },
    quote: 'Nunca escuchas el zumbido de la cuchilla monofilo.',
    intentSequence: [
      attack('Puñalada monofilo', 21, { icon: 'Sword' }),
      buff('Capa de invisibilidad óptica', 'CLOAK', 1, false, 'EyeOff'),
      attack('Corte a la yugular', 22, { pierce: true, statusType: 'VULNERABLE', statusValue: 1 })
    ]
  },
  {
    id: 'MALAKOR_GUARD',
    name: 'Guardia del Trono',
    title: 'Enjambre — Escolta Personal de Malakor',
    maxHp: 41,
    shield: 4,
    statuses: {},
    portrait: 'striker',
    sectorTier: 2,
    tags: ['swarm'],
    rewards: { credits: 8, xp: 20 },
    quote: 'Nadie llega al trono. Nadie.',
    intentSequence: [
      attack('Ráfaga de escolta', 6, { hits: 2 }),
      defend('Se cubre tras el trono', 6),
      attack('Culatazo de servo', 11)
    ]
  },
  {
    id: 'WAR_CHIMERA',
    name: 'Quimera Bio-Cibernética',
    title: 'ÉLITE II — Depredador Genético',
    maxHp: 198,
    shield: 14,
    statuses: {},
    isElite: true,
    portrait: 'chimera',
    sectorTier: 2,
    tags: ['elite', 'striker'],
    rewards: { credits: 59, xp: 100 },
    quote: '*GRUÑIDO METÁLICO RESONANDO EN LOS TÚNELES DE VENTILACIÓN*',
    intentSequence: [
      attack('Zarpazo monofilo', 16, { statusType: 'CORROSION', statusValue: 3, icon: 'Sword' }),
      attack('Tromba de garras', 7, { hits: 3 }),
      defend('Erige placas dérmicas', 12)
    ],
    phases: [
      {
        name: 'Instinto Depredador',
        hpThreshold: 1,
        intentSequence: [
          attack('Zarpazo monofilo', 16, { statusType: 'CORROSION', statusValue: 3, icon: 'Sword' }),
          attack('Tromba de garras', 7, { hits: 3 }),
          defend('Erige placas dérmicas', 12)
        ]
      },
      {
        name: 'Frenesí Genético',
        hpThreshold: 0.5,
        onEnterLog: 'LA QUIMERA DESGARRA SUS PROPIOS INHIBIDORES. EL FRENESÍ EMPIEZA.',
        onEnterStatuses: [{ type: 'OVERCLOCK', value: 6 }],
        intentSequence: [
          attack('Mordisco triturador de blindaje', 21, { pierce: true, statusType: 'VULNERABLE', statusValue: 1 }),
          attack('Descuartizamiento', 9, { hits: 3 }),
          charge('Adrenalina bestial', 6),
          attack('Embestida terminal', 22, { icon: 'Sword' })
        ]
      }
    ]
  },
  {
    id: 'WARLORD_MALAKOR',
    name: 'Señor de la Guerra Malakor',
    title: 'JEFE DE SECTOR II — Tirano de Neón',
    maxHp: 277,
    shield: 22,
    statuses: {},
    isBoss: true,
    portrait: 'boss_malakor',
    sectorTier: 2,
    tags: ['boss', 'striker'],
    rewards: { credits: 140, xp: 220 },
    quote: '¡Esta ciudad me pertenece, gusano! ¡Y tu chatarra decorará mi trono!',
    intentSequence: [
      attack('Lanzallamas pesado', 16, { statusType: 'BURN', statusValue: 3, icon: 'Flame' }),
      defend('Barrera hiperiónica de escuadra', 16, true),
      attack('Martillo de impacto de fusión', 22, { icon: 'Sword' }),
      attack('Metralla del trono', 13, { hits: 2 }),
      debuff('Rugido de intimidación', 'WEAK', 2)
    ],
    phases: [
      {
        name: 'Fase I: Tirano de Neón',
        hpThreshold: 1,
        intentSequence: [
          attack('Lanzallamas pesado', 16, { statusType: 'BURN', statusValue: 3, icon: 'Flame' }),
          defend('Barrera hiperiónica de escuadra', 16, true),
          attack('Martillo de impacto de fusión', 22, { icon: 'Sword' }),
          attack('Metralla del trono', 13, { hits: 2 }),
          debuff('Rugido de intimidación', 'WEAK', 2)
        ]
      },
      {
        name: 'Fase II: Furia de Neón',
        hpThreshold: 0.5,
        onEnterLog: 'MALAKOR ARRANCA SU PLACA PECTORAL: «¡ENTONCES MORIREMOS LOS DOS!»',
        onEnterShield: 15,
        intentSequence: [
          charge('Inyección de adrenalina de combate', 8),
          attack('Martillo en llamas', 23, { icon: 'Sword' }),
          charge('Purga los reguladores del exoesqueleto', 8),
          attack('Torbellino de acero', 16, { hits: 2 }),
          charge('Sobrecarga el reactor dorsal', 8),
          attack('EJECUCIÓN DEL TIRANO', 23, { statusType: 'BURN', statusValue: 4, icon: 'Flame' })
        ]
      }
    ]
  },
  // --- 3.0: second elite and second boss of the sector ---
  {
    id: 'NEON_RONIN',
    name: 'Ronin de Neón',
    title: 'ÉLITE II — Espada sin Contrato',
    maxHp: 166,
    shield: 6,
    statuses: { CLOAK: 2 },
    isElite: true,
    portrait: 'ronin',
    sectorTier: 2,
    tags: ['elite', 'controller'],
    rewards: { credits: 59, xp: 100 },
    quote: 'Desenfunda tú primero. Es la única ventaja que doy.',
    intentSequence: [attack('Corte de iai', 19, { pierce: true, icon: 'Sword' }), buff('Se funde con la lluvia', 'CLOAK', 2, false, 'EyeOff'), attack('Tres pétalos', 7, { hits: 3 })],
    phases: [
      {
        name: 'La Vaina',
        hpThreshold: 1,
        intentSequence: [attack('Corte de iai', 19, { pierce: true, icon: 'Sword' }), buff('Se funde con la lluvia', 'CLOAK', 2, false, 'EyeOff'), attack('Tres pétalos', 7, { hits: 3 })]
      },
      {
        name: 'La Hoja Desnuda',
        hpThreshold: 0.5,
        onEnterLog: 'EL RONIN TIRA LA VAINA AL AGUA. YA NO PIENSA GUARDAR LA ESPADA.',
        onEnterStatuses: [{ type: 'CLOAK', value: 2 }],
        intentSequence: [attack('Tajo de medianoche', 21, { statusType: 'VULNERABLE', statusValue: 1, icon: 'Sword' }), attack('Lluvia de acero', 8, { hits: 3 }), charge('Respira una sola vez', 7), attack('Último verso', 20, { pierce: true, icon: 'Skull' })]
      }
    ]
  },
  {
    id: 'MADAME_VESPER',
    name: 'Madame Vesper',
    title: 'JEFA DE SECTOR II — Cirujana del Sub-Nivel',
    maxHp: 267,
    shield: 14,
    statuses: {},
    isBoss: true,
    portrait: 'boss_vesper',
    sectorTier: 2,
    tags: ['boss', 'controller'],
    rewards: { credits: 140, xp: 220 },
    quote: 'No grites, querido. Aún no he decidido qué partes me quedo.',
    intentSequence: [debuff('Marca las líneas de corte', 'VULNERABLE', 2), attack('Ocho bisturíes', 6, { hits: 4 }), malware('Te cose algo dentro', 1), attack('Incisión profunda', 22, { pierce: true, icon: 'Sword' }), healIntent('Se remienda la cara', 12)],
    phases: [
      {
        name: 'Fase I: La Consulta',
        hpThreshold: 1,
        intentSequence: [debuff('Marca las líneas de corte', 'VULNERABLE', 2), attack('Ocho bisturíes', 6, { hits: 4 }), malware('Te cose algo dentro', 1), attack('Incisión profunda', 22, { pierce: true, icon: 'Sword' }), healIntent('Se remienda la cara', 12)]
      },
      {
        name: 'Fase II: La Autopsia',
        hpThreshold: 0.5,
        onEnterLog: 'LA PORCELANA SE PARTE Y DEBAJO NO HAY CARA. «QUÉ GROSERÍA», DICE ALGO.',
        onEnterShield: 14,
        onEnterStatuses: [{ type: 'OVERCLOCK', value: 5 }],
        intentSequence: [attack('Sierra de hueso', 25, { statusType: 'CORROSION', statusValue: 3, icon: 'Sword' }), attack('Vals de agujas', 6, { hits: 5 }), debuff('Anestesia', 'WEAK', 2), charge('Se limpia las manos', 7), attack('EXTRACCIÓN', 23, { pierce: true, icon: 'Skull' })]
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
    maxHp: 79,
    shield: 6,
    statuses: {},
    portrait: 'drone',
    sectorTier: 3,
    tags: ['swarm'],
    rewards: { credits: 15, xp: 45 },
    quote: 'MANTENIMIENTO DE LA ESFERA. TODA MASA AJENA SERÁ RECICLADA.',
    intentSequence: [
      attack('Cosecha de partículas', 7, { hits: 3 }),
      defend('Espejo de contención', 8),
      attack('Descarga iónica doble', 10, { hits: 2, statusType: 'SHOCK', statusValue: 1 })
    ]
  },
  {
    id: 'VOID_WRAITH',
    name: 'Espectro del Vacío',
    title: 'Control — Residuo Consciente del Colapso',
    maxHp: 110,
    shield: 0,
    statuses: { CLOAK: 2 },
    portrait: 'spectre',
    sectorTier: 3,
    tags: ['controller'],
    rewards: { credits: 19, xp: 50 },
    quote: '...FUIMOS TRIPULACIÓN... AHORA SOMOS GEOMETRÍA...',
    intentSequence: [
      attack('Caricia entrópica', 15, { pierce: true }),
      buff('Se desfasa del espacio real', 'CLOAK', 2, false, 'EyeOff'),
      attack('Desgarro dimensional', 18, { pierce: true, statusType: 'WEAK', statusValue: 2 })
    ]
  },
  {
    id: 'GRAVITY_ANCHOR',
    name: 'Ancla Gravitacional',
    title: 'Apoyo — Nodo de Amplificación de Masa',
    maxHp: 118,
    shield: 12,
    statuses: {},
    portrait: 'core',
    sectorTier: 3,
    tags: ['support'],
    rewards: { credits: 20, xp: 50 },
    quote: 'NODO DE MASA ESTABLE. AMPLIFICANDO UNIDADES ALIADAS.',
    intentSequence: [
      buff('Amplifica la masa del grupo', 'OVERCLOCK', 5, true),
      attack('Pulso de marea', 28, { statusType: 'VULNERABLE', statusValue: 1 }),
      attack('Cizalla gravitatoria', 16, { hits: 2 }),
      defend('Pozo gravitatorio compartido', 12, true)
    ]
  },
  {
    id: 'SOLAR_REVENANT',
    name: 'Renacido Solar',
    title: 'Atacante Pesado — Ingeniero Fundido con el Reactor',
    maxHp: 137,
    shield: 8,
    statuses: {},
    portrait: 'construct',
    sectorTier: 3,
    tags: ['striker'],
    rewards: { credits: 22, xp: 55 },
    quote: 'ARDO DESDE HACE CUATROCIENTOS AÑOS. ACOMPÁÑAME.',
    intentSequence: [
      attack('Latigazo de corona', 22, { statusType: 'BURN', statusValue: 3, icon: 'Flame' }),
      charge('Absorbe radiación del reactor', 7),
      attack('ERUPCIÓN SOLAR', 32, { statusType: 'BURN', statusValue: 3, icon: 'Flame' })
    ]
  },
  {
    id: 'DYSON_WARDEN',
    name: 'Guardián Dyson',
    title: 'Tanque — Custodio del Manto de Contención',
    maxHp: 157,
    shield: 20,
    statuses: {},
    portrait: 'bastion',
    sectorTier: 3,
    tags: ['tank'],
    rewards: { credits: 23, xp: 55 },
    quote: 'EL MANTO NO SE ABRE. NUNCA SE ABRIÓ. NUNCA SE ABRIRÁ.',
    intentSequence: [
      defend('Sella el mamparo estelar', 18, true),
      attack('Martillos de contención', 14, { hits: 2 }),
      attack('Lanza de anclaje', 23, { pierce: true, statusType: 'CORROSION', statusValue: 3 })
    ]
  },
  {
    id: 'HELION_JUGGERNAUT',
    name: 'Juggernaut Helión',
    title: 'Atacante Pesado — Máquina de Asedio Estelar',
    maxHp: 241,
    shield: 18,
    statuses: {},
    portrait: 'juggernaut',
    sectorTier: 3,
    tags: ['striker'],
    rewards: { credits: 25, xp: 60 },
    quote: 'MASA CRÍTICA ALCANZADA. AVANZANDO.',
    intentSequence: [
      attack('Pisotón de asedio', 32, { icon: 'Sword' }),
      attack('Cañones gemelos', 17, { hits: 2 }),
      charge('Enciende los propulsores de carga', 5),
      attack('IMPACTO HELIÓN', 40, { pierce: true, icon: 'Sword' })
    ]
  },
  {
    id: 'STELLAR_COLOSSUS',
    name: 'Coloso Guardián Estelar',
    title: 'ÉLITE III — Constructo Ancestral',
    maxHp: 360,
    shield: 25,
    statuses: {},
    isElite: true,
    portrait: 'colossus',
    sectorTier: 3,
    tags: ['elite', 'tank'],
    rewards: { credits: 55, xp: 130 },
    quote: 'DIRECTIVA ANCESTRAL: EL HORIZONTE DE SUCESOS NO DEBE SER PERTURBADO.',
    intentSequence: [
      defend('Condensa blindaje estelar', 20),
      attack('Rayo iónico de neutrones', 28, { statusType: 'SHOCK', statusValue: 2, icon: 'Zap' }),
      attack('Barrido de plasma estelar', 34, { statusType: 'VULNERABLE', statusValue: 1, icon: 'Flame' })
    ],
    phases: [
      {
        name: 'Vigilia Ancestral',
        hpThreshold: 1,
        intentSequence: [
          defend('Condensa blindaje estelar', 20),
          attack('Rayo iónico de neutrones', 28, { statusType: 'SHOCK', statusValue: 2, icon: 'Zap' }),
          attack('Barrido de plasma estelar', 34, { statusType: 'VULNERABLE', statusValue: 1, icon: 'Flame' })
        ]
      },
      {
        name: 'Núcleo Expuesto',
        hpThreshold: 0.5,
        onEnterLog: 'EL BLINDAJE DEL COLOSO SE ABRE Y SU NÚCLEO ESTELAR QUEDA AL DESNUDO.',
        onEnterShield: 20,
        intentSequence: [
          attack('Puños de fusión', 20, { hits: 2 }),
          charge('Comprime su núcleo estelar', 8),
          attack('Lanza de neutrones', 34, { pierce: true }),
          attack('Colapso de armadura', 40, { statusType: 'VULNERABLE', statusValue: 2 })
        ]
      }
    ]
  },
  {
    id: 'SINGULARITY_CORE',
    name: 'El Núcleo de la Singularidad',
    title: 'JEFE FINAL — El Ojo del Vacío Absoluto',
    maxHp: 544,
    shield: 30,
    statuses: {},
    isBoss: true,
    portrait: 'boss_singularity',
    sectorTier: 3,
    tags: ['boss'],
    rewards: { credits: 200, xp: 300 },
    quote: 'TODO LO QUE EXISTE RETORNA AL CERO CUÁNTICO.',
    intentSequence: [
      attack('Fisura gravitacional', 28, { statusType: 'CORROSION', statusValue: 3 }),
      defend('Horizonte de sucesos defensivo', 22),
      attack('Fuerzas de marea', 18, { hits: 2 }),
      debuff('Distorsiona tu percepción', 'VULNERABLE', 2)
    ],
    phases: [
      {
        name: 'Fase I: Horizonte Estable',
        hpThreshold: 1,
        intentSequence: [
          attack('Fisura gravitacional', 28, { statusType: 'CORROSION', statusValue: 3 }),
          defend('Horizonte de sucesos defensivo', 22),
          attack('Fuerzas de marea', 18, { hits: 2 }),
          debuff('Distorsiona tu percepción', 'VULNERABLE', 2)
        ]
      },
      {
        name: 'Fase II: Distorsión Gravitacional',
        hpThreshold: 0.66,
        onEnterLog: 'EL NÚCLEO SE PLIEGA SOBRE SÍ MISMO. LA GRAVEDAD DEJA DE OBEDECER.',
        onEnterShield: 20,
        intentSequence: [
          attack('Latigazo de horizonte', 36, { statusType: 'SHOCK', statusValue: 2, icon: 'Zap' }),
          attack('Cizalla de marea', 22, { hits: 2, pierce: true }),
          charge('Devora luz del reactor', 10),
          attack('Anillo de acreción', 36, { statusType: 'VULNERABLE', statusValue: 1 })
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
          attack('COLAPSO GRAVITACIONAL', 51, { pierce: true, icon: 'Skull' }),
          attack('Rescoldo de materia oscura', 23, { statusType: 'CORROSION', statusValue: 4 }),
          attack('Mareas de acreción', 19, { hits: 2 })
        ]
      }
    ]
  },
  // --- 3.0: second elite and second boss of the sector ---
  {
    id: 'ECLIPSE_SERAPH',
    name: 'Serafín del Eclipse',
    title: 'ÉLITE III — Ángel de Mantenimiento',
    maxHp: 357,
    shield: 18,
    statuses: {},
    isElite: true,
    portrait: 'seraph',
    sectorTier: 3,
    tags: ['elite', 'striker'],
    rewards: { credits: 55, xp: 130 },
    quote: 'NO TEMAS. ESTO TAMBIÉN ESTABA PREVISTO.',
    intentSequence: [debuff('Anuncia tu nombre', 'VULNERABLE', 2), attack('Seis alas de cristal', 8, { hits: 6 }), attack('Lanza de luz blanca', 38, { statusType: 'BURN', statusValue: 3, icon: 'Flame' }), defend('Pliega los espejos', 18)],
    phases: [
      {
        name: 'Anunciación',
        hpThreshold: 1,
        intentSequence: [debuff('Anuncia tu nombre', 'VULNERABLE', 2), attack('Seis alas de cristal', 8, { hits: 6 }), attack('Lanza de luz blanca', 38, { statusType: 'BURN', statusValue: 3, icon: 'Flame' }), defend('Pliega los espejos', 18)]
      },
      {
        name: 'Eclipse Total',
        hpThreshold: 0.5,
        onEnterLog: 'EL ANILLO SE CIERRA TRAS SU CABEZA. YA NO QUEDA LUZ QUE NO SEA SUYA.',
        onEnterShield: 16,
        intentSequence: [attack('Plumas de espejo negro', 9, { hits: 5 }), charge('Contiene el sol', 9), attack('Juicio', 40, { icon: 'Skull' }), attack('Mirada sin rostro', 30, { statusType: 'SHOCK', statusValue: 2, icon: 'Zap' })]
      }
    ]
  },
  {
    id: 'CHOIR_VOICE',
    name: 'Voz Desprendida',
    title: 'Coro — Solista',
    maxHp: 52,
    shield: 0,
    statuses: { CLOAK: 1 },
    portrait: 'spectre',
    sectorTier: 3,
    isSummon: true,
    tags: ['swarm'],
    rewards: { credits: 1, xp: 4 },
    quote: '...¿SIGUES AHÍ?...',
    intentSequence: [attack('Nota sostenida', 13), attack('Falsete', 8, { hits: 2 })]
  },
  {
    id: 'CREW_CHOIR',
    name: 'El Coro',
    title: 'JEFE FINAL — La Tripulación al Completo',
    maxHp: 539,
    shield: 24,
    statuses: {},
    isBoss: true,
    portrait: 'boss_choir',
    sectorTier: 3,
    tags: ['boss', 'summoner'],
    rewards: { credits: 200, xp: 300 },
    quote: 'FALTABAS TÚ. TE HEMOS GUARDADO EL SITIO.',
    intentSequence: [malware('Te enseñan la letra', 1), attack('Primer estribillo', 15, { hits: 3 }), attack('Mil manos', 35, { statusType: 'WEAK', statusValue: 2 }), defend('Cierran las filas', 22)],
    phases: [
      {
        name: 'Fase I: Ensayo',
        hpThreshold: 1,
        intentSequence: [malware('Te enseñan la letra', 1), attack('Primer estribillo', 15, { hits: 3 }), attack('Mil manos', 35, { statusType: 'WEAK', statusValue: 2 }), defend('Cierran las filas', 22)]
      },
      {
        name: 'Fase II: Polifonía',
        hpThreshold: 0.66,
        onEnterLog: 'LOS CASCOS SE ABREN UNO A UNO. CADA BOCA CANTA UNA NOTA DISTINTA DE LA MISMA PALABRA.',
        onEnterShield: 16,
        intentSequence: [summon('Una voz se separa del grupo', 'CHOIR_VOICE'), attack('Canon a cuatro voces', 13, { hits: 4 }), debuff('Te llaman por tu nombre', 'VULNERABLE', 2), attack('Mil manos', 39, { statusType: 'SHOCK', statusValue: 1, icon: 'Zap' })]
      },
      {
        name: 'Fase III: Final',
        hpThreshold: 0.33,
        onEnterLog: 'EL CORO TOMA AIRE. NUEVE AÑOS DE SILENCIO CABEN EN ESA PAUSA.',
        onEnterShield: 14,
        intentSequence: [charge('Crescendo', 6, true), attack('Segundo estribillo', 15, { hits: 4 }), charge('Crescendo', 6, true), attack('LA ÚLTIMA NOTA', 50, { icon: 'Skull' }), attack('Eco', 20, { statusType: 'CORROSION', statusValue: 4 })]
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
    'EL OJO SE ABRE POR COMPLETO. ECHO-4: «TRES CARGAS. TE AVISO EN LA TERCERA.»';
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
  ...PROLOGUE,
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
