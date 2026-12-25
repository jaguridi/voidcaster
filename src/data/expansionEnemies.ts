// Enemies of the two expansions. Budgets sit between the sectors of the original run:
// the first sector of a story is met with a starting deck, the second with half a run behind you.
import type { EnemyIntent, EnemyPhase, EnemyTemplate, StatusEffectState } from '../types/game';
import { attack, buff, charge, debuff, defend, healIntent, malware, mirror, summon } from './intents';

const phase = (name: string, hpThreshold: number, intentSequence: EnemyIntent[], onEnter: { log?: string; shield?: number; statuses?: StatusEffectState[] } = {}): EnemyPhase => ({
  name, hpThreshold, intentSequence, onEnterLog: onEnter.log, onEnterShield: onEnter.shield, onEnterStatuses: onEnter.statuses
});
type Body = Omit<EnemyTemplate, 'intentSequence' | 'sectorTier' | 'statuses' | 'shield'> & { shield?: number; statuses?: EnemyTemplate['statuses'] };
const plain = (sectorTier: number, body: Body, intentSequence: EnemyIntent[]): EnemyTemplate => ({ shield: 0, statuses: {}, ...body, sectorTier, intentSequence });
/** Elites and bosses open with their first phase. */
const phased = (sectorTier: number, body: Body, phases: EnemyPhase[]): EnemyTemplate => ({ shield: 0, statuses: {}, ...body, sectorTier, intentSequence: phases[0].intentSequence, phases });

