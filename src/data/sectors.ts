import { Sector, SectorNode } from '../types/game';

export const SECTORS: Sector[] = [
  {
    id: 1,
    name: 'Sector I: Carguero Abandonado Tártaro',
    subtitle: 'Órbita Alta - Estación Derrelicta',
    description: 'Un antiguo supercarguero militar flotando a la deriva. La IA central NEXUS-9 ha perdido el control de sus protocolos defensivos.',
    bossId: 'OVERSEER_NEXUS',
    currentFloor: 1,
    totalFloors: 6
  },
  {
    id: 2,
    name: 'Sector II: Sub-Nivel Cero de Neón',
    subtitle: 'Los Bajos Fondos de la Metrópolis Nova',
    description: 'Calles inundadas de lluvia ácida y luces de xenón donde gobierna el Señor de la Guerra Malakor y sus sicarios mejorados.',
    bossId: 'WARLORD_MALAKOR',
    currentFloor: 1,
    totalFloors: 6
  },
  {
    id: 3,
    name: 'Sector III: La Singularidad Dyson',
    subtitle: 'Corazón del Reactor Estelar',
    description: 'El manto de contención de la esfera Dyson ha colapsado, abriendo un portal hacia el vacío primigenio del cosmos.',
    bossId: 'SINGULARITY_CORE',
    currentFloor: 1,
    totalFloors: 6
  }
];

/**
 * Generate 2-3 branching location choices for a specific floor in a Sector
 */
