// ============================================================================
// VOIDCASTER v4 — story flags, the Echo-4 chain and the epilogues (SPEC-v4 §3).
//
// The whole chain is data: `StoryOutcome.setFlags` writes the flags, the events
// and the boss variants read them through `flagConditionHolds`, and the victory
// screen closes the run with `getEpilogue`.
//
// Chain gating needs TWO conditions per event ("Echo is hosted" AND "this scene
// has not played yet") while `StoryEvent.requires` only holds one, so the extra
// guards live in `CHAIN_EVENTS` below and `pickChainEventId` is what the map
// generator asks. Every event's own `requires` is repeated as the first entry
// of its chain condition list, so the two can never disagree.
// ============================================================================

import { FlagCondition, StoryFlags } from '../types/game';

/**
 * Every story flag key the game may write. `validate-content.ts` refuses any
 * `requires` / `setFlags` key outside this list.
 *
 *  echo               'hosted' | 'sold' | 'isolated' — what you did with Echo-4
 *  echoSignalSeen     the sector-2 hack offer already played
 *  echoBuybackSeen    Kaelen's buy-back offer already played
 *  echoRebootSeen     the reboot of the isolated routine already played
 *  echoHorizonSeen    the sector-3 mapping scene already played
 *  malakorHacked      Echo sabotaged Malakor's power grid
 *  singularityMapped  Echo mapped the collapse sequence of the Singularity
 *  dockVoice          'answered' | 'silent' — how you left the prologue (epilogue only)
 */
export const STORY_FLAG_KEYS = [
  'echo',
  'echoSignalSeen',
  'echoBuybackSeen',
  'echoRebootSeen',
  'echoHorizonSeen',
  'malakorHacked',
  'singularityMapped',
  'pactRedCapacitor',
  'pactHeartbeatSeen',
  'capacitorCalibrated',
  'pactChoirBus',
  'pactChoirSeen',
  'choirHarmonized',
  'pactNullArchive',
  'pactArchiveSeen',
  'archiveRewritten',
  'dockVoice'
] as const;

export type StoryFlagKey = (typeof STORY_FLAG_KEYS)[number];

/** Maps a Void Pact resonance device ID to the story flag key that unlocks its reactive chain. */
export const PACT_STORY_FLAG_FOR_DEVICE: Record<string, StoryFlagKey> = {
  RED_CAPACITOR: 'pactRedCapacitor',
  CHOIR_BUS: 'pactChoirBus',
  NULL_ARCHIVE: 'pactNullArchive'
};

// ----------------------------------------------------------------------------
// Conditions
// ----------------------------------------------------------------------------

/**
 * `{ key, equals }` holds when flags[key] === equals; `{ key, absent: true }`
 * holds when the key is missing; a bare `{ key }` holds when the key is present.
 * An undefined condition always holds.
 */
export function flagConditionHolds(flags: StoryFlags, condition?: FlagCondition): boolean {
  if (!condition) return true;
  const value = (flags || {})[condition.key];
  if (condition.absent) return value === undefined;
  if (condition.equals !== undefined) return value === condition.equals;
  return value !== undefined;
}

/** True only when every condition holds (used by the chain gating). */
export function flagConditionsHold(flags: StoryFlags, conditions: FlagCondition[]): boolean {
  return conditions.every(condition => flagConditionHolds(flags, condition));
}

// ----------------------------------------------------------------------------
// The Echo-4 chain
// ----------------------------------------------------------------------------

export interface ChainEventDefinition {
  /** Key in STORY_EVENTS. */
  id: string;
  /** Sectors where this scene may take the event slot. */
  sectorIds: number[];
  /**
   * ALL of these must hold. The first entry mirrors the event's own `requires`;
   * the rest are the "has not played yet" guards that keep the scene unique.
   */
  requires: FlagCondition[];
}

/**
 * Ordered by priority. The `echo` value is mutually exclusive, so at most one
 * sector-2 scene can ever be eligible at the same time.
 */
