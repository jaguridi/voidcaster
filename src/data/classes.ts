// ============================================================================
// VOIDCASTER v3 — playable classes.
// `passiveDescription` must state exactly what CombatEngine does (SPEC §1.10).
// Max HP sits inside the 70–82 reference band of SPEC §2.2.
// ============================================================================

import { CharacterClass } from '../types/game';
import { WEAPONS } from './weapons';

export const CHARACTER_CLASSES: CharacterClass[] = [
  {
    id: 'CYBER_OPERATIVE',
    name: 'Cyber-Operativo',
    title: 'Fantasma de la Red Subterránea',
    archetype: 'Infiltrador / Táctico',
    description: 'Especialista en asesinatos de precisión, camuflaje y penetración de blindajes. Utiliza armamento balístico silencioso y estimulantes neuroquímicos para eliminar objetivos antes de que salten las alarmas.',
    maxHp: 75,
    startingShield: 6,
    primaryEnergy: 'KINETIC',
    weapon: WEAPONS.GAUSS_SIDEARM,
    startingDeck: [
      'KINETIC_STRIKE',
      'KINETIC_STRIKE',
      'BREACHING_ROUND',
      'SHRAPNEL_BURST',
      'TACTICAL_ROLL',
      'STIM_INJECTION',
      'SCRAP_SHIELD'
    ],
    passiveName: 'Camuflaje Cuántico',
    passiveDescription: 'Inicia cada combate con 1 de Camuflaje (evade el primer impacto recibido) y roba 1 carta adicional en el primer turno.',
    icon: 'Crosshair',
    avatarImage: 'cyber_operative',
    themeColor: 'cyan',
    glowColor: '#00f0ff'
  },
  {
    id: 'EXO_DREADNOUGHT',
    name: 'Exo-Dreadnought',
    title: 'Coloso de Asalto Blindado',
    archetype: 'Vanguardia / Tanque Térmico',
    description: 'Piloto de armaduras pesadas con generadores de plasma. Aplasta las líneas enemigas con golpes sísmicos y calcina a sus oponentes con sobrecargas de fusión inestables.',
    maxHp: 90,
    startingShield: 6,
    primaryEnergy: 'PLASMA',
    weapon: WEAPONS.PLASMA_CLAYMORE,
    startingDeck: [
      'KINETIC_STRIKE',
      'KINETIC_STRIKE',
      'HEAVY_BASH',
      'RIOT_BARRIER',
      'RIOT_BARRIER',
      'PLASMA_BOLT',
      'HEAT_SINK'
    ],
    passiveName: 'Horno de Fusión',
    passiveDescription: 'Cuando uno de tus impactos rompe el Escudo de un enemigo, ese enemigo recibe 4 de Quemadura. Cuando un ataque enemigo te causa daño directo a la salud, el atacante recibe 2 de Quemadura.',
    icon: 'Shield',
    avatarImage: 'exo_dreadnought',
    themeColor: 'amber',
    glowColor: '#ffb703'
  },
  {
    id: 'NANO_MANCER',
    name: 'Nano-Mancer',
    title: 'Hacker de Enjambres Moleculares',
    archetype: 'Tecnomago / Cibernético',
    description: 'Comanda billones de nanobots para disolver el blindaje de sus adversarios y tejer barreras de fase impenetrables. Maestro de la guerra electrónica y el pulso electromagnético.',
    maxHp: 80,
    startingShield: 8,
    primaryEnergy: 'CYBER',
    weapon: WEAPONS.NANITE_INJECTOR,
    startingDeck: [
      'NANITE_SWARM',
      'NANITE_SWARM',
      'EMP_PULSE',
      'DEFENSE_DRONE',
      'NANITE_REPAIR_CLOUD',
      'ICE_BREAKER_HACK',
      'ENERGY_CELL'
    ],
    passiveName: 'Enjambre Replicante',
    passiveDescription: 'Cada carta de tipo Protocolo o Desplegable que juegas aplica 1 de Corrosión al objetivo seleccionado.',
    icon: 'Cpu',
    avatarImage: 'nano_mancer',
    themeColor: 'emerald',
    glowColor: '#10b981'
  },
  {
    id: 'VOID_STALKER',
    name: 'Acechador del Vacío',
    title: 'Psiónico de la Singularidad',
    archetype: 'Entrópico / Vampirismo Psiónico',
    description: 'Canaliza los misterios de la materia oscura y las anomalías gravitacionales. Sacrifica su propia integridad biológica para desgarrar la realidad y succionar la fuerza vital del oponente.',
    maxHp: 70,
    startingShield: 4,
    primaryEnergy: 'VOID',
    weapon: WEAPONS.VOID_HARVESTER,
    startingDeck: [
      'VOID_DART',
      'VOID_DART',
      'ENTROPIC_SHIELD',
      'ENTROPIC_SHIELD',
      'DARK_MATTER_RIFT',
      'SOUL_DRAIN',
      'STIM_INJECTION'
    ],
    passiveName: 'Firma de Singularidad',
    passiveDescription: 'Mientras tu salud esté bajo el 50%: ganas 3 de Escudo al inicio de cada turno y cada carta tuya que cause daño a la salud enemiga te cura 1 de HP.',
    icon: 'Skull',
    avatarImage: 'void_stalker',
    themeColor: 'violet',
    glowColor: '#a855f7'
  }
];