export function generateFloorChoices(sectorId: number, floor: number): SectorNode[] {
  if (floor === 6) {
    // Boss Floor
    const bossMap: Record<number, string> = {
      1: 'OVERSEER_NEXUS',
      2: 'WARLORD_MALAKOR',
      3: 'SINGULARITY_CORE'
    };
    return [
      {
        id: `node_s${sectorId}_f${floor}_boss`,
        floor,
        type: 'BOSS',
        name: 'Núcleo Central: Enfrentamiento de Jefe',
        description: 'La presencia dominante del sector te espera. Prepara todos tus sistemas.',
        enemyId: bossMap[sectorId] || 'OVERSEER_NEXUS',
        isCompleted: false,
        isAvailable: true,
        icon: 'Skull'
      }
    ];
  }

  if (floor === 5) {
    // Floor before boss: Rest or Forge
    return [
      {
        id: `node_s${sectorId}_f${floor}_rest`,
        floor,
        type: 'REST',
        name: 'Bahía de Crio-Recarga y Mantenimiento',
        description: 'Repara tu armazón, purga el calor de tus reactores o calibra tus cartas.',
        isCompleted: false,
        isAvailable: true,
        icon: 'BatteryCharging'
      },
      {
        id: `node_s${sectorId}_f${floor}_forge`,
        floor,
        type: 'MERCHANT',
        name: 'Estación de Fabricación Clandestina',
        description: 'Compra implantes de grado militar, adquiere nuevas cartas o mejora tu mazo.',
        isCompleted: false,
        isAvailable: true,
        icon: 'ShoppingCart'
      }
    ];
  }

  if (floor === 4) {
    // Elite or High Risk Story
    const eliteMap: Record<number, { id: string; name: string; desc: string }> = {
      1: { id: 'SENTINEL_MECH', name: 'Alerta Roja: Centinela Pesado de Asalto', desc: 'Mecanismo de defensa militar blindado con cañón Gauss.' },
      2: { id: 'WAR_CHIMERA', name: 'Alerta Roja: Quimera Bio-Cibernética', desc: 'Depredador genético suelto en los túneles con garras de monofilo.' },
      3: { id: 'STELLAR_COLOSSUS', name: 'Alerta Roja: Coloso Guardián Estelar', desc: 'Constructo ancestral que protege el horizonte de sucesos.' }
    };
    const eliteData = eliteMap[sectorId] || eliteMap[1];

    return [
      {
        id: `node_s${sectorId}_f${floor}_elite`,
        floor,
        type: 'ELITE',
        name: eliteData.name,
        description: `${eliteData.desc} Recompensa garantizada de implante raro.`,
        enemyId: eliteData.id,
        isCompleted: false,
        isAvailable: true,
        icon: 'Flame'
      },
      {
        id: `node_s${sectorId}_f${floor}_event`,
        floor,
        type: 'EVENT',
        name: 'Terminal de IA Abandonada',
        description: 'Acceso a registros clasificados y datos del carguero.',
        eventId: 'DERELICT_AI_CORE',
        isCompleted: false,
        isAvailable: true,
        icon: 'Cpu'
      }
    ];
  }

  if (floor === 3) {
    // Sector-specific narrative encounters
    const eventMap: Record<number, { id: string; name: string; desc: string }> = {
      1: { id: 'CYBER_BLACK_MARKET', name: 'El Contrabandista de las Sombras', desc: 'Comercio encubierto con tecnología militar prohibida.' },
      2: { id: 'CYBER_DOC', name: 'Clínica Clandestina del Ripperdoc', desc: 'Cirujana ilegal con implantes reactivos y nanobots de grado quirúrgico.' },
      3: { id: 'QUANTUM_ANOMALY', name: 'Fisura de Materia Oscura', desc: 'Una aberración gravitacional flotando en el pasillo que desafía la física.' }
    };
    const ev = eventMap[sectorId] || eventMap[1];

    return [
      {
        id: `node_s${sectorId}_f${floor}_event`,
        floor,
        type: 'EVENT',
        name: ev.name,
        description: ev.desc,
        eventId: ev.id,
        isCompleted: false,
        isAvailable: true,
        icon: 'Radio'
      },
      {
        id: `node_s${sectorId}_f${floor}_combat`,
        floor,
        type: 'COMBAT',
        name: 'Emboscada de Chatarreros',
        description: 'Patrulla de piratas armados con armamento cinético de desguace.',
        enemyId: 'SCAVENGER_RAIDER',
        isCompleted: false,
        isAvailable: true,
        icon: 'Crosshair'
      }
    ];
  }

  if (floor === 2) {
    // Combat or Med Bay
    return [
      {
        id: `node_s${sectorId}_f${floor}_combat`,
        floor,
        type: 'COMBAT',
        name: 'Cíborg Minero Fuera de Control',
        description: 'Una unidad de perforación pesada corrompida por el nanovirus.',
        enemyId: 'CORRUPTED_CYBORG',
        isCompleted: false,
        isAvailable: true,
        icon: 'Crosshair'
      },
      {
        id: `node_s${sectorId}_f${floor}_medbay`,
        floor,
        type: 'EVENT',
        name: 'Bahía Médica en Cuarentena',
        description: 'Cápsulas de éxtasis y suministros de salud intactos.',
        eventId: 'ABANDONED_MED_BAY',
        isCompleted: false,
        isAvailable: true,
        icon: 'Heart'
      }
    ];
  }

  // Floor 1: Starter combat choices
  return [
    {
      id: `node_s${sectorId}_f${floor}_drone`,
      floor,
      type: 'COMBAT',
      name: 'Dron de Patrulla Automatizado',
      description: 'Detección perimetral de baja amenaza. Buen objetivo para calibrar el armamento.',
      enemyId: 'SECURITY_DRONE',
      isCompleted: false,
      isAvailable: true,
      icon: 'Radio'
    },
    {
      id: `node_s${sectorId}_f${floor}_raider`,
      floor,
      type: 'COMBAT',
      name: 'Pirata Explorador Solitario',
      description: 'Un carroñero descuidado buscando implantes sueltos.',
      enemyId: 'SCAVENGER_RAIDER',
      isCompleted: false,
      isAvailable: true,
      icon: 'Crosshair'
    }
  ];
}