// ============================================================================
// SECTOR 11 — Estación Batial (La Fosa)
// ============================================================================
const SECTOR_11: EnemyTemplate[] = [
  plain(11, {
    id: 'HOLLOW_DIVER', name: 'Buzo Hueco', title: 'Atacante — Traje de Gran Cota', maxHp: 46, shield: 4, portrait: 'cyborg', tags: ['striker'],
    rewards: { credits: 20, xp: 28 }, quote: '*Dentro del casco, el agua llega justo a la altura de los ojos.*'
  }, [
    attack('Gancho de lastre', 8, { statusType: 'PRESSURE', statusValue: 2 }),
    defend('Cierra las válvulas', 7),
    attack('Botas de plomo', 13)
  ]),
  plain(11, {
    id: 'HULL_LAMPREY', name: 'Lamprea de Casco', title: 'Enjambre — Parásito de Juntas', maxHp: 30, portrait: 'swarm', tags: ['swarm'],
    rewards: { credits: 13, xp: 20 }, quote: '*Lo que se oye rascar no está en la pared. Es la pared.*'
  }, [
    attack('Se aferra', 3, { hits: 3 }),
    attack('Raspa el blindaje', 6, { statusType: 'CORROSION', statusValue: 2 }),
    attack('Dentellada', 5, { hits: 2 })
  ]),
  plain(11, {
    id: 'SONAR_JELLY', name: 'Medusa Sonar', title: 'Control — Baliza Viva', maxHp: 36, statuses: { CLOAK: 1 }, portrait: 'spectre', tags: ['controller'],
    rewards: { credits: 17, xp: 24 }, quote: 'Pulso. Pausa. Pulso. Es tu ritmo cardíaco.'
  }, [
    debuff('Pulso de localización', 'PRESSURE', 3),
    attack('Filamentos', 7, { statusType: 'SHOCK', statusValue: 1 }),
    buff('Se vuelve transparente', 'CLOAK', 1, false, 'EyeOff'),
    attack('Descarga', 10)
  ]),
  plain(11, {
    id: 'BALLAST_CRAB', name: 'Cangrejo de Lastre', title: 'Tanque — Grúa con Hambre', maxHp: 58, shield: 10, portrait: 'turret', tags: ['tank'],
    rewards: { credits: 23, xp: 30 }, quote: 'CARGA MÁXIMA: SESENTA TONELADAS. PINZA LIBRE.'
  }, [
    defend('Se encoge en el caparazón', 10),
    attack('Pinza hidráulica', 13),
    attack('Perfora la junta', 9, { pierce: true, statusType: 'PRESSURE', statusValue: 1 })
  ]),
  plain(11, {
    id: 'TETHER_DRONE', name: 'Dron de Amarre', title: 'Apoyo — Cuida del Cable', maxHp: 36, shield: 4, portrait: 'drone', tags: ['support'],
    rewards: { credits: 18, xp: 26 }, quote: 'TENSIÓN DEL CABLE: ANÓMALA. ALGO TIRA DESDE EL OTRO EXTREMO.'
  }, [
    defend('Extiende redes de contención', 5, true),
    attack('Recoge cable', 7, { statusType: 'PRESSURE', statusValue: 1 }),
    healIntent('Sella fugas', 5, true)
  ]),
  plain(11, {
    id: 'LAMPREY_FRY', name: 'Cría de Lamprea', title: 'Enjambre — Recién Suelta', maxHp: 14, portrait: 'swarm', isSummon: true, tags: ['swarm'],
    rewards: { credits: 1, xp: 2 }, quote: '*Aún no tiene ojos. No los va a tener.*'
  }, [attack('Mordisco', 5), attack('Se enrosca', 3, { statusType: 'PRESSURE', statusValue: 1 })]),
  phased(11, {
    id: 'DIVING_BELL', name: 'La Campana', title: 'ÉLITE — Cápsula de Descenso 3', maxHp: 126, shield: 12, isElite: true, portrait: 'bastion', tags: ['elite', 'tank'],
    rewards: { credits: 52, xp: 80 }, quote: '*Alguien golpea desde dentro. Tres veces. Luego tres veces más.*'
  }, [
    phase('Descenso', 1, [debuff('Inunda la esclusa', 'PRESSURE', 3), attack('Golpe de badajo', 17), defend('Cierra la escotilla', 12), attack('Tañido', 7, { hits: 2 })]),
    phase('Grieta', 0.5, [attack('Tañido partido', 8, { hits: 2, statusType: 'PRESSURE', statusValue: 1 }), charge('Se inclina sobre ti', 5), attack('Caída libre', 19, { icon: 'Skull' })],
      { log: 'EL CRISTAL DE LA CAMPANA SE RAJA DE LADO A LADO. YA NO HAY NADIE GOLPEANDO.', shield: 10 })
  ]),
  phased(11, {
    id: 'LAMPREY_MOTHER', name: 'Madre de Lampreas', title: 'ÉLITE — Nido en el Conducto 9', maxHp: 118, isElite: true, portrait: 'swarm', tags: ['elite', 'summoner'],
    rewards: { credits: 52, xp: 80 }, quote: '*Tiene más bocas que motivos para abrirlas.*'
  }, [
    phase('El Nido', 1, [summon('Suelta una cría', 'LAMPREY_FRY'), attack('Corona de dientes', 5, { hits: 3 }), attack('Succión', 13, { statusType: 'CORROSION', statusValue: 2 })]),
    phase('El Hambre', 0.5, [attack('Corona abierta', 6, { hits: 3 }), summon('Suelta otra cría', 'LAMPREY_FRY'), attack('Se traga el conducto', 18, { statusType: 'PRESSURE', statusValue: 2 })],
      { log: 'EL CONDUCTO SE ESTREMECE. LA MADRE HA DEJADO DE PROTEGER EL NIDO: AHORA LO EMPUJA HACIA TI.', statuses: [{ type: 'OVERCLOCK', value: 4 }] })
  ]),
  phased(11, {
    id: 'DIVE_MASTER', name: 'Maestra de Inmersión Noor', title: 'JEFA DE SECTOR — La Que Corta los Cables', maxHp: 196, shield: 12, isBoss: true, portrait: 'boss_malakor', tags: ['boss', 'striker'],
    rewards: { credits: 130, xp: 210 }, quote: 'He bajado a catorce personas. Subí a una. No era ninguna de las catorce.'
  }, [
    phase('Fase I: Protocolo de Descenso', 1, [debuff('Abre las válvulas de tu traje', 'PRESSURE', 3), attack('Arpón de servicio', 14, { pierce: true }), defend('Se ancla al suelo', 14), attack('Golpe de botella', 8, { hits: 2 })]),
    phase('Fase II: Sin Cable', 0.5, [attack('Corta tu cable', 19, { statusType: 'PRESSURE', statusValue: 2 }), charge('Respira por última vez', 6), attack('Lluvia de pernos', 6, { hits: 3 }), attack('TODO EL AIRE', 22, { icon: 'Skull' })],
      { log: 'NOOR SUELTA SU PROPIO MOSQUETÓN. «SI SUBES TÚ, SUBE ESO CONTIGO. PREFIERO QUE NO SUBA NADIE.»', shield: 14 })
  ])
];

