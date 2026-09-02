import { Card } from '../types/game';

export const CARD_DATABASE: Record<string, Card> = {
  // ==========================================
  // KINETIC CARDS (Fuerza Balística & Armaduras)
  // ==========================================
  KINETIC_STRIKE: {
    id: 'KINETIC_STRIKE',
    baseId: 'KINETIC_STRIKE',
    name: 'Disparo Balístico',
    level: 0,
    energyCost: 1,
    energyType: 'KINETIC',
    type: 'ATTACK',
    rarity: 'COMMON',
    target: 'ENEMY',
    description: 'Inflige 6 de daño cinético.',
    damage: 6,
    flavorText: 'Plomo acelerado por pólvora electromagnética.',
    costInShop: 25
  },
  HEAVY_BASH: {
    id: 'HEAVY_BASH',
    baseId: 'HEAVY_BASH',
    name: 'Golpe de Escudo Hidráulico',
    level: 0,
    energyCost: 2,
    energyType: 'KINETIC',
    type: 'ATTACK',
    rarity: 'COMMON',
    target: 'ENEMY',
    description: 'Inflige 10 de daño cinético y genera 6 de Escudo.',
    damage: 10,
    shield: 6,
    flavorText: 'El peso de un exoesqueleto industrial a máxima potencia.',
    costInShop: 40
  },
  BREACHING_ROUND: {
    id: 'BREACHING_ROUND',
    baseId: 'BREACHING_ROUND',
    name: 'Proyectil Perforante',
    level: 0,
    energyCost: 1,
    energyType: 'KINETIC',
    type: 'ATTACK',
    rarity: 'UNCOMMON',
    target: 'ENEMY',
    description: 'Inflige 8 de daño. Ignora el escudo del objetivo (Perforante).',
    damage: 8,
    keywords: ['PIERCE'],
    flavorText: 'Núcleo de uranio empobrecido diseñado para atravesar titanio.',
    costInShop: 50
  },
  RIOT_BARRIER: {
    id: 'RIOT_BARRIER',
    baseId: 'RIOT_BARRIER',
    name: 'Barrera Antimotines',
    level: 0,
    energyCost: 1,
    energyType: 'KINETIC',
    type: 'PROTOCOL',
    rarity: 'COMMON',
    target: 'SELF',
    description: 'Genera 10 de Escudo. Absorbe metralla enemiga.',
    shield: 10,
    flavorText: 'Blindaje balístico templado en los hornos de la estación.',
    costInShop: 35
  },
  FORTIFY_EXO: {
    id: 'FORTIFY_EXO',
    baseId: 'FORTIFY_EXO',
    name: 'Blindaje de Exoesqueleto',
    level: 0,
    energyCost: 2,
    energyType: 'KINETIC',
    type: 'PROTOCOL',
    rarity: 'UNCOMMON',
    target: 'SELF',
    description: 'Genera 14 de Escudo y obtiene 2 de Regeneración.',
    shield: 14,
    selfStatusesApplied: [{ type: 'REGENERATION', value: 2 }],
    flavorText: 'Sellado hermético y presurización de servomotores.',
    costInShop: 60
  },
  SHRAPNEL_BURST: {
    id: 'SHRAPNEL_BURST',
    baseId: 'SHRAPNEL_BURST',
    name: 'Ráfaga de Metralla',
    level: 0,
    energyCost: 1,
    energyType: 'KINETIC',
    type: 'ATTACK',
    rarity: 'COMMON',
    target: 'ENEMY',
    description: 'Inflige 4 de daño 2 veces (8 total). Aplica 1 Vulnerable.',
    damage: 8,
    statusesApplied: [{ type: 'VULNERABLE', value: 1 }],
    flavorText: 'Micro-fragmentos afilados como cuchillas.',
    costInShop: 45
  },
  SEISMIC_SLAM: {
    id: 'SEISMIC_SLAM',
    baseId: 'SEISMIC_SLAM',
    name: 'Impacto Sísmico',
    level: 0,
    energyCost: 3,
    energyType: 'KINETIC',
    type: 'ATTACK',
    rarity: 'RARE',
    target: 'ENEMY',
    description: 'Inflige 22 de daño cinético. Si el objetivo tiene Escudo, inflige 30 de daño.',
    damage: 22,
    keywords: ['EXECUTE'],
    flavorText: 'Descarga piezoeléctrica transmitida a través del suelo de la estación.',
    costInShop: 90
  },
  COUNTER_STRIKE: {
    id: 'COUNTER_STRIKE',
    baseId: 'COUNTER_STRIKE',
    name: 'Protocolo Contragolpe',
    level: 0,
    energyCost: 1,
    energyType: 'KINETIC',
    type: 'PROTOCOL',
    rarity: 'UNCOMMON',
    target: 'SELF',
    description: 'Genera 6 de Escudo y otorga +4 de Sobrecarga para el próximo ataque.',
    shield: 6,
    selfStatusesApplied: [{ type: 'OVERCLOCK', value: 4 }],
    flavorText: 'Anticipa la trayectoria del agresor y prepara la réplica.',
    costInShop: 55
  },
  BATTERING_RAM: {
    id: 'BATTERING_RAM',
    baseId: 'BATTERING_RAM',
    name: 'Ariete Neumático',
    level: 0,
    energyCost: 2,
    energyType: 'KINETIC',
    type: 'ATTACK',
    rarity: 'RARE',
    target: 'ENEMY',
    description: 'Inflige 16 de daño. Aplica 2 Débil al objetivo.',
    damage: 16,
    statusesApplied: [{ type: 'WEAK', value: 2 }],
    flavorText: 'Pistón neumático calibre industrial montado en el brazo.',
    costInShop: 85
  },

  // ==========================================
  // PLASMA CARDS (Fuego Térmico, Calor & Desintegración)
  // ==========================================
  PLASMA_BOLT: {
    id: 'PLASMA_BOLT',
    baseId: 'PLASMA_BOLT',
    name: 'Rayo de Plasma',
    level: 0,
    energyCost: 1,
    energyType: 'PLASMA',
    type: 'ATTACK',
    rarity: 'COMMON',
    target: 'ENEMY',
    description: 'Inflige 7 de daño térmico y aplica 2 de Quemadura.',
    damage: 7,
    statusesApplied: [{ type: 'BURN', value: 2 }],
    flavorText: 'Materia ionizada a diez mil grados centígrados.',
    costInShop: 30
  },
  THERMAL_LANCE: {
    id: 'THERMAL_LANCE',
    baseId: 'THERMAL_LANCE',
    name: 'Lanza Térmica',
    level: 0,
    energyCost: 2,
    energyType: 'PLASMA',
    type: 'ATTACK',
    rarity: 'UNCOMMON',
    target: 'ENEMY',
    description: 'Inflige 12 de daño. Si el objetivo tiene Quemadura, inflige 18 de daño.',
    damage: 12,
    flavorText: 'Funde cualquier blindaje en milisegundos.',
    costInShop: 60
  },
  MELTDOWN: {
    id: 'MELTDOWN',
    baseId: 'MELTDOWN',
    name: 'Fusión de Núcleo',
    level: 0,
    energyCost: 2,
    energyType: 'PLASMA',
    type: 'ATTACK',
    rarity: 'RARE',
    target: 'ENEMY',
    description: 'Inflige 14 de daño. Aplica 6 de Quemadura.',
    damage: 14,
    statusesApplied: [{ type: 'BURN', value: 6 }],
    flavorText: 'Liberación incontrolada de combustible de fusión.',
    costInShop: 95
  },
  HEAT_SINK: {
    id: 'HEAT_SINK',
    baseId: 'HEAT_SINK',
    name: 'Disipador Térmico',
    level: 0,
    energyCost: 1,
    energyType: 'PLASMA',
    type: 'PROTOCOL',
    rarity: 'COMMON',
    target: 'SELF',
    description: 'Genera 7 de Escudo y roba 1 carta.',
    shield: 7,
    drawCards: 1,
    flavorText: 'Enfría los componentes primarios canalizando la energía disipada.',
    costInShop: 35
  },
  INCINERATE_PROTOCOL: {
    id: 'INCINERATE_PROTOCOL',
    baseId: 'INCINERATE_PROTOCOL',
    name: 'Protocolo Incinerar',
    level: 0,
    energyCost: 1,
    energyType: 'PLASMA',
    type: 'PROTOCOL',
    rarity: 'UNCOMMON',
    target: 'ENEMY',
    description: 'Aplica 5 de Quemadura y 1 Vulnerable al objetivo.',
    statusesApplied: [
      { type: 'BURN', value: 5 },
      { type: 'VULNERABLE', value: 1 }
    ],
    flavorText: 'Micro-aspersores de napalm cuántico.',
    costInShop: 50
  },
  SOLAR_FLARE: {
    id: 'SOLAR_FLARE',
    baseId: 'SOLAR_FLARE',
    name: 'Llamarada Solar',
    level: 0,
    energyCost: 2,
    energyType: 'PLASMA',
    type: 'ATTACK',
    rarity: 'UNCOMMON',
    target: 'ENEMY',
    description: 'Inflige 11 de daño. Otorga +1 de Energía en el próximo turno (Enfoque).',
    damage: 11,
    selfStatusesApplied: [{ type: 'FOCUS', value: 1 }],
    flavorText: 'Canaliza la radiación estelar de los paneles solares exteriores.',
    costInShop: 65
  },
  SUPERNOVA_BLAST: {
    id: 'SUPERNOVA_BLAST',
    baseId: 'SUPERNOVA_BLAST',
    name: 'Detonación Supernova',
    level: 0,
    energyCost: 3,
    energyType: 'PLASMA',
    type: 'ATTACK',
    rarity: 'LEGENDARY',
    target: 'ENEMY',
    description: 'Inflige 28 de daño destructivo y aplica 8 de Quemadura. Agotar (Purga).',
    damage: 28,
    statusesApplied: [{ type: 'BURN', value: 8 }],
    keywords: ['PURGE'],
    flavorText: 'Una estrella miniatura que colapsa ante los ojos del enemigo.',
    costInShop: 140
  },

  // ==========================================
  // CYBER / ION CARDS (Hacking, Drones, Escudos & EMP)
  // ==========================================
  EMP_PULSE: {
    id: 'EMP_PULSE',
    baseId: 'EMP_PULSE',
    name: 'Pulso EMP',
    level: 0,
    energyCost: 1,
    energyType: 'CYBER',
    type: 'ATTACK',
    rarity: 'COMMON',
    target: 'ENEMY',
    description: 'Inflige 5 de daño cibernético y aplica 2 de EMP/Descarga (recibe +50% de daño).',
    damage: 5,
    statusesApplied: [{ type: 'SHOCK', value: 2 }],
    flavorText: 'Interrumpe los sistemas de soporte vital y circuitos electrónicos.',
    costInShop: 30
  },
  DEFENSE_DRONE: {
    id: 'DEFENSE_DRONE',
    baseId: 'DEFENSE_DRONE',
    name: 'Desplegar Dron Defensor',
    level: 0,
    energyCost: 1,
    energyType: 'CYBER',
    type: 'DEPLOYABLE',
    rarity: 'COMMON',
    target: 'SELF',
    description: 'Genera 6 de Escudo y añade 1 de Regeneración.',
    shield: 6,
    selfStatusesApplied: [{ type: 'REGENERATION', value: 1 }],
    flavorText: 'Unidad autónoma clase Escarabajo que proyecta micro-barreras.',
    costInShop: 35
  },
  FIREWALL: {
    id: 'FIREWALL',
    baseId: 'FIREWALL',
    name: 'Cortafuegos de Fase',
    level: 0,
    energyCost: 2,
    energyType: 'CYBER',
    type: 'PROTOCOL',
    rarity: 'UNCOMMON',
    target: 'SELF',
    description: 'Genera 12 de Escudo. Si el enemigo intenta aplicar un efecto negativo, lo bloquea.',
    shield: 12,
    flavorText: 'Algoritmo de cifrado cuántico que aísla los sistemas del usuario.',
    costInShop: 55
  },
  NANITE_SWARM: {
    id: 'NANITE_SWARM',
    baseId: 'NANITE_SWARM',
    name: 'Enjambre de Nanitos',
    level: 0,
    energyCost: 1,
    energyType: 'CYBER',
    type: 'ATTACK',
    rarity: 'COMMON',
    target: 'ENEMY',
    description: 'Inflige 4 de daño y transmite 4 de Corrosión de nanitos.',
    damage: 4,
    statusesApplied: [{ type: 'CORROSION', value: 4 }],
    flavorText: 'Micro-máquinas autorreplicantes que devoran la materia a nivel molecular.',
    costInShop: 35
  },
  ICE_BREAKER_HACK: {
    id: 'ICE_BREAKER_HACK',
    baseId: 'ICE_BREAKER_HACK',
    name: 'Rompe-Hielo Neuronal',
    level: 0,
    energyCost: 2,
    energyType: 'CYBER',
    type: 'ATTACK',
    rarity: 'UNCOMMON',
    target: 'ENEMY',
    description: 'Inflige 10 de daño y roba 2 cartas del mazo.',
    damage: 10,
    drawCards: 2,
    flavorText: 'Inyección de troyano en el núcleo de procesamiento del rival.',
    costInShop: 65
  },
  OVERCLOCK_ROUTINE: {
    id: 'OVERCLOCK_ROUTINE',
    baseId: 'OVERCLOCK_ROUTINE',
    name: 'Rutina Sobrecarga',
    level: 0,
    energyCost: 0,
    energyType: 'CYBER',
    type: 'PROTOCOL',
    rarity: 'UNCOMMON',
    target: 'SELF',
    description: 'Gana 1 de Energía ahora y otorga +5 de Sobrecarga para el siguiente ataque.',
    energyGain: 1,
    selfStatusesApplied: [{ type: 'OVERCLOCK', value: 5 }],
    flavorText: 'Desactiva los limitadores térmicos por unos segundos de máximo poder.',
    costInShop: 60
  },
  SYSTEM_PURGE: {
    id: 'SYSTEM_PURGE',
    baseId: 'SYSTEM_PURGE',
    name: 'Purga de Sistema',
    level: 0,
    energyCost: 1,
    energyType: 'CYBER',
    type: 'PROTOCOL',
    rarity: 'RARE',
    target: 'SELF',
    description: 'Genera 8 de Escudo, elimina 1 debuff y roba 1 carta.',
    shield: 8,
    drawCards: 1,
    flavorText: 'Reinicio en frío de los módulos infectados.',
    costInShop: 80
  },
  GLITCH_CASCADE: {
    id: 'GLITCH_CASCADE',
    baseId: 'GLITCH_CASCADE',
    name: 'Cascada de Glitch',
    level: 0,
    energyCost: 2,
    energyType: 'CYBER',
    type: 'ATTACK',
    rarity: 'RARE',
    target: 'ENEMY',
    description: 'Inflige 14 de daño cibernético. Si el objetivo tiene Corrosión o EMP, duplica esos estados.',
    damage: 14,
    flavorText: 'Fallo en cascada del firmware del androide enemigo.',
    costInShop: 95
  },

  // ==========================================
  // VOID / PSIONIC CARDS (Entropía, Sifón & Singularidad)
  // ==========================================
  VOID_DART: {
    id: 'VOID_DART',
    baseId: 'VOID_DART',
    name: 'Dardo de Vacío',
    level: 0,
    energyCost: 1,
    energyType: 'VOID',
    type: 'ATTACK',
    rarity: 'COMMON',
    target: 'ENEMY',
    description: 'Inflige 6 de daño entrópico. Absorbe 3 de vida (Sifón).',
    damage: 6,
    heal: 3,
    keywords: ['SIPHON'],
    flavorText: 'Un fragmento de nada que reclama existencia al rozar la carne.',
    costInShop: 35
  },
  DARK_MATTER_RIFT: {
    id: 'DARK_MATTER_RIFT',
    baseId: 'DARK_MATTER_RIFT',
    name: 'Fisura de Materia Oscura',
    level: 0,
    energyCost: 2,
    energyType: 'VOID',
    type: 'ATTACK',
    rarity: 'UNCOMMON',
    target: 'ENEMY',
    description: 'Inflige 13 de daño directo a la vida, ignorando el Escudo.',
    damage: 13,
    keywords: ['PIERCE'],
    flavorText: 'El espacio-tiempo se desgarra revelando el abismo subatómico.',
    costInShop: 65
  },
  ENTROPIC_SHIELD: {
    id: 'ENTROPIC_SHIELD',
    baseId: 'ENTROPIC_SHIELD',
    name: 'Velo Entrópico',
    level: 0,
    energyCost: 1,
    energyType: 'VOID',
    type: 'PROTOCOL',
    rarity: 'COMMON',
    target: 'SELF',
    description: 'Pierde 4 de HP. Genera 12 de Escudo de Vacío.',
    shield: 12,
    heal: -4,
    flavorText: 'La sangre alimenta la barrera dimensional.',
    costInShop: 35
  },
  WARP_SINGULARITY: {
    id: 'WARP_SINGULARITY',
    baseId: 'WARP_SINGULARITY',
    name: 'Singularidad Warp',
    level: 0,
    energyCost: 3,
    energyType: 'VOID',
    type: 'ATTACK',
    rarity: 'LEGENDARY',
    target: 'ENEMY',
    description: 'Inflige 24 de daño entrópico. Absorbe 8 de HP y aplica 2 Vulnerable.',
    damage: 24,
    heal: 8,
    statusesApplied: [{ type: 'VULNERABLE', value: 2 }],
    keywords: ['SIPHON', 'PURGE'],
    flavorText: 'El horizonte de sucesos no perdona a ninguna entidad material.',
    costInShop: 135
  },
  BLOOD_PACT_PROTOCOL: {
    id: 'BLOOD_PACT_PROTOCOL',
    baseId: 'BLOOD_PACT_PROTOCOL',
    name: 'Pacto de Sangre Sintética',
    level: 0,
    energyCost: 0,
    energyType: 'VOID',
    type: 'PROTOCOL',
    rarity: 'RARE',
    target: 'SELF',
    description: 'Pierde 4 de HP. Gana 2 de Energía y roba 2 cartas.',
    heal: -4,
    energyGain: 2,
    drawCards: 2,
    flavorText: 'Forzar las bombas bio-sintéticas más allá de sus especificaciones de seguridad.',
    costInShop: 85
  },
  SOUL_DRAIN: {
    id: 'SOUL_DRAIN',
    baseId: 'SOUL_DRAIN',
    name: 'Drenaje Psiónico',
    level: 0,
    energyCost: 2,
    energyType: 'VOID',
    type: 'ATTACK',
    rarity: 'UNCOMMON',
    target: 'ENEMY',
    description: 'Inflige 10 de daño. Si el objetivo muere por este ataque, cura 10 de HP.',
    damage: 10,
    keywords: ['EXECUTE'],
    flavorText: 'Extracción de la firma electromagnética del enemigo moribundo.',
    costInShop: 70
  },

  // ==========================================
  // NEUTRAL / TACTICAL CARDS (Suministros y Movimientos Tácticos)
  // ==========================================
  TACTICAL_ROLL: {
    id: 'TACTICAL_ROLL',
    baseId: 'TACTICAL_ROLL',
    name: 'Evasión Táctica',
    level: 0,
    energyCost: 1,
    energyType: 'NEUTRAL',
    type: 'PROTOCOL',
    rarity: 'COMMON',
    target: 'SELF',
    description: 'Obtiene Camuflaje / Evasión (esquiva el próximo ataque al 100%).',
    selfStatusesApplied: [{ type: 'CLOAK', value: 1 }],
    flavorText: 'Ruptura de línea de visión mediante propulsores dorsales.',
    costInShop: 45
  },
  STIM_INJECTION: {
    id: 'STIM_INJECTION',
    baseId: 'STIM_INJECTION',
    name: 'Inyección de Estimulante',
    level: 0,
    energyCost: 0,
    energyType: 'NEUTRAL',
    type: 'PROTOCOL',
    rarity: 'COMMON',
    target: 'SELF',
    description: 'Roba 2 cartas. Retiene en mano si no se usa.',
    drawCards: 2,
    keywords: ['RETAIN'],
    flavorText: 'Cóctel de adrenalina y neuro-potenciadores militares.',
    costInShop: 35
  },
  ENERGY_CELL: {
    id: 'ENERGY_CELL',
    baseId: 'ENERGY_CELL',
    name: 'Pila de Energía Portátil',
    level: 0,
    energyCost: 0,
    energyType: 'NEUTRAL',
    type: 'PROTOCOL',
    rarity: 'UNCOMMON',
    target: 'SELF',
    description: 'Gana 1 de Energía neutral. Agotar (Purga).',
    energyGain: 1,
    keywords: ['PURGE'],
    flavorText: 'Batería de estado sólido de descarga rápida.',
    costInShop: 40
  },
  RECON_SCAN: {
    id: 'RECON_SCAN',
    baseId: 'RECON_SCAN',
    name: 'Escaneo de Reconocimiento',
    level: 0,
    energyCost: 1,
    energyType: 'NEUTRAL',
    type: 'PROTOCOL',
    rarity: 'COMMON',
    target: 'ENEMY',
    description: 'Aplica 2 de Vulnerable y roba 1 carta.',
    statusesApplied: [{ type: 'VULNERABLE', value: 2 }],
    drawCards: 1,
    flavorText: 'Analiza debilidades estructurales en el blindaje del blanco.',
    costInShop: 35
  },
  SCRAP_SHIELD: {
    id: 'SCRAP_SHIELD',
    baseId: 'SCRAP_SHIELD',
    name: 'Blindaje Improvisado',
    level: 0,
    energyCost: 1,
    energyType: 'NEUTRAL',
    type: 'PROTOCOL',
    rarity: 'COMMON',
    target: 'SELF',
    description: 'Genera 6 de Escudo.',
    shield: 6,
    flavorText: 'Planchas de chatarra soldadas de urgencia.',
    costInShop: 20
  },
  NANITE_MEDKIT: {
    id: 'NANITE_MEDKIT',
    baseId: 'NANITE_MEDKIT',
    name: 'Botiquín de Nanitos',
    level: 0,
    energyCost: 1,
    energyType: 'NEUTRAL',
    type: 'PROTOCOL',
    rarity: 'UNCOMMON',
    target: 'SELF',
    description: 'Restaura 7 de HP. Agotar (Purga).',
    heal: 7,
    keywords: ['PURGE'],
    flavorText: 'Sella heridas y regenera tejidos sintéticos.',
    costInShop: 50
  },

  // ==========================================
  // EXPANDED KINETIC ARSENAL
  // ==========================================
  JUGGERNAUT_STRIDE: {
    id: 'JUGGERNAUT_STRIDE',
    baseId: 'JUGGERNAUT_STRIDE',
    name: 'Paso del Juggernaut',
    level: 0,
    energyCost: 2,
    energyType: 'KINETIC',
    type: 'PROTOCOL',
    rarity: 'UNCOMMON',
    target: 'SELF',
    description: 'Genera 12 de Escudo y otorga +6 de Sobrecarga para el siguiente ataque.',
    shield: 12,
    selfStatusesApplied: [{ type: 'OVERCLOCK', value: 6 }],
    flavorText: 'La masa colosal del exoesqueleto gana inercia imparable.',
    costInShop: 55
  },
  CONCUSSIVE_CHARGE: {
    id: 'CONCUSSIVE_CHARGE',
    baseId: 'CONCUSSIVE_CHARGE',
    name: 'Carga Conmocionante',
    level: 0,
    energyCost: 1,
    energyType: 'KINETIC',
    type: 'ATTACK',
    rarity: 'COMMON',
    target: 'ENEMY',
    description: 'Inflige 7 de daño. Destruye hasta 10 de Escudo enemigo.',
    damage: 7,
    flavorText: 'Onda expansiva que resquebraja cualquier aleación.',
    costInShop: 35
  },
  TITAN_FIST: {
    id: 'TITAN_FIST',
    baseId: 'TITAN_FIST',
    name: 'Puño de Titán Hidráulico',
    level: 0,
    energyCost: 2,
    energyType: 'KINETIC',
    type: 'ATTACK',
    rarity: 'RARE',
    target: 'ENEMY',
    description: 'Inflige 16 de daño. Si el objetivo tiene menos del 30% de HP, inflige 32 de daño (Ejecutar).',
    damage: 16,
    keywords: ['EXECUTE'],
    flavorText: 'Impacto industrial a quemarropa sin posibilidad de supervivencia.',
    costInShop: 90
  },
  FLAK_JACKET: {
    id: 'FLAK_JACKET',
    baseId: 'FLAK_JACKET',
    name: 'Chaleco de Nanofibras',
    level: 0,
    energyCost: 1,
    energyType: 'KINETIC',
    type: 'PROTOCOL',
    rarity: 'COMMON',
    target: 'SELF',
    description: 'Genera 7 de Escudo balístico. Permanece en mano si no se usa (Retener).',
    shield: 7,
    keywords: ['RETAIN'],
    flavorText: 'Fibras balísticas que absorben la metralla.',
    costInShop: 35
  },

  // ==========================================
  // EXPANDED PLASMA ARSENAL
  // ==========================================
  PLASMA_WHIP: {
    id: 'PLASMA_WHIP',
    baseId: 'PLASMA_WHIP',
    name: 'Látigo de Plasma Iónico',
    level: 0,
    energyCost: 1,
    energyType: 'PLASMA',
    type: 'ATTACK',
    rarity: 'UNCOMMON',
    target: 'ENEMY',
    description: 'Inflige 6 de daño, aplica 3 de Quemadura y roba 1 carta.',
    damage: 6,
    statusesApplied: [{ type: 'BURN', value: 3 }],
    drawCards: 1,
    flavorText: 'Un filamento de plasma magnéticamente estabilizado.',
    costInShop: 50
  },
  THERMITE_GRENADE: {
    id: 'THERMITE_GRENADE',
    baseId: 'THERMITE_GRENADE',
    name: 'Granada de Termita Cuántica',
    level: 0,
    energyCost: 2,
    energyType: 'PLASMA',
    type: 'PROTOCOL',
    rarity: 'RARE',
    target: 'ENEMY',
    description: 'Aplica 7 de Quemadura y 2 de Vulnerable al objetivo.',
    statusesApplied: [
      { type: 'BURN', value: 7 },
      { type: 'VULNERABLE', value: 2 }
    ],
    flavorText: 'Funde cualquier compuesto químico a escala celular.',
    costInShop: 75
  },
  SOLAR_AEGIS: {
    id: 'SOLAR_AEGIS',
    baseId: 'SOLAR_AEGIS',
    name: 'Égida Solar Radiante',
    level: 0,
    energyCost: 2,
    energyType: 'PLASMA',
    type: 'PROTOCOL',
    rarity: 'UNCOMMON',
    target: 'SELF',
    description: 'Genera 15 de Escudo térmico. Retiene en mano si no se juega.',
    shield: 15,
    keywords: ['RETAIN'],
    flavorText: 'Refleja la radiación estelar en un escudo cegador.',
    costInShop: 60
  },
  CORONAL_EJECTION: {
    id: 'CORONAL_EJECTION',
    baseId: 'CORONAL_EJECTION',
    name: 'Eyección de Masa Coronal',
    level: 0,
    energyCost: 3,
    energyType: 'PLASMA',
    type: 'ATTACK',
    rarity: 'LEGENDARY',
    target: 'ENEMY',
    description: 'Inflige 24 de daño de plasma y aplica 6 de Quemadura. Agotar (Purga).',
    damage: 24,
    statusesApplied: [{ type: 'BURN', value: 6 }],
    keywords: ['PURGE'],
    flavorText: 'Una llamarada solar concentrada en un haz milimétrico.',
    costInShop: 130
  },

  // ==========================================
  // EXPANDED CYBER / ION ARSENAL
  // ==========================================
  DRONE_BARRAGE: {
    id: 'DRONE_BARRAGE',
    baseId: 'DRONE_BARRAGE',
    name: 'Bombardeo de Micro-Drones',
    level: 0,
    energyCost: 2,
    energyType: 'CYBER',
    type: 'ATTACK',
    rarity: 'UNCOMMON',
    target: 'ENEMY',
    description: 'Inflige 12 de daño concentrado y transmite 4 de Corrosión de nanitos.',
    damage: 12,
    statusesApplied: [{ type: 'CORROSION', value: 4 }],
    flavorText: 'Drones kamikaze con cabezas de nanorobots desintegradores.',
    costInShop: 65
  },
  LOGIC_BOMB: {
    id: 'LOGIC_BOMB',
    baseId: 'LOGIC_BOMB',
    name: 'Bomba Lógica Zero-Day',
    level: 0,
    energyCost: 1,
    energyType: 'CYBER',
    type: 'PROTOCOL',
    rarity: 'UNCOMMON',
    target: 'ENEMY',
    description: 'Aplica 3 de EMP / Descarga y 1 de Vulnerable. Roba 1 carta.',
    statusesApplied: [
      { type: 'SHOCK', value: 3 },
      { type: 'VULNERABLE', value: 1 }
    ],
    drawCards: 1,
    flavorText: 'Explota una vulnerabilidad en el firmware del procesador objetivo.',
    costInShop: 60
  },
  SUBROUTINE_SHIELD: {
    id: 'SUBROUTINE_SHIELD',
    baseId: 'SUBROUTINE_SHIELD',
    name: 'Subrutina: Escudo Auto-Adaptativo',
    level: 0,
    energyCost: 1,
    energyType: 'CYBER',
    type: 'PROTOCOL',
    rarity: 'COMMON',
    target: 'SELF',
    description: 'Genera 9 de Escudo cibernético y otorga +1 de Enfoque (energía el próximo turno).',
    shield: 9,
    selfStatusesApplied: [{ type: 'FOCUS', value: 1 }],
    flavorText: 'Reasigna ciclos de GPU a modular la frecuencia del escudo.',
    costInShop: 45
  },
  QUANTUM_DECRYPTION: {
    id: 'QUANTUM_DECRYPTION',
    baseId: 'QUANTUM_DECRYPTION',
    name: 'Descifrado Cuántico',
    level: 0,
    energyCost: 1,
    energyType: 'CYBER',
    type: 'PROTOCOL',
    rarity: 'RARE',
    target: 'SELF',
    description: 'Roba 3 cartas de inmediato y genera 1 punto de Energía.',
    drawCards: 3,
    energyGain: 1,
    flavorText: 'Rompe la compresión de datos para disponer de todos los subprogramas.',
    costInShop: 85
  },

  // ==========================================
  // EXPANDED VOID / PSIONIC ARSENAL
  // ==========================================
  GRAVITON_CRUSH: {
    id: 'GRAVITON_CRUSH',
    baseId: 'GRAVITON_CRUSH',
    name: 'Aplastamiento Gravitatorio',
    level: 0,
    energyCost: 2,
    energyType: 'VOID',
    type: 'ATTACK',
    rarity: 'UNCOMMON',
    target: 'ENEMY',
    description: 'Inflige 15 de daño que ignora el escudo (Perforante).',
    damage: 15,
    keywords: ['PIERCE'],
    flavorText: 'La gravedad local se multiplica por cien en el torso del objetivo.',
    costInShop: 70
  },
  EVENT_HORIZON: {
    id: 'EVENT_HORIZON',
    baseId: 'EVENT_HORIZON',
    name: 'Horizonte de Sucesos',
    level: 0,
    energyCost: 2,
    energyType: 'VOID',
    type: 'PROTOCOL',
    rarity: 'RARE',
    target: 'SELF',
    description: 'Genera 16 de Escudo de Vacío y absorbe 5 de salud (Sifón).',
    shield: 16,
    heal: 5,
    keywords: ['SIPHON'],
    flavorText: 'Ni siquiera los fotones o el daño pueden escapar de este punto.',
    costInShop: 90
  },
  ELDRITCH_RESONANCE: {
    id: 'ELDRITCH_RESONANCE',
    baseId: 'ELDRITCH_RESONANCE',
    name: 'Resonancia del Abismo',
    level: 0,
    energyCost: 1,
    energyType: 'VOID',
    type: 'ATTACK',
    rarity: 'COMMON',
    target: 'ENEMY',
    description: 'Inflige 8 de daño entrópico. Si tu HP está por debajo del 50%, inflige 16 de daño.',
    damage: 8,
    flavorText: 'Cuanto más cerca de la muerte, más nítida es la voz del Vacío.',
    costInShop: 45
  },
  WARP_DISRUPTION: {
    id: 'WARP_DISRUPTION',
    baseId: 'WARP_DISRUPTION',
    name: 'Disrupción Dimensional',
    level: 0,
    energyCost: 1,
    energyType: 'VOID',
    type: 'ATTACK',
    rarity: 'UNCOMMON',
    target: 'ENEMY',
    description: 'Inflige 6 de daño. Aplica 2 Débil y 2 Vulnerable.',
    damage: 6,
    statusesApplied: [
      { type: 'WEAK', value: 2 },
      { type: 'VULNERABLE', value: 2 }
    ],
    flavorText: 'Desestabiliza la cohesión molecular del oponente.',
    costInShop: 55
  },

  // ==========================================
  // EXPANDED NEUTRAL / TACTICAL ARSENAL
  // ==========================================
  SMOKE_SCREEN: {
    id: 'SMOKE_SCREEN',
    baseId: 'SMOKE_SCREEN',
    name: 'Cortina de Humo Térmico',
    level: 0,
    energyCost: 1,
    energyType: 'NEUTRAL',
    type: 'PROTOCOL',
    rarity: 'COMMON',
    target: 'SELF',
    description: 'Genera 6 de Escudo y otorga 1 de Camuflaje (evade el próximo ataque).',
    shield: 6,
    selfStatusesApplied: [{ type: 'CLOAK', value: 1 }],
    flavorText: 'Aerosol refractario que anula sensores ópticos y radares.',
    costInShop: 45
  },
  DEFLECTOR_MATRIX: {
    id: 'DEFLECTOR_MATRIX',
    baseId: 'DEFLECTOR_MATRIX',
    name: 'Matriz Deflectora Portátil',
    level: 0,
    energyCost: 2,
    energyType: 'NEUTRAL',
    type: 'PROTOCOL',
    rarity: 'UNCOMMON',
    target: 'SELF',
    description: 'Genera 16 de Escudo. Retiene en mano si no se usa.',
    shield: 16,
    keywords: ['RETAIN'],
    flavorText: 'Módulo de batería suplementaria acoplado a la armadura.',
    costInShop: 60
  },
  COMBAT_HYPER_STIM: {
    id: 'COMBAT_HYPER_STIM',
    baseId: 'COMBAT_HYPER_STIM',
    name: 'Hiper-Estimulante Militar',
    level: 0,
    energyCost: 0,
    energyType: 'NEUTRAL',
    type: 'PROTOCOL',
    rarity: 'RARE',
    target: 'SELF',
    description: 'Sufres 3 de daño directo. Gana 2 de Energía y roba 2 cartas.',
    heal: -3,
    energyGain: 2,
    drawCards: 2,
    flavorText: 'Riesgo cardíaco aceptable a cambio de segundos de velocidad sobrehumana.',
    costInShop: 80
  },
  NANITE_GRENADE: {
    id: 'NANITE_GRENADE',
    baseId: 'NANITE_GRENADE',
    name: 'Granada de Nanomaquinaria',
    level: 0,
    energyCost: 1,
    energyType: 'NEUTRAL',
    type: 'ATTACK',
    rarity: 'COMMON',
    target: 'ENEMY',
    description: 'Inflige 7 de daño y aplica 3 de Corrosión de nanitos.',
    damage: 7,
    statusesApplied: [{ type: 'CORROSION', value: 3 }],
    flavorText: 'Carga explosiva con perlas de nanitos hambrientos.',
    costInShop: 40
  },

  // ==========================================
  // MALWARE / STATUS CARDS (Cartas de Infección / Corrupción)
  // ==========================================
  MALWARE_GLITCH: {
    id: 'MALWARE_GLITCH',
    baseId: 'MALWARE_GLITCH',
    name: 'Malware: Glitch de Memoria',
    level: 0,
    energyCost: 1,
    energyType: 'NEUTRAL',
    type: 'MALWARE',
    rarity: 'COMMON',
    target: 'SELF',
    description: 'Injugable. Al final del turno, pierdes 2 de HP si permanece en mano.',
    heal: -2,
    flavorText: 'Código corrupto infectando la RAM neuronal.'
  },
  MALWARE_OVERHEAT: {
    id: 'MALWARE_OVERHEAT',
    baseId: 'MALWARE_OVERHEAT',
    name: 'Alerta de Sobrecalentamiento',
    level: 0,
    energyCost: 1,
    energyType: 'NEUTRAL',
    type: 'MALWARE',
    rarity: 'COMMON',
    target: 'SELF',
    description: 'Paga 1 de Energía para purgar esta carta, o recibe 3 de Quemadura.',
    selfStatusesApplied: [{ type: 'BURN', value: 3 }],
    keywords: ['PURGE'],
    flavorText: 'Los conductos de refrigeración están bloqueados.'
  }
};

