import { CharacterClass } from '../types/game';
import { WEAPONS } from './weapons';

export const CHARACTER_CLASSES: CharacterClass[] = [
  {
    id: 'CYBER_OPERATIVE',
    name: 'Cyber-Operativo',
    title: 'Fantasma de la Red Subterránea',
    archetype: 'Infiltrador / Táctico',
    description: 'Especialista en asesinatos de precisión, camuflaje y penetración de blindajes. Utiliza armamento balístico silencioso y estimulantes neuroquímicos para eliminar objetivos antes de que salten las alarmas.',
    maxHp: 70,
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
    passiveDescription: 'Inicia cada combate con 1 de Camuflaje (evade el primer ataque recibido) y roba +1 carta adicional en el turno inicial.',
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
    maxHp: 82,
    startingShield: 10,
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
    passiveDescription: 'Al romper el escudo de un enemigo o recibir daño directo, inflige 3 de Quemadura de plasma al atacante.',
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
    maxHp: 68,
    startingShield: 8,
    primaryEnergy: 'CYBER',
    weapon: WEAPONS.NANITE_INJECTOR,
    startingDeck: [
      'NANITE_SWARM',
      'NANITE_SWARM',
      'EMP_PULSE',
      'DEFENSE_DRONE',
      'FIREWALL',
      'ICE_BREAKER_HACK',
      'ENERGY_CELL'
    ],
    passiveName: 'Enjambre Replicante',
    passiveDescription: 'Cada vez que juegas una carta de tipo Protocolo o Desplegable, el objetivo sufre 1 de Corrosión de nanitos.',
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
    maxHp: 62,
    startingShield: 6,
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
    passiveDescription: 'Si tu salud cae por debajo del 50%, obtienes 4 de Escudo de Vacío al inicio de cada turno y tus ataques curan +1 de vida.',
    icon: 'Skull',
    avatarImage: 'void_stalker',
    themeColor: 'violet',
    glowColor: '#a855f7'
  }
];