// ============================================================================
// SECTOR 12 — El Fondo (La Fosa)
// ============================================================================
const SECTOR_12: EnemyTemplate[] = [
  plain(12, {
    id: 'ABYSSAL_ANGLER', name: 'Rape Abisal', title: 'Atacante Pesado — Luz con Dientes', maxHp: 104, portrait: 'juggernaut', tags: ['striker'],
    rewards: { credits: 28, xp: 50 }, quote: '*Una linterna de rescate se balancea en la oscuridad. Parpadea tu nombre en morse.*'
  }, [
    debuff('Enciende el señuelo', 'VULNERABLE', 2),
    attack('Cierra la mandíbula', 23, { icon: 'Skull' }),
    attack('Sacude la presa', 9, { hits: 2 })
  ]),
  plain(12, {
    id: 'VENT_WORM', name: 'Gusano de Fumarola', title: 'Atacante — Vive en el Hervor', maxHp: 86, shield: 6, portrait: 'construct', tags: ['striker'],
    rewards: { credits: 25, xp: 46 }, quote: '*El sedimento tiembla. Después sube.*'
  }, [
    attack('Chorro hirviente', 13, { statusType: 'BURN', statusValue: 3, icon: 'Flame' }),
    defend('Se retrae en la chimenea', 10),
    attack('Surge del sedimento', 19)
  ]),
  plain(12, {
    id: 'DROWNED_ECHO', name: 'Voz Ahogada', title: 'Control — Lo Que Queda en el Cable', maxHp: 66, statuses: { CLOAK: 1 }, portrait: 'spectre', tags: ['controller'],
    rewards: { credits: 23, xp: 44 }, quote: '«Aquí inmersión, ¿me recibe? Aquí inmersión, ¿me recibe?»'
  }, [
    attack('Repite tu voz', 12, { statusType: 'WEAK', statusValue: 1 }),
    debuff('Te pide que bajes', 'PRESSURE', 3),
    attack('Te llama desde abajo', 15, { pierce: true })
  ]),
  plain(12, {
    id: 'BONE_CORAL', name: 'Coral de Hueso', title: 'Apoyo — Arrecife que Crece', maxHp: 92, shield: 14, portrait: 'core', tags: ['support', 'tank'],
    rewards: { credits: 26, xp: 46 }, quote: '*No es piedra. Han pasado lista: faltan doce tripulantes y hay doce ramas.*'
  }, [
    defend('Extiende el arrecife', 10, true),
    attack('Esquirlas', 6, { hits: 3 }),
    healIntent('Calcifica las heridas', 8, true),
    attack('Espolón', 18, { pierce: true })
  ]),
  plain(12, {
    id: 'BLIND_SHOAL', name: 'Banco Ciego', title: 'Enjambre — Mil Cuerpos, una Dirección', maxHp: 74, portrait: 'swarm', tags: ['swarm'],
    rewards: { credits: 23, xp: 44 }, quote: '*Giran todos a la vez. Siempre un instante antes de que te muevas.*'
  }, [
    attack('Mil bocas', 4, { hits: 4 }),
    attack('Remolino', 5, { hits: 3, statusType: 'PRESSURE', statusValue: 1 }),
    buff('Cierra la formación', 'OVERCLOCK', 3)
  ]),
  plain(12, {
    id: 'LEARNED_VOICE', name: 'Voz Aprendida', title: 'La Que Escucha — Una de Tantas', maxHp: 38, portrait: 'spectre', isSummon: true, tags: ['swarm'],
    rewards: { credits: 1, xp: 4 }, quote: '«Soy yo. Ábreme.»'
  }, [attack('Dice tu nombre', 10), debuff('Lo dice mejor que tú', 'PRESSURE', 2)]),
  phased(12, {
    id: 'PRESSURE_WARDEN', name: 'Guardián de la Cota', title: 'ÉLITE — Mamparo Once Mil', maxHp: 236, shield: 18, isElite: true, portrait: 'colossus', tags: ['elite', 'tank'],
    rewards: { credits: 60, xp: 125 }, quote: 'PROFUNDIDAD NO AUTORIZADA. IGUALANDO PRESIONES.'
  }, [
    phase('Contención', 1, [defend('Refuerza las cuadernas', 16), attack('Prensa hidráulica', 23, { statusType: 'PRESSURE', statusValue: 2 }), attack('Remaches a presión', 9, { hits: 2, pierce: true })]),
    phase('Igualación', 0.5, [debuff('Iguala tu presión con la suya', 'PRESSURE', 4), attack('Puño de mamparo', 27), charge('Cede una cuaderna', 6), attack('Cuadernas afuera', 10, { hits: 3 })],
      { log: 'EL GUARDIÁN DEJA DE SOSTENER EL OCÉANO Y TE LO PASA A TI.', shield: 14 })
  ]),
  phased(12, {
    id: 'YOUNG_LEVIATHAN', name: 'Leviatán Joven', title: 'ÉLITE — Todavía Está Creciendo', maxHp: 248, isElite: true, portrait: 'juggernaut', tags: ['elite', 'striker'],
    rewards: { credits: 60, xp: 125 }, quote: '*Ocupa el pasillo. Ocupa el pasillo siguiente.*'
  }, [
    phase('Curiosidad', 1, [attack('Coletazo', 11, { hits: 2 }), attack('Embestida', 25), buff('Se pierde en lo oscuro', 'CLOAK', 1, false, 'EyeOff')]),
    phase('Dolor', 0.5, [attack('Barrido de cola', 9, { hits: 3 }), charge('Llama a su madre', 8), attack('Mordida', 26, { statusType: 'VULNERABLE', statusValue: 1, icon: 'Skull' })],
      { log: 'EL GRITO NO SE OYE: SE NOTA EN LOS DIENTES. MUY ABAJO, ALGO MÁS GRANDE CONTESTA.', statuses: [{ type: 'OVERCLOCK', value: 5 }] })
  ]),
  phased(12, {
    id: 'THE_LISTENER', name: 'La Que Escucha', title: 'JEFA FINAL — El Otro Extremo del Cable', maxHp: 408, shield: 20, isBoss: true, portrait: 'boss_singularity', tags: ['boss', 'summoner'],
    rewards: { credits: 200, xp: 300 }, quote: 'PRUEBA DE SONIDO. UNO. DOS. ¿SE ME OYE? LLEVO TANTO TIEMPO CALLADA.'
  }, [
    phase('Fase I: Escucha', 1, [debuff('Baja el volumen del mar', 'PRESSURE', 3), attack('Latido', 24), defend('Se cubre de silencio', 18), attack('Membrana', 8, { hits: 3 })]),
    phase('Fase II: Aprende', 0.66, [summon('Prueba una voz', 'LEARNED_VOICE'), mirror('Repite lo que haces', 10, 4), attack('Onda de retorno', 13, { hits: 2, statusType: 'PRESSURE', statusValue: 1 }), malware('Te llena el casco', 1, 'MALWARE_WATER')],
      { log: 'LA MEMBRANA SE PLIEGA HASTA FORMAR UNA BOCA. ES LA TUYA.', shield: 16 }),
    phase('Fase III: Responde', 0.33, [charge('Toma aire', 6), attack('Dice tu nombre completo', 28, { pierce: true }), attack('Todas las voces a la vez', 7, { hits: 5 }), debuff('Te pide que te quedes', 'PRESSURE', 4), attack('CONTESTA', 34, { icon: 'Skull' })],
      { log: 'AHORA HABLA CON LA VOZ QUE PIDIÓ QUE VINIERAS. SIEMPRE FUE ESTA.', shield: 14 })
  ])
];

