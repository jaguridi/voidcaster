import { CyberwareImplant } from '../types/game';

export const IMPLANTS_DATABASE: Record<string, CyberwareImplant> = {
  NANITE_SUB_DERMAL: {
    id: 'NANITE_SUB_DERMAL',
    name: 'Malla Subdérmica de Nanitos',
    description: 'Inicia cada combate con 10 de Escudo protector desplegado automáticamente.',
    rarity: 'COMMON',
    icon: 'Shield',
    trigger: 'COMBAT_START',
    value: 10,
    effectId: 'START_SHIELD',
    costInShop: 90
  },
  TACTICAL_AUTO_LOADER: {
    id: 'TACTICAL_AUTO_LOADER',
    name: 'Alimentador Automático Táctico',
    description: 'El primer Ataque que juegas en cada turno cuesta 1 menos de energía (mínimo 0).',
    rarity: 'RARE',
    icon: 'Zap',
    trigger: 'TURN_START',
    effectId: 'FIRST_ATTACK_DISCOUNT',
    costInShop: 180
  },
  PLASMA_RECIRCULATOR: {
    id: 'PLASMA_RECIRCULATOR',
    name: 'Recirculador Térmico',
    description: 'Cada vez que aplicas Quemadura a un enemigo, obtienes 3 de Escudo.',
    rarity: 'UNCOMMON',
    icon: 'Flame',
    trigger: 'ON_CARD_PLAY',
    value: 3,
    effectId: 'BURN_TO_SHIELD',
    costInShop: 130
  },
  EMP_SUPERCONDUCTOR: {
    id: 'EMP_SUPERCONDUCTOR',
    name: 'Superconductor EMP',
    description: 'Los enemigos bajo efecto de Descarga/EMP reciben +75% de daño en vez de +50%.',
    rarity: 'UNCOMMON',
    icon: 'Cpu',
    trigger: 'ON_CARD_PLAY',
    effectId: 'BOOST_EMP',
    costInShop: 130
  },
  ADRENAL_SURGE_VALVE: {
    id: 'ADRENAL_SURGE_VALVE',
    name: 'Válvula Neuro-Adrenal',
    description: 'Al derrotar a un enemigo, recuperas 3 de HP inmediatamente.',
    rarity: 'RARE',
    icon: 'Heart',
    trigger: 'ON_KILL',
    value: 3,
    effectId: 'KILL_HEAL_ENERGY',
    costInShop: 165
  },
  REACTIVE_ARMOR_TILES: {
    id: 'REACTIVE_ARMOR_TILES',
    name: 'Placas Reactivas Chobham',
    description: 'Cuando recibes daño directo a la salud (HP), ganas 5 de Escudo inmediatamente.',
    rarity: 'UNCOMMON',
    icon: 'Layers',
    trigger: 'ON_TAKE_DAMAGE',
    value: 5,
    effectId: 'DAMAGE_TO_SHIELD',
    costInShop: 120
  },
  VOID_CORE_SIPHON: {
    id: 'VOID_CORE_SIPHON',
    name: 'Sifón de Núcleo del Vacío',
    description: 'Todos los ataques curan 2 de HP adicionales al impactar la salud enemiga.',
    rarity: 'RARE',
    icon: 'Skull',
    trigger: 'ON_CARD_PLAY',
    value: 2,
    effectId: 'SIPHON_BONUS',
    costInShop: 170
  },
  PIRATE_DATA_SNIFFER: {
    id: 'PIRATE_DATA_SNIFFER',
    name: 'Sniffer de Cripto-Créditos',
    description: 'Ganas +40% de créditos adicionales al finalizar cada combate.',
    rarity: 'COMMON',
    icon: 'Coins',
    trigger: 'ON_KILL',
    effectId: 'BONUS_CREDITS',
    costInShop: 70
  },
  TITANIUM_ENDO_SKELETON: {
    id: 'TITANIUM_ENDO_SKELETON',
    name: 'Endoesqueleto de Titanio',
    description: 'Al instalarlo aumenta tu salud máxima en +18 y recuperas 18 HP. Efecto único al adquirirlo, no se repite cada combate.',
    rarity: 'COMMON',
    icon: 'Activity',
    trigger: 'COMBAT_START',
    value: 18,
    effectId: 'MAX_HP_BOOST',
    costInShop: 115
  },
  // --------------------------------------------------------------------------
  // Story implants (SPEC-v4 §3). `ECHO_*` ids are excluded from every reward and
  // merchant pool: they can only be granted by the Echo-4 chain.
  // --------------------------------------------------------------------------
  ECHO_HOST: {
    id: 'ECHO_HOST',
    name: 'Echo-4 alojada',
    description: 'Al iniciar cada combate, todos los enemigos reciben 1 de Débil.',
    rarity: 'RARE',
    icon: 'Ghost',
    trigger: 'COMBAT_START',
    value: 1,
    effectId: 'ECHO_HOST'
  },
  HOLOGRAM_EMERGENCY_PROJECTION: {
    id: 'HOLOGRAM_EMERGENCY_PROJECTION',
    name: 'Proyector Holográfico de Emergencia',
    description: 'Si tu salud cae por debajo del 30%, obtienes 1 Camuflaje y 12 de Escudo.',
    rarity: 'LEGENDARY',
    icon: 'EyeOff',
    trigger: 'ON_TAKE_DAMAGE',
    effectId: 'EMERGENCY_CLOAK',
    costInShop: 220
  },
  // --------------------------------------------------------------------------
  // La Fosa
  // --------------------------------------------------------------------------
  PRESSURE_GAUGE: {
    id: 'PRESSURE_GAUGE',
    name: 'Manómetro Costal',
    description: 'Cada vez que un enemigo implosiona, ganas 6 de Escudo.',
    rarity: 'UNCOMMON',
    icon: 'CircleGauge',
    trigger: 'ON_CARD_PLAY',
    value: 6,
    effectId: 'IMPLOSION_SHIELD',
    costInShop: 130,
    expansion: 'FOSA'
  },
  BALLAST_TANK: {
    id: 'BALLAST_TANK',
    name: 'Tanque de Lastre',
    description: 'Al iniciar cada combate, todos los enemigos reciben 3 de Presión.',
    rarity: 'RARE',
    icon: 'Anchor',
    trigger: 'COMBAT_START',
    value: 3,
    effectId: 'START_PRESSURE',
    costInShop: 170,
    expansion: 'FOSA'
  },
  ABYSSAL_HEART: {
    id: 'ABYSSAL_HEART',
    name: 'Corazón Abisal',
    description: 'Las implosiones enemigas infligen 8 de daño adicional.',
    rarity: 'LEGENDARY',
    icon: 'HeartPulse',
    trigger: 'ON_CARD_PLAY',
    value: 8,
    effectId: 'IMPLOSION_DAMAGE',
    costInShop: 210,
    expansion: 'FOSA'
  },
  // --------------------------------------------------------------------------
  // Turno de guardia
  // --------------------------------------------------------------------------
  POCKET_WATCH: {
    id: 'POCKET_WATCH',
    name: 'Reloj de Bolsillo',
    description: 'La primera carta que juegas en cada combate, si es en el primer turno, gana Eco: se repite gratis al empezar el siguiente.',
    rarity: 'RARE',
    icon: 'Timer',
    trigger: 'ON_CARD_PLAY',
    effectId: 'FIRST_CARD_ECHO',
    costInShop: 165,
    expansion: 'BUCLE'
  },
  LOOP_RECORDER: {
    id: 'LOOP_RECORDER',
    name: 'Grabadora en Bucle',
    description: 'Cada carta que se repite por Eco te da 4 de Escudo.',
    rarity: 'UNCOMMON',
    icon: 'Radio',
    trigger: 'TURN_START',
    value: 4,
    effectId: 'ECHO_SHIELD',
    costInShop: 130,
    expansion: 'BUCLE'
  },
  SPARE_HOUR: {
    id: 'SPARE_HOUR',
    name: 'Hora de Repuesto',
    description: 'En los turnos 3, 6, 9… empiezas con 1 de Energía adicional.',
    rarity: 'RARE',
    icon: 'BatteryCharging',
    trigger: 'TURN_START',
    value: 1,
    effectId: 'THIRD_TURN_ENERGY',
    costInShop: 175,
    expansion: 'BUCLE'
  }
};