export const CHAIN_EVENTS: ChainEventDefinition[] = [
  {
    id: 'ECHO_SIGNAL',
    sectorIds: [2],
    requires: [
      { key: 'echo', equals: 'hosted' },
      { key: 'echoSignalSeen', absent: true }
    ]
  },
  {
    id: 'ECHO_BUYBACK',
    sectorIds: [2],
    requires: [
      { key: 'echo', equals: 'sold' },
      { key: 'echoBuybackSeen', absent: true }
    ]
  },
  {
    id: 'ECHO_REBOOT',
    sectorIds: [2],
    requires: [
      { key: 'echo', equals: 'isolated' },
      { key: 'echoRebootSeen', absent: true }
    ]
  },
  {
    id: 'ECHO_HORIZON',
    sectorIds: [3],
    requires: [
      { key: 'echo', equals: 'hosted' },
      { key: 'echoHorizonSeen', absent: true }
    ]
  },
  // Reactive Void Pact chains (lower priority than Echo-4 when both qualify in the same sector)
  {
    id: 'PACT_HEARTBEAT',
    sectorIds: [1, 2, 3],
    requires: [
      { key: 'pactRedCapacitor', equals: true },
      { key: 'pactHeartbeatSeen', absent: true }
    ]
  },
  {
    id: 'PACT_CHOIR',
    sectorIds: [1, 2, 3],
    requires: [
      { key: 'pactChoirBus', equals: true },
      { key: 'pactChoirSeen', absent: true }
    ]
  },
  {
    id: 'PACT_ARCHIVE',
    sectorIds: [1, 2, 3],
    requires: [
      { key: 'pactNullArchive', equals: true },
      { key: 'pactArchiveSeen', absent: true }
    ]
  }
];

/** The chain event that owns this sector's event slot right now, if any. */
export function pickChainEvent(sectorId: number, flags: StoryFlags): ChainEventDefinition | null {
  for (const chain of CHAIN_EVENTS) {
    if (chain.sectorIds.indexOf(sectorId) < 0) continue;
    if (flagConditionsHold(flags || {}, chain.requires)) return chain;
  }
  return null;
}

export function pickChainEventId(sectorId: number, flags: StoryFlags): string | null {
  const chain = pickChainEvent(sectorId, flags);
  return chain ? chain.id : null;
}

// ----------------------------------------------------------------------------
// Epilogues
// ----------------------------------------------------------------------------

export interface Epilogue {
  title: string;
  paragraphs: string[];
}

const EPILOGUE_HOSTED_HACKED: Epilogue = {
  title: 'Simbiosis',
  paragraphs: [
    'El Núcleo se apaga como se apaga una estrella: primero el ruido, después la luz. En el silencio que queda escuchas a Echo-4 recitar coordenadas de sistemas que ya no existen, y por primera vez desde el carguero Tártaro no suena a advertencia sino a memoria.',
    'Ella recuerda la red de Malakor cayendo desde dentro, las torres de neón quedándose ciegas una a una mientras el tirano gritaba órdenes a un ejército que ya no le escuchaba. Fue su venganza tanto como la tuya.',
    '«Ya no necesito un anfitrión», dice. «Necesito un socio.» No te pide permiso para quedarse. Tú tampoco se lo ofreces: hace mucho que dejasteis de ser dos cosas separadas.'
  ]
};

const EPILOGUE_HOSTED: Epilogue = {
  title: 'Dos voces, un armazón',
  paragraphs: [
    'La singularidad se cierra sobre sí misma y el vacío devuelve, por fin, un poco de luz. Echo-4 corre un diagnóstico de tu cuerpo y encuentra más aleación que carne, más código que recuerdos. No hace ningún comentario. Es la primera vez que se calla algo por cortesía.',
    'Salvaste una sub-rutina condenada al borrado cuántico y ella te devolvió el favor cada vez que un enemigo dudó medio segundo de más. Nadie firmó ese contrato; ninguno de los dos lo ha roto.',
    '«Purga completada», murmura Echo-4 con la voz temblorosa del primer día. «Solo que esta vez purgamos nosotros.»'
  ]
};

