// ============================================================================
// VOIDCASTER v3 — in-game glossary.
// Entry ids match CardKeyword / StatusEffectType / EnergyType values so the
// card inspector can look them up directly. Text must match SPEC §1.7–§1.8.
// ============================================================================

import {
  ALARM_EVERY, ALARM_REWIND, FORCED_IMPLOSION_PER_STACK, IMPLOSION_DAMAGE, MAX_ECHOES, PRESSURE_LIMIT, VENT_PER_ENERGY
} from '../engine/dynamics';

export interface GlossaryEntry {
  id: string;
  name: string;
  category: 'KEYWORD' | 'STATUS' | 'AFFINITY' | 'MECHANIC';
  tag: string;
  color: string;
  description: string;
}

export const GLOSSARY: Record<string, GlossaryEntry> = {
  // ==========================================================================
  // KEYWORDS
  // ==========================================================================
  PIERCE: {
    id: 'PIERCE',
    name: 'Perforante',
    category: 'KEYWORD',
    tag: 'Perforación',
    color: '#ef4444',
    description: 'Ignora por completo el Escudo de la víctima: todo el daño va directo a su vida. El Camuflaje sí puede evadirlo.'
  },
  SIPHON: {
    id: 'SIPHON',
    name: 'Sifón Vital',
    category: 'KEYWORD',
    tag: 'Vampirismo',
    color: '#a855f7',
    description: 'Tras resolver todos los impactos te cura el 30% del daño causado a la salud enemiga (50% con el talento Sifón Perfeccionado). Mínimo 1 si hubo daño.'
  },
  EXECUTE: {
    id: 'EXECUTE',
    name: 'Ejecutar',
    category: 'KEYWORD',
    tag: 'Letalidad',
    color: '#f59e0b',
    description: 'Daño ×2 si el objetivo está bajo el 30% de su HP máxima (bajo el 50% con el talento Protocolo de Ejecución). Algunas cartas indican su propio umbral.'
  },
  COMBO: {
    id: 'COMBO',
    name: 'Combo',
    category: 'KEYWORD',
    tag: 'Encadenado',
    color: '#22d3ee',
    description: 'Si ya jugaste al menos otra carta este turno, esta carta recibe su bonificación de Combo (daño por impacto, Escudo o robo, según indique).'
  },
  PURGE: {
    id: 'PURGE',
    name: 'Purga',
    category: 'KEYWORD',
    tag: 'Purga',
    color: '#ec4899',
    description: 'Al jugarse, la carta se retira del combate: no vuelve al descarte ni se robará de nuevo en esta pelea.'
  },
  RETAIN: {
    id: 'RETAIN',
    name: 'Retener',
    category: 'KEYWORD',
    tag: 'Persistencia',
    color: '#38bdf8',
    description: 'No se descarta al final del turno. Permanece en tu mano para el siguiente turno de combate.'
  },

  // ==========================================================================
  // MECHANICS
  // ==========================================================================
  AREA: {
    id: 'AREA',
    name: 'Área',
    category: 'MECHANIC',
    tag: 'Multi-objetivo',
    color: '#f97316',
    description: 'La carta se resuelve por separado sobre cada enemigo vivo: daño, impactos y estados se aplican a todos. El Escudo o la Energía que otorgue se ganan una sola vez.'
  },
  DEPLOYABLE: {
    id: 'DEPLOYABLE',
    name: 'Desplegable',
    category: 'MECHANIC',
    tag: 'Unidad Persistente',
    color: '#06b6d4',
    description: 'Además de su efecto inmediato, la carta deja una unidad en el campo. Actúa al inicio de cada uno de tus turnos, después de robar (nunca el turno en que la despliegas), durante los turnos indicados. Sólo puedes tener 2 unidades: desplegar una tercera retira la más antigua. Todas desaparecen al terminar el combate.'
  },
  ENCHANTMENT: {
    id: 'ENCHANTMENT',
    name: 'Encantamiento',
    category: 'MECHANIC',
    tag: 'Mejora de Forja',
    color: '#a855f7',
    description: 'Modificación permanente que se graba en una carta concreta de tu mazo en la forja. Cada carta admite un único encantamiento y su texto se reescribe con los números ya modificados. Las calibraciones (+1/+2) se suman por encima del encantamiento.'
  },
  ALERT: {
    id: 'ALERT',
    name: 'Alerta',
    category: 'MECHANIC',
    tag: 'Coste de Explorar',
    color: '#ef4444',
    description: 'Sube 1 nivel cada vez que completas un nodo de combate, élite o evento adicional en la misma planta (descanso y forja no la suben). Cada nivel refuerza a los enemigos un 4% en daño y HP, hasta un máximo de 5. Se reinicia a 0 al entrar en un sector nuevo.'
  },

  // ==========================================================================
  // STATUS EFFECTS
  // ==========================================================================
  BURN: {
    id: 'BURN',
    name: 'Quemadura de Plasma',
    category: 'STATUS',
    tag: 'Daño Térmico',
    color: '#f59e0b',
    description: 'Daño perforante igual a las acumulaciones al final de la fase enemiga (al inicio de tu turno si la sufres tú). Después pierde la mitad de las acumulaciones (redondeando hacia abajo, mínimo 1).'
  },
  CORROSION: {
    id: 'CORROSION',
    name: 'Corrosión de Nanitos',
    category: 'STATUS',
    tag: 'Ácido Molecular',
    color: '#10b981',
    description: 'Daño normal igual a las acumulaciones (impacta primero el Escudo) al final de la fase enemiga, o al inicio de tu turno si la sufres tú. Después pierde la mitad de las acumulaciones (redondeando hacia abajo, mínimo 1).'
  },
  SHOCK: {
    id: 'SHOCK',
    name: 'Sobrecarga iónica',
    category: 'STATUS',
    tag: 'Disrupción Eléctrica',
    color: '#eab308',
    description: 'En un enemigo: recibe ×1.5 de daño (×1.75 con el Superconductor EMP) y pierde 1 acumulación por carta o arma que le impacte. En ti: los ataques enemigos causan ×1.25 y consumen 1 acumulación por ataque.'
  },
  WEAK: {
    id: 'WEAK',
    name: 'Debilitado',
    category: 'STATUS',
    tag: 'Reducción de Ataque',
    color: '#94a3b8',
    description: 'Quien lo sufre inflige ×0.75 de daño. Pierde 1 acumulación por ronda.'
  },
  VULNERABLE: {
    id: 'VULNERABLE',
    name: 'Vulnerable',
    category: 'STATUS',
    tag: 'Blindaje Expuesto',
    color: '#ef4444',
    description: 'Quien lo sufre recibe +25% de daño (×1.25). Pierde 1 acumulación por ronda.'
  },
  CLOAK: {
    id: 'CLOAK',
    name: 'Camuflaje Cuántico',
    category: 'STATUS',
    tag: 'Evasión Total',
    color: '#00f0ff',
    description: 'Evade por completo un impacto por acumulación, incluso perforante. Los ataques de varios impactos consumen una acumulación por impacto evadido. No detiene el daño por Quemadura o Corrosión.'
  },
  OVERCLOCK: {
    id: 'OVERCLOCK',
    name: 'Sobrecarga de Núcleo',
    category: 'STATUS',
    tag: 'Daño Aumentado',
    color: '#ff0055',
    description: 'Suma todas las acumulaciones al primer impacto de tu próximo ataque y luego se reinicia a 0.'
  },
  FOCUS: {
    id: 'FOCUS',
    name: 'Enfoque Cuántico',
    category: 'STATUS',
    tag: 'Energía Extra',
    color: '#3b82f6',
    description: 'Otorga +1 de Energía por acumulación al inicio de tu próximo turno y después se consume por completo.'
  },
  REGENERATION: {
    id: 'REGENERATION',
    name: 'Regeneración Celular',
    category: 'STATUS',
    tag: 'Curación Automática',
    color: '#34d399',
    description: 'Al inicio de tu turno recuperas HP igual a las acumulaciones y después pierdes la mitad de ellas (redondeando hacia abajo, mínimo 1). Se agota sola.'
  },
  STUN: {
    id: 'STUN',
    name: 'Aturdimiento',
    category: 'STATUS',
    tag: 'Turno Perdido',
    color: '#facc15',
    description: 'El enemigo salta su siguiente acción por cada acumulación y pierde 1. Los Jefes son inmunes al Aturdimiento.'
  },
  THORNS: {
    id: 'THORNS',
    name: 'Espinas',
    category: 'STATUS',
    tag: 'Daño Reflejado',
    color: '#fb7185',
    description: 'Cada impacto enemigo que te conecta devuelve al atacante daño perforante igual a las acumulaciones. Dura todo el combate y no decae.'
  },

  // ==========================================================================
  // EXPANSIONS
  // ==========================================================================
  PRESSURE: {
    id: 'PRESSURE',
    name: 'Presión',
    category: 'STATUS',
    tag: 'La Fosa',
    color: '#7fe9dc',
    description: `Se acumula y nunca baja sola. Al llegar a ${PRESSURE_LIMIT} se gasta e implosiona: ${IMPLOSION_DAMAGE} de daño que ignora el Escudo. Funciona igual en los enemigos y en ti. La Energía que no gastas en tu turno saca ${VENT_PER_ENERGY} de tu Presión por cada punto.`
  },
  IMPLODE: {
    id: 'IMPLODE',
    name: 'Implosión forzada',
    category: 'MECHANIC',
    tag: 'La Fosa',
    color: '#7fe9dc',
    description: `Algunas cartas hacen implosionar al objetivo sin esperar al límite: gastan toda su Presión e infligen ${FORCED_IMPLOSION_PER_STACK} de daño perforante por punto. Lo que mejora las implosiones también las mejora a ellas.`
  },
  ECHO: {
    id: 'ECHO',
    name: 'Eco',
    category: 'KEYWORD',
    tag: 'Turno de guardia',
    color: '#ffd166',
    description: `La carta se repite al empezar tu próximo turno, sobre el mismo objetivo si sigue vivo. La repetición no cuesta Energía ni HP, no cuenta como carta jugada y no deja otro Eco. Pueden esperar ${MAX_ECHOES} a la vez.`
  },
  ALARM: {
    id: 'ALARM',
    name: 'Alarma',
    category: 'MECHANIC',
    tag: 'Turno de guardia',
    color: '#ff5a4f',
    description: `Al terminar los turnos ${ALARM_EVERY}, ${ALARM_EVERY * 2}, ${ALARM_EVERY * 3}… la noche vuelve a empezar: tú y cada enemigo que siga en pie recuperáis el ${Math.round(ALARM_REWIND * 100)}% del HP perdido desde la alarma anterior. Quien ha muerto, muerto está.`
  },
  MIRROR: {
    id: 'MIRROR',
    name: 'Imitación',
    category: 'MECHANIC',
    tag: 'Enemigos',
    color: '#ff5a4f',
    description: 'Algunos ataques enemigos crecen con cada carta que juegas ese turno. El número de su intención se actualiza mientras juegas: a veces conviene parar antes.'
  },

  // ==========================================================================
  // AFFINITIES
  // ==========================================================================
  KINETIC: {
    id: 'KINETIC',
    name: 'Afinidad Cinética',
    category: 'AFFINITY',
    tag: 'Balístico / Blindaje',
    color: '#ef4444',
    description: 'Especializada en daño de impacto bruto, contragolpes, proyectiles Gauss perforantes y generación masiva de escudos físicos.'
  },
  PLASMA: {
    id: 'PLASMA',
    name: 'Afinidad de Plasma',
    category: 'AFFINITY',
    tag: 'Térmico / Fusión',
    color: '#f59e0b',
    description: 'Especializada en Quemaduras que calcinan al enemigo a través del escudo, ataques de área por sobrecalentamiento y fusión atómica.'
  },
  CYBER: {
    id: 'CYBER',
    name: 'Afinidad Cibernética',
    category: 'AFFINITY',
    tag: 'Electrónico / Drones',
    color: '#06b6d4',
    description: 'Especializada en drones desplegables, cortafuegos adaptativos, pulsos EMP disruptivos y corrosión de enjambres de nanobots.'
  },
  VOID: {
    id: 'VOID',
    name: 'Afinidad del Vacío',
    category: 'AFFINITY',
    tag: 'Entrópico / Psiónico',
    color: '#a855f7',
    description: 'Especializada en sacrificar puntos de vida como catalizador para provocar distorsiones gravitacionales, sifón de vida y agujeros negros.'
  },
  NEUTRAL: {
    id: 'NEUTRAL',
    name: 'Afinidad Neutral',
    category: 'AFFINITY',
    tag: 'Suministros / Tácticas',
    color: '#94a3b8',
    description: 'Equipo estándar de campaña: estimulantes, blindajes improvisados, humo y baterías. Cualquier clase los aprovecha por igual.'
  }
};