/**
 * Creates an upgraded version of a card (e.g., Level +1 or Level +2)
 */
export function upgradeCard(card: Card): Card {
  const newLevel = (card.level || 0) + 1;
  const upgradedId = `${card.baseId}_plus_${newLevel}`;

  const upgraded: Card = {
    ...card,
    id: upgradedId,
    level: newLevel,
    name: `${card.name} +${newLevel}`
  };

  if (upgraded.damage) {
    upgraded.damage = Math.round(upgraded.damage * 1.35) + 1;
  }
  if (upgraded.shield) {
    upgraded.shield = Math.round(upgraded.shield * 1.35) + 1;
  }
  if (upgraded.heal && upgraded.heal > 0) {
    upgraded.heal = Math.round(upgraded.heal * 1.4);
  }
  if (upgraded.drawCards && upgraded.drawCards < 3) {
    upgraded.drawCards += 1;
  }
  if (upgraded.statusesApplied) {
    upgraded.statusesApplied = upgraded.statusesApplied.map(s => ({
      ...s,
      value: s.value + 1
    }));
  }
  if (upgraded.selfStatusesApplied) {
    upgraded.selfStatusesApplied = upgraded.selfStatusesApplied.map(s => ({
      ...s,
      value: s.value + 1
    }));
  }

  // Update description to reflect upgraded values
  let desc = upgraded.description;
  if (upgraded.damage && card.damage) {
    desc = desc.replace(`${card.damage}`, `${upgraded.damage}`);
  }
  if (upgraded.shield && card.shield) {
    desc = desc.replace(`${card.shield}`, `${upgraded.shield}`);
  }
  upgraded.description = desc;

  return upgraded;
}

/**
 * Clone a card with a fresh unique instance ID for the player deck or hand
 */
export function createCardInstance(baseId: string, level: number = 0): Card {
  const template = CARD_DATABASE[baseId] || CARD_DATABASE.KINETIC_STRIKE;
  let card: Card = {
    ...template,
    id: `${template.baseId}_${Math.random().toString(36).substring(2, 9)}`,
    level: 0
  };

  for (let i = 0; i < level; i++) {
    card = upgradeCard(card);
  }

  return card;
}