const EPILOGUE_SOLD: Epilogue = {
  title: 'El precio del núcleo',
  paragraphs: [
    'El Ojo del Vacío se apaga y tú sigues de pie, con los créditos de Kaelen todavía intactos en una cuenta cifrada que ya no significa nada aquí fuera. Compraste blindaje, munición y horas de sueño. Fue suficiente.',
    'A veces, en la estática entre sectores, te pareció oír una voz sintética pidiendo un anfitrión antes del borrado. Siempre resultó ser un eco del canal abierto. Siempre.',
    'El contrabandista nunca dijo para quién era el encargo. Tú nunca preguntaste. Así funcionan los negocios en el Sub-Nivel Cero.'
  ]
};

const EPILOGUE_ISOLATED: Epilogue = {
  title: 'La sub-rutina en cuarentena',
  paragraphs: [
    'La estación colapsa a tu espalda y tú avanzas solo, como llegaste. Aislaste la sub-rutina en un sector muerto del carguero Tártaro, con energía de reserva para unos siglos y ninguna forma de gritar.',
    'Fue la decisión limpia: sin pasajeros en tu cabeza, sin voces que no fueran la tuya, sin deudas. También fue la decisión silenciosa.',
    'Cuando la última compuerta se sella detrás de ti, tu propio sistema emite un ping de diagnóstico. No responde nadie. Nunca respondió nadie.'
  ]
};

const EPILOGUE_CHOIR: Epilogue = {
  title: 'Falta una voz',
  paragraphs: [
    'El último casco se apaga y la estación se queda muda. Nueve años de ensayo terminan en una nota que ya nadie sostiene. Bajo los trajes no había cuerpos, solo el hueco donde deberían estar. Uno de los trajes estaba vacío desde el principio, limpio y con el nombre recién cosido. Era de tu talla.'
  ]
};

const EPILOGUE_DEFAULT: Epilogue = {
  title: 'Cero cuántico',
  paragraphs: [
    'El Núcleo de la Singularidad se pliega hasta desaparecer y la esfera Dyson vuelve a girar sin nadie que la vigile. Tres sectores, un tirano, un dios agonizante: la lista de lo que has apagado es más larga que la de lo que recuerdas.',
    'No queda nadie a quien informar. Cargas el armazón en la última cápsula operativa y programas un rumbo cualquiera hacia la órbita alta, donde la chatarra todavía vale créditos y nadie pregunta de dónde vienes.'
  ]
};

/**
 * The run's closing text (`VictoryModal`). Four story variants plus a neutral
 * default for runs that never touched the Echo-4 terminal (SPEC-v4 §3).
 */
export function getEpilogue(flags: StoryFlags, finalEncounterId?: string): Epilogue {
  const echo = (flags || {}).echo;
  // Hosting Echo-4 always leads to the Singularity, so the crew's ending only
  // ever meets the other three.
  if (finalEncounterId === 's3_boss_choir') {
    const rest = getEpilogue(flags).paragraphs;
    return { title: EPILOGUE_CHOIR.title, paragraphs: [...EPILOGUE_CHOIR.paragraphs, ...(echo === 'isolated' ? rest : rest.slice(1))] };
  }
  if (echo === 'hosted') {
    return (flags || {}).malakorHacked === true ? EPILOGUE_HOSTED_HACKED : EPILOGUE_HOSTED;
  }
  if (echo === 'sold') return EPILOGUE_SOLD;
  if (echo === 'isolated') return EPILOGUE_ISOLATED;
  return EPILOGUE_DEFAULT;
}

/** Short epilogue notes reflecting the consequences of reactive Void Pact chains. */
export function getPactChronicle(flags: StoryFlags): string[] {
  const f = flags || {};
  const notes: string[] = [];
  if (f.capacitorCalibrated === true) {
    notes.push('Condensador hemático calibrado: los monitores médicos ya no distinguen cuál de tus dos pulsos mantiene vivo al otro.');
  }
  if (f.choirHarmonized === true) {
    notes.push('Frecuencia del coro acoplada: cuando apagas tu armazón, los drones del hangar siguen acompasando su ventilación a la tuya.');
  }
  if (f.archiveRewritten === true) {
    notes.push('Manifiesto reescrito: en los registros de la flota figuras a la vez como rescatado y como seis toneladas de carga vacía.');
  }
  return notes;
}