// ============================================================================
// SECTOR 21 — Turno de Noche (Turno de guardia)
// ============================================================================
const SECTOR_21: EnemyTemplate[] = [
  plain(21, {
    id: 'SHIFT_GUARD', name: 'Guardia de Turno', title: 'Atacante — Seguridad del Muelle', maxHp: 48, shield: 6, portrait: 'raider', tags: ['striker'],
    rewards: { credits: 20, xp: 28 }, quote: 'Usted no está en la lista. Ayer tampoco estaba.'
  }, [
    attack('Porra eléctrica', 9, { statusType: 'SHOCK', statusValue: 1 }),
    defend('Levanta el escudo', 8),
    attack('Reduce al intruso', 14)
  ]),
  plain(21, {
    id: 'RELIEF_TECH', name: 'Técnico de Relevo', title: 'Apoyo — Llega Tarde', maxHp: 38, shield: 4, portrait: 'medic', tags: ['support'],
    rewards: { credits: 19, xp: 26 }, quote: 'Cinco minutos. Solo tenía que llegar cinco minutos antes.'
  }, [
    healIntent('Reparación de urgencia', 6, true),
    attack('Llave inglesa', 9),
    buff('Reparte estimulantes', 'OVERCLOCK', 3, true)
  ]),
  plain(21, {
    id: 'SERVICE_CART', name: 'Carro de Servicio', title: 'Tanque — Reparto de Cenas', maxHp: 50, shield: 10, portrait: 'bot', tags: ['tank'],
    rewards: { credits: 20, xp: 26 }, quote: 'HOY: ESTOFADO. AYER: ESTOFADO. MAÑANA: ERROR.'
  }, [
    defend('Baja las persianas', 9),
    attack('Embiste', 6, { hits: 2 }),
    mirror('Te sigue el paso', 6, 2)
  ]),
  plain(21, {
    id: 'NIGHT_NURSE', name: 'Enfermero de Noche', title: 'Control — Sabe Cómo Acaba', maxHp: 42, portrait: 'phantom', tags: ['controller'],
    rewards: { credits: 19, xp: 26 }, quote: 'Ya le he puesto esta vía. Fíjese: aquí está la marca.'
  }, [
    debuff('Sedante', 'WEAK', 2),
    attack('Aguja', 8, { statusType: 'CORROSION', statusValue: 2 }),
    attack('Correas', 12)
  ]),
  plain(21, {
    id: 'REPEATED_PASSENGER', name: 'Pasajera Repetida', title: 'Enjambre — Se Bajó Aquí Mil Veces', maxHp: 32, statuses: { CLOAK: 1 }, portrait: 'spectre', tags: ['swarm'],
    rewards: { credits: 15, xp: 22 }, quote: 'Perdone, ¿es este el andén? Perdone, ¿es este el andén?'
  }, [
    attack('Vuelve a chocar contigo', 4, { hits: 3 }),
    mirror('Hace lo mismo que tú', 5, 2),
    attack('Tira de tu manga', 9)
  ]),
  phased(21, {
    id: 'SECURITY_CHIEF', name: 'Jefa de Seguridad Brandt', title: 'ÉLITE — Responsable de Esta Noche', maxHp: 132, shield: 10, isElite: true, portrait: 'raider', tags: ['elite', 'striker'],
    rewards: { credits: 52, xp: 80 }, quote: 'Cada noche lo detengo. Cada noche alguien vuelve a abrirle la puerta.'
  }, [
    phase('Ronda', 1, [attack('Escopeta de contención', 15, { statusType: 'VULNERABLE', statusValue: 1 }), defend('Mampara antidisturbios', 12), attack('Dos avisos', 9, { hits: 2 })]),
    phase('Tercer Aviso', 0.5, [charge('Carga sin mirar', 5), attack('Tercer aviso', 18), mirror('Conoce tus movimientos', 9, 3)],
      { log: 'BRANDT ESCUPE UN DIENTE Y SONRÍE. «EN ESTA PARTE SIEMPRE ME DA USTED CON LA IZQUIERDA.»', shield: 10 })
  ]),
  phased(21, {
    id: 'MASTER_CLOCK', name: 'Reloj Maestro', title: 'ÉLITE — Sincroniza la Estación', maxHp: 124, shield: 14, isElite: true, portrait: 'core', tags: ['elite', 'controller'],
    rewards: { credits: 52, xp: 80 }, quote: 'SON LAS TRES Y CATORCE. SON LAS TRES Y CATORCE.'
  }, [
    phase('En Hora', 1, [attack('Minutero', 6, { hits: 3 }), defend('Engranajes en guardia', 12), attack('Horario', 17, { icon: 'Sword' }), debuff('Te atrasa', 'WEAK', 2)]),
    phase('A Destiempo', 0.5, [mirror('Marca cada uno de tus gestos', 6, 3), attack('Las doce', 4, { hits: 5 }), attack('Péndulo', 19, { icon: 'Skull' })],
      { log: 'LAS AGUJAS SE SUELTAN Y SIGUEN GIRANDO EN EL AIRE. LA HORA NO CAMBIA.', statuses: [{ type: 'OVERCLOCK', value: 4 }] })
  ]),
  phased(21, {
    id: 'THE_ALARM', name: 'La Alarma', title: 'JEFA DE SECTOR — Lleva Nueve Años Sonando', maxHp: 190, shield: 12, isBoss: true, portrait: 'boss_nexus', tags: ['boss', 'controller'],
    rewards: { credits: 130, xp: 210 }, quote: 'ATENCIÓN. ESTO NO ES UN SIMULACRO. ATENCIÓN. ESTO YA HA OCURRIDO.'
  }, [
    phase('Fase I: Aviso', 1, [attack('Sirena', 7, { hits: 2, statusType: 'WEAK', statusValue: 1 }), defend('Cierra los mamparos', 14), attack('Rociadores de espuma', 16), malware('Te suena de algo', 1, 'MALWARE_DEJA_VU')]),
    phase('Fase II: Evacuación', 0.5, [charge('Luz roja', 6), attack('Estampida', 6, { hits: 4 }), mirror('Cuenta tus pasos', 9, 3), attack('NO QUEDAN SALIDAS', 22, { icon: 'Skull' })],
      { log: 'LA SIRENA SUBE UNA OCTAVA. AHORA SE ENTIENDE LO QUE DICE: ESTÁ PASANDO LISTA.', shield: 14 })
  ])
];

