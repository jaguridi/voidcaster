export interface GlossaryEntry {
  id: string;
  name: string;
  category: 'KEYWORD' | 'STATUS' | 'AFFINITY' | 'MECHANIC';
  tag: string;
  color: string;
  description: string;
}

export const GLOSSARY: Record<string, GlossaryEntry> = {
  // KEYWORDS
  PIERCE: {
    id: 'PIERCE',
    name: 'Perforante (PIERCE)',
    category: 'KEYWORD',
    tag: 'Perforación',
    color: '#ef4444',
    description: 'Ignora por completo el escudo de la víctima. Todo el daño se aplica directamente a sus puntos de vida sin reducir el escudo.'
  },
  SIPHON: {
    id: 'SIPHON',
    name: 'Sifón Vital (SIPHON)',
    category: 'KEYWORD',
    tag: 'Vampirismo',
    color: '#a855f7',
    description: 'Restaura tus puntos de vida por una porción (40%) del daño directo no bloqueado infligido al objetivo.'
  },
  EXECUTE: {
    id: 'EXECUTE',
    name: 'Ejecutar (EXECUTE)',
    category: 'KEYWORD',
    tag: 'Letalidad',
    color: '#f59e0b',
    description: 'Duplica el daño total del ataque si la salud actual del enemigo está por debajo del 30% de su HP máximo.'
  },
  PURGE: {
    id: 'PURGE',
    name: 'Purga (PURGE)',
    category: 'KEYWORD',
    tag: 'Descarte',
    color: '#ec4899',
    description: 'Al jugarse, esta carta se retira a la pila de agotadas (Exhaust) por el resto del combate y no volverá a robarse.'
  },
  RETAIN: {
    id: 'RETAIN',
    name: 'Retener (RETAIN)',
    category: 'KEYWORD',
    tag: 'Persistencia',
    color: '#38bdf8',
    description: 'No se descarta al final del turno. Permanece en tu mano disponible para el siguiente turno de combate.'
  },

  // STATUS EFFECTS
  BURN: {
    id: 'BURN',
    name: 'Quemadura de Plasma',
    category: 'STATUS',
    tag: 'Daño Térmico',
    color: '#f59e0b',
    description: 'Al final del turno, el objetivo sufre daño perforante igual al número de acumulaciones de Quemadura, y luego pierde 1 acumulación.'
  },
  CORROSION: {
    id: 'CORROSION',
    name: 'Corrosión de Nanitos',
    category: 'STATUS',
    tag: 'Ácido Molecular',
    color: '#10b981',
    description: 'Nanobots que devoran blindajes y tejidos. Causa daño directo y se reduce en 1 acumulación por turno.'
  },
  SHOCK: {
    id: 'SHOCK',
    name: 'Sobrecarga Iónica / EMP',
    category: 'STATUS',
    tag: 'Disrupción Eléctrica',
    color: '#eab308',
    description: 'Interferencia en circuitos. El enemigo recibe un 50% más de daño (+75% con Superconductor) o el jugador recibe +25% de daño. Se consume 1 acumulación por impacto.'
  },
  WEAK: {
    id: 'WEAK',
    name: 'Debilitado',
    category: 'STATUS',
    tag: 'Reducción de Ataque',
    color: '#94a3b8',
    description: 'Afecta la capacidad motriz y de puntería. El objetivo inflige un 25% menos de daño. Decae 1 acumulación por ronda.'
  },
  VULNERABLE: {
    id: 'VULNERABLE',
    name: 'Vulnerable',
    category: 'STATUS',
    tag: 'Blindaje Expuesto',
    color: '#ef4444',
    description: 'Las defensas estructurales están comprometidas. El objetivo recibe un 25% más de daño de todos los ataques. Decae 1 acumulación por ronda.'
  },
  CLOAK: {
    id: 'CLOAK',
    name: 'Camuflaje Cuántico',
    category: 'STATUS',
    tag: 'Evasión Total',
    color: '#00f0ff',
    description: 'Invisibilidad óptica y desfase cuántico. Evade al 100% el próximo impacto de ataque recibido, consumiendo 1 acumulación.'
  },
  OVERCLOCK: {
    id: 'OVERCLOCK',
    name: 'Sobrecarga de Núcleo',
    category: 'STATUS',
    tag: 'Daño Aumentado',
    color: '#ff0055',
    description: 'Los inductores se calientan al límite. Suma el total de acumulaciones de Sobrecarga al daño de tu próximo ataque y luego se reinicia.'
  },
  REGEN: {
    id: 'REGEN',
    name: 'Regeneración Celular',
    category: 'STATUS',
    tag: 'Curación Automática',
    color: '#34d399',
    description: 'Inyectores de crio-gel y nanobots curativos. Restaura vida al inicio de cada turno de combate.'
  },
  REGENERATION: {
    id: 'REGENERATION',
    name: 'Regeneración Celular',
    category: 'STATUS',
    tag: 'Curación Automática',
    color: '#34d399',
    description: 'Inyectores de crio-gel y nanobots curativos. Restaura vida al inicio de cada turno de combate.'
  },
  FOCUS: {
    id: 'FOCUS',
    name: 'Enfoque Cuántico',
    category: 'STATUS',
    tag: 'Energía Extra',
    color: '#3b82f6',
    description: 'Canalización de flujo. Otorga +1 de energía extra por acumulación al inicio del próximo turno.'
  },

  // AFFINITIES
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
    description: 'Especializada en aplicar Quemaduras que calcina el escudo enemigo, ataques en área de sobrecalentamiento y fusión atómica.'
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
  }
};