// ============================================================================
// SECTOR 22 — La Hora Cero (Turno de guardia)
// ============================================================================
const SECTOR_22: EnemyTemplate[] = [
  plain(22, {
    id: 'REVERSED_CREWMAN', name: 'Tripulante al Revés', title: 'Atacante — Camina Hacia el Accidente', maxHp: 88, portrait: 'cyborg', tags: ['striker'],
    rewards: { credits: 25, xp: 46 }, quote: '«.emriuges ed ejed ,rovaf roP»'
  }, [
    attack('Retira el golpe', 14, { statusType: 'VULNERABLE', statusValue: 1 }),
    attack('Lo vuelve a dar', 21),
    defend('Deshace sus heridas', 10)
  ]),
  plain(22, {
    id: 'TOMORROW_RESIDUE', name: 'Residuo de Mañana', title: 'Control — Todavía No Ha Pasado', maxHp: 78, statuses: { CLOAK: 1 }, portrait: 'phantom', tags: ['controller'],
    rewards: { credits: 24, xp: 46 }, quote: '*Es ceniza con forma de alguien que aún está vivo en la sala de al lado.*'
  }, [
    attack('Quemadura futura', 13, { statusType: 'BURN', statusValue: 3, icon: 'Flame' }),
    malware('Te lo cuenta otra vez', 1, 'MALWARE_DEJA_VU'),
    attack('Se deshace encima de ti', 18, { pierce: true })
  ]),
  plain(22, {
    id: 'SECOND_HAND', name: 'Segundero', title: 'Enjambre — No Se Detiene', maxHp: 68, shield: 6, portrait: 'drone', tags: ['swarm'],
    rewards: { credits: 23, xp: 44 }, quote: 'TIC.'
  }, [
    attack('Tictac', 4, { hits: 4 }),
    mirror('Se acompasa contigo', 8, 3),
    attack('Tictac', 5, { hits: 3 })
  ]),
  plain(22, {
    id: 'DOUBLE_SHIFT', name: 'Doble Turno', title: 'Tanque — Dos Guardias, un Cuerpo', maxHp: 112, shield: 14, portrait: 'juggernaut', tags: ['tank'],
    rewards: { credits: 28, xp: 50 }, quote: '«Descansa tú.» «No, tú.» «Descansa tú.»'
  }, [
    defend('Se cubren la espalda', 14),
    attack('Porra y porra', 11, { hits: 2 }),
    attack('Relevo forzoso', 24)
  ]),
  plain(22, {
    id: 'LAST_WITNESS', name: 'Última Testigo', title: 'Apoyo — Lo Vio Todo', maxHp: 80, shield: 6, portrait: 'medic', tags: ['support', 'controller'],
    rewards: { credits: 25, xp: 46 }, quote: 'No se lo voy a contar. Si se lo cuento, vuelve a pasar.'
  }, [
    healIntent('Recuerda cómo estaban', 9, true),
    debuff('Señala con el dedo', 'VULNERABLE', 2),
    attack('Declaración jurada', 18),
    buff('Les dice qué vas a hacer', 'OVERCLOCK', 4, true)
  ]),
  phased(22, {
    id: 'THE_RELIEF', name: 'El Relevo', title: 'ÉLITE — Por Fin Ha Llegado', maxHp: 238, shield: 16, isElite: true, portrait: 'ronin', tags: ['elite', 'striker'],
    rewards: { credits: 60, xp: 125 }, quote: 'Ya puede irse a casa. Yo me quedo con su cara.'
  }, [
    phase('Cambio de Turno', 1, [attack('Ficha la salida', 24), defend('Se pone tu chaqueta', 14), attack('Hace tu trabajo', 10, { hits: 2, statusType: 'WEAK', statusValue: 1 })]),
    phase('Tu Puesto', 0.5, [mirror('Lo hace igual que tú', 12, 4), charge('Lo hace mejor que tú', 6), attack('Ya no hace falta que vengas', 28, { icon: 'Skull' })],
      { log: 'SE QUITA LA GORRA. DEBAJO ESTÁ TU PEINADO, Y DEBAJO, NADA MÁS.', shield: 12 })
  ]),
  phased(22, {
    id: 'MISSING_HOUR', name: 'La Hora que Falta', title: 'ÉLITE — Entre las Dos y las Tres', maxHp: 230, statuses: { CLOAK: 2 }, isElite: true, portrait: 'spectre', tags: ['elite', 'controller'],
    rewards: { credits: 60, xp: 125 }, quote: '*Donde debería estar, el pasillo es más corto.*'
  }, [
    phase('Las Dos y Pico', 1, [attack('Lo que no recuerdas', 20, { pierce: true }), buff('Desaparece del registro', 'CLOAK', 1, false, 'EyeOff'), attack('Sesenta minutos', 5, { hits: 4 })]),
    phase('Casi las Tres', 0.5, [debuff('Se lleva algo tuyo', 'WEAK', 2), attack('Lo que hiciste', 27, { pierce: true, icon: 'Skull' }), attack('Sesenta segundos', 5, { hits: 5 })],
      { log: 'POR UN INSTANTE RECUERDAS ESA HORA COMPLETA. LUEGO ELLA SE LA QUEDA OTRA VEZ.', statuses: [{ type: 'CLOAK', value: 1 }] })
  ]),
  phased(22, {
    id: 'FIRST_TRAVELER', name: 'Quien Llegó Primero', title: 'JEFE FINAL — Atracó en el Muelle 7 Hace Nueve Años', maxHp: 400, shield: 20, isBoss: true, portrait: 'boss_choir', tags: ['boss', 'striker'],
    rewards: { credits: 200, xp: 300 }, quote: 'Llegas tarde. Siempre llegas tarde. Yo también llegué tarde la primera vez.'
  }, [
    phase('Fase I: El Primer Intento', 1, [attack('Tu primer disparo', 23), defend('Tu primera cobertura', 18), attack('Tu manía de rematar', 10, { hits: 2, statusType: 'VULNERABLE', statusValue: 1 }), mirror('Se acuerda de este turno', 10, 3)]),
    phase('Fase II: El Intento Mil', 0.66, [mirror('Ya sabe qué carta viene', 12, 4), attack('Atajos', 7, { hits: 4 }), buff('Deja de equivocarse', 'OVERCLOCK', 6), attack('Sin gastar un movimiento', 29)],
      { log: 'SE LEVANTA LA VISERA. NO ES MAYOR QUE TÚ. SOLO LLEVA MÁS NOCHES.', shield: 16 }),
    phase('Fase III: El Último', 0.33, [charge('Mira el reloj', 6), attack('La explosión, otra vez', 32, { statusType: 'BURN', statusValue: 4, icon: 'Flame' }), attack('Todas las noches', 6, { hits: 5 }), attack('QUÉDATE TÚ', 36, { pierce: true, icon: 'Skull' })],
      { log: '«UNO DE LOS DOS TIENE QUE ESTAR AQUÍ CUANDO SUENE.» TE OFRECE LA GORRA DE CONTROL DE MUELLE.', shield: 14 })
  ])
];

export const EXPANSION_ENEMIES: EnemyTemplate[] = [...SECTOR_11, ...SECTOR_12, ...SECTOR_21, ...SECTOR_22];
