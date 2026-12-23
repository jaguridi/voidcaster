// Story events added in 3.0, three per sector. Same rules as events.ts: ordinary
// pool, one scene each, every cost readable before choosing. The fourth option
// belongs to a single class and is hidden from the others.
import type { StoryEvent } from '../types/game';

export const DEEP_EVENTS: Record<string, StoryEvent> = {
  HYDROPONIC_GARDEN: {
    id: 'HYDROPONIC_GARDEN',
    title: 'Jardín sin dueño',
    location: 'Cubierta de Cultivo 7',
    description: 'Las plantas rompieron las bandejas hace años y ahora trepan por los cables. Entre ellas, un robot jardinero cubierto de flores sigue regando con un depósito vacío. Al verte, corta un fruto pálido y te lo ofrece con las dos manos.',
    image: 'hydroponics',
    sectorIds: [1],
    options: [
      {
        id: 'opt_garden_eat',
        text: 'Comer el fruto',
        successOutcome: {
          storyText: 'Sabe a lluvia, y tú nunca has visto llover. Las heridas se cierran. Algo muy pequeño también se instala, y empieza a contar.',
          hpDelta: 22,
          gainCardId: 'MALWARE_GLITCH'
        }
      },
      {
        id: 'opt_garden_water',
        text: 'Llenar su depósito con tu refrigerante',
        check: { type: 'CREDITS', value: 20 },
        successOutcome: {
          storyText: 'Gastas el refrigerante de reserva. El jardinero riega una maceta, luego otra, y cuando termina se quita del pecho la baliza de reparación y la deja en tu mano. Ya no la necesita: tiene agua.',
          creditsDelta: -20,
          gainCardId: 'REPAIR_BEACON'
        }
      },
      {
        id: 'opt_garden_loot',
        text: 'Arrancar los filtros de nanitos de las raíces',
        successOutcome: {
          storyText: 'Los filtros valen dinero. El jardinero te mira trabajar. Cuando te marchas vuelve a plantar, en el hueco que has dejado, exactamente la misma flor.',
          creditsDelta: 35
        }
      },
      {
        id: 'opt_garden_nano',
        text: 'Presentarle tus nanitos al jardín',
        check: { type: 'CLASS', value: 'NANO_MANCER' },
        successOutcome: {
          storyText: 'Tus nanitos y los suyos se reconocen, como dos perros en un parque. Uno de los tallos se endurece, gira sobre sí mismo y apunta a la puerta. Te lo llevas.',
          gainCardId: 'NANITE_TURRET'
        }
      }
    ]
  },
  CRYO_SLEEPERS: {
    id: 'CRYO_SLEEPERS',
    title: 'Los que duermen',
    location: 'Sala de Criogenia',
    description: 'Cuarenta cápsulas, treinta y nueve siluetas inmóviles. En la última, una mano golpea el cristal desde dentro. Despacio, sin fuerza, como quien lleva mucho tiempo haciéndolo.',
    image: 'sleepers',
    sectorIds: [1],
    options: [
      {
        id: 'opt_sleepers_open',
        text: 'Abrir la cápsula',
        check: { type: 'HP_MIN', value: 9 },
        successRate: 0.7,
        successOutcome: {
          storyText: 'La tiradora Ilse Okonkwo lleva nueve años despierta. No pregunta en qué año estáis. Te entrega su fusil, señala la compuerta del jefe y vuelve a tumbarse. Esta vez cierra los ojos.',
          gainCardId: 'GAUSS_SNIPER_SHOT'
        },
        failureOutcome: {
          storyText: 'El cristal se abre y la mano te agarra. Tarda poco en soltarte, pero cuando miras dentro de la cápsula no hay nadie. Nunca lo hubo.',
          hpDelta: -8
        }
      },
      {
        id: 'opt_sleepers_drain',
        text: 'Desviar la energía de la cápsula a tu armazón',
        successOutcome: {
          storyText: 'Tus baterías suben. Los golpes se espacian. Después de un rato ya solo se oye tu respiración.',
          hpDelta: 18
        }
      },
      {
        id: 'opt_sleepers_lockers',
        text: 'Registrar las taquillas sin mirar atrás',
        successOutcome: {
          storyText: 'Anillos, fichas de comedor, una foto de familia. Vendes lo que tiene precio. Mientras rebuscas, los golpes no se detienen en ningún momento.',
          creditsDelta: 40
        }
      }
    ]
  },
  SEALED_CONTAINER: {
    id: 'SEALED_CONTAINER',
    title: 'Contenedor cero',
    location: 'Bodega Vacía',
    description: 'Un solo contenedor en el centro de una bodega para seis mil. Lo soldaron desde dentro. Hay arañazos alrededor de la cerradura y luz bajo la puerta. El manifiesto dice: «No abrir. No preguntar. No escuchar».',
    image: 'sealed_container',
    sectorIds: [1],
    options: [
      {
        id: 'opt_container_cut',
        text: 'Cortar la soldadura',
        check: { type: 'HP_MIN', value: 9 },
        successOutcome: {
          storyText: 'El calor del corte te quema los brazos. Dentro hay una silla, una lámpara encendida y una válvula adrenal que late sin estar conectada a nadie. Encaja en ti a la primera.',
          hpDelta: -8,
          gainImplantId: 'ADRENAL_SURGE_VALVE'
        }
      },
      {
        id: 'opt_container_listen',
        text: 'Apoyar el casco y escuchar',
        successOutcome: {
          storyText: 'Alguien recita tu nombre completo, incluido el que no le has dicho a nadie. A cambio de callar te pide que olvides una cosa. Te deja elegir cuál.',
          removeCardPrompt: true
        }
      },
      {
        id: 'opt_container_sell',
        text: 'Vender las coordenadas a un comprador anónimo',
        successOutcome: {
          storyText: 'El pago llega en cuatro segundos. El comprador ni siquiera ha preguntado el precio. Escribe: «Por fin».',
          creditsDelta: 45
        }
      }
    ]
  },
  FIGHT_PIT: {
    id: 'FIGHT_PIT',
    title: 'El foso',
    location: 'Subterráneo 4, sin licencia',
    speakerName: 'Tábata Cinco',
    speakerTitle: 'Corredora de apuestas',
    speakerQuote: 'El campeón lleva once combates sin perder y doce sin dormir. Yo que tú me lo pensaba, pero me conviene que no lo hagas.',
    speakerAvatarId: 'broker',
    speakerColor: '#ff6fb5',
    description: 'Una jaula circular bajo una lámpara blanca. El público no grita: golpea la malla con los nudillos, todos a la vez, cada vez más deprisa. Hay sangre y aceite en el suelo, y nadie distingue ya cuál es cuál.',
    image: 'fight_pit',
    sectorIds: [2],
    options: [
      {
        id: 'opt_pit_fight',
        text: 'Pelear por la bolsa',
        check: { type: 'HP_MIN', value: 13 },
        successRate: 0.65,
        successOutcome: {
          storyText: 'Aguantas hasta que se duerme de pie. Lo tumbas con cuidado. La malla deja de sonar y en el silencio Tábata cuenta los billetes dos veces.',
          creditsDelta: 90
        },
        failureOutcome: {
          storyText: 'No era cansancio, era paciencia. Te sacan de la jaula por los tobillos. Tábata te mete quince créditos en el bolsillo: «Por el espectáculo».',
          hpDelta: -12,
          creditsDelta: 15
        }
      },
      {
        id: 'opt_pit_learn',
        text: 'Entrenar con el campeón retirado',
        check: { type: 'HP_MIN', value: 7 },
        successOutcome: {
          storyText: 'Tiene un ojo de cristal y una sola lección: «Deja que te den. Luego ya sabes dónde tienen la mano». Te lo explica varias veces.',
          hpDelta: -6,
          gainCardId: 'COUNTER_STRIKE'
        }
      },
      {
        id: 'opt_pit_leave',
        text: 'Vaciar los bolsillos del público distraído',
        successOutcome: {
          storyText: 'Todos miran la jaula. Sales por la puerta de atrás con unos cuantos créditos y un mechero que no es tuyo.',
          creditsDelta: 30
        }
      },
      {
        id: 'opt_pit_exo',
        text: 'Entrar en la jaula sin levantar las manos',
        check: { type: 'CLASS', value: 'EXO_DREADNOUGHT' },
        successOutcome: {
          storyText: 'Te golpea durante seis minutos. Tu blindaje ni siquiera registra una alerta. Al final te pide perdón, llorando, y el público te lanza la recaudación.',
          creditsDelta: 75
        }
      }
    ]
  },
  GHOST_TRAIN: {
    id: 'GHOST_TRAIN',
    title: 'El último tren',
    location: 'Andén Cero, línea cerrada',
    description: 'La línea lleva cerrada desde la inundación, pero el tren está ahí, con las puertas abiertas y las luces encendidas. Al fondo del vagón viaja un único pasajero. No se mueve. El panel anuncia tu nombre como próxima parada.',
    image: 'ghost_train',
    sectorIds: [2],
    options: [
      {
        id: 'opt_train_sleep',
        text: 'Dormir hasta la última parada',
        successOutcome: {
          storyText: 'Despiertas descansado en el mismo andén. El reloj marca la misma hora. En tu sistema hay un archivo nuevo con la fecha de mañana.',
          hpDelta: 24,
          gainCardId: 'MALWARE_GLITCH'
        }
      },
      {
        id: 'opt_train_sit',
        text: 'Sentarte junto al pasajero',
        check: { type: 'HP_MIN', value: 7 },
        successOutcome: {
          storyText: 'Es frío como una compuerta abierta. No te mira, pero te enseña las manos: entre los dedos sostiene una grieta. Te la pasa como quien comparte un cigarrillo.',
          hpDelta: -6,
          gainCardId: 'DARK_MATTER_RIFT'
        }
      },
      {
        id: 'opt_train_search',
        text: 'Registrar los demás vagones',
        check: { type: 'HP_MIN', value: 8 },
        successRate: 0.7,
        successOutcome: {
          storyText: 'Maletas sin dueño, abrigos aún tibios. Encuentras una cartera con más créditos de los que nadie debería llevar en un tren.',
          creditsDelta: 60
        },
        failureOutcome: {
          storyText: 'Las puertas se cierran con tu brazo dentro. El tren avanza un metro, solo uno, y vuelve a abrirlas.',
          hpDelta: -7
        }
      }
    ]
  },
  CABLE_SHRINE: {
    id: 'CABLE_SHRINE',
    title: 'Altar de cables',
    location: 'Estación Inundada',
    description: 'Un trono hecho de cables, pantallas y velas en mitad de un túnel anegado. Miles de hilos rojos cuelgan del techo y se mecen sin corriente de aire. La figura arrodillada habla sin volverse: «Todo lo que se conecta, se perdona».',
    image: 'cable_shrine',
    sectorIds: [2],
    options: [
      {
        id: 'opt_shrine_connect',
        text: 'Sentarte en el trono y conectarte',
        check: { type: 'HP_MIN', value: 8 },
        successOutcome: {
          storyText: 'Durante un segundo eres todas las máquinas de la ciudad, y todas tienen hambre. Cuando te arrancas los cables conservas la clave de una de ellas.',
          hpDelta: -7,
          gainCardId: 'QUANTUM_DECRYPTION'
        }
      },
      {
        id: 'opt_shrine_offer',
        text: 'Ofrecer cuarenta créditos por una bendición para tu arma',
        check: { type: 'CREDITS', value: 40 },
        successOutcome: {
          storyText: 'La figura funde las monedas en una vela y deja caer la cera sobre el cañón. Al enfriarse, el metal zumba en una nota muy baja. Es un buen sonido.',
          creditsDelta: -40,
          weaponDamageDelta: 2
        }
      },
      {
        id: 'opt_shrine_burn',
        text: 'Cortar los hilos y llevarte el cobre',
        successOutcome: {
          storyText: 'El cobre pesa y se vende bien. La figura no te detiene. Solo repite tu número de serie en voz baja, una y otra vez, para no olvidarlo.',
          creditsDelta: 65,
          gainCardId: 'MALWARE_OVERHEAT'
        }
      },
      {
        id: 'opt_shrine_cyber',
        text: 'Leer la plegaria como lo que es: código',
        check: { type: 'CLASS', value: 'CYBER_OPERATIVE' },
        successOutcome: {
          storyText: 'Debajo del rezo hay una rutina de overclocking muy antigua y muy limpia. La copias. La figura asiente: por fin alguien sabe leer.',
          gainCardId: 'OVERCLOCK_ROUTINE'
        }
      }
    ]
  },
  MIRROR_SHIP: {
    id: 'MIRROR_SHIP',
    title: 'Tu cadáver',
    location: 'Un corredor que ya has recorrido',
    description: 'Está sentado contra la pared con tu armadura, tus arañazos y tu número de serie. Lleva muerto unos días. En la mano sujeta una nota a medio escribir: «Si llegas hasta aquí, esta vez no».',
    image: 'mirror_ship',
    sectorIds: [3],
    options: [
      {
        id: 'opt_mirror_strip',
        text: 'Quitarle el proyector de emergencia',
        check: { type: 'HP_MIN', value: 10 },
        successOutcome: {
          storyText: 'El proyector está fundido a sus costillas. Al arrancarlo sientes el tirón en las tuyas. Funciona. A él no le dio tiempo a usarlo.',
          hpDelta: -9,
          gainImplantId: 'HOLOGRAM_EMERGENCY_PROJECTION'
        }
      },
      {
        id: 'opt_mirror_close',
        text: 'Cerrarle los ojos y dejar algo tuyo con él',
        successOutcome: {
          storyText: 'Eliges con qué quedarte y con qué no. Dejas el resto en su regazo. Al incorporarte pesas menos.',
          removeCardPrompt: true
        }
      },
      {
        id: 'opt_mirror_read',
        text: 'Terminar de leer su bitácora',
        check: { type: 'HP_MIN', value: 7 },
        successOutcome: {
          storyText: 'Cuarenta intentos, todos tuyos. En el treinta y uno descubrió cómo volver a arrancar un corazón parado. Lo apunta sin orgullo, como quien anota la compra.',
          hpDelta: -6,
          gainCardId: 'EMERGENCY_DEFIBRILLATOR'
        }
      },
      {
        id: 'opt_mirror_void',
        text: 'Beber lo que le queda',
        check: { type: 'CLASS', value: 'VOID_STALKER' },
        successOutcome: {
          storyText: 'Es la primera vez que tu hambre no discute. Sabe a ti, solo que más cansado.',
          hpDelta: 20,
          gainCardId: 'SOUL_DRAIN'
        }
      }
    ]
  },
  BLIND_OBSERVATORY: {
    id: 'BLIND_OBSERVATORY',
    title: 'Observatorio ciego',
    location: 'Cúpula Meridiana',
    description: 'Un telescopio del tamaño de una catedral apunta a la singularidad. Alguien pintó de negro todas las lentes, una por una, desde dentro. Cientos de cartas estelares flotan en la cúpula, y en todas falta la misma estrella.',
    image: 'blind_observatory',
    sectorIds: [3],
    options: [
      {
        id: 'opt_obs_look',
        text: 'Raspar una lente y mirar',
        check: { type: 'HP_MIN', value: 11 },
        successRate: 0.65,
        successOutcome: {
          storyText: 'Ves el borde: el punto exacto a partir del cual nada vuelve. Ahora sabes dibujarlo.',
          gainCardId: 'EVENT_HORIZON'
        },
        failureOutcome: {
          storyText: 'Algo estaba mirando desde el otro lado, muy cerca del cristal. Tardas un rato en recordar cómo se parpadea.',
          hpDelta: -10
        }
      },
      {
        id: 'opt_obs_paint',
        text: 'Buscar la última lente limpia y pintarla',
        successOutcome: {
          storyText: 'El pincel estaba donde lo dejaron. Al cubrir la última rendija de luz, un ruido que no sabías que oías se detiene. Duermes por primera vez en días.',
          hpDelta: 24
        }
      },
      {
        id: 'opt_obs_maps',
        text: 'Llevarte las cartas estelares',
        successOutcome: {
          storyText: 'Hay coleccionistas que pagan por mapas con errores. Estos solo tienen uno, repetido con mucho cuidado.',
          creditsDelta: 65
        }
      }
    ]
  },
  TIME_WELL: {
    id: 'TIME_WELL',
    title: 'El pozo del tiempo',
    location: 'Plataforma del Eje',
    description: 'El polvo cuelga inmóvil sobre un pozo de luz congelada. Alrededor del borde camina una figura con tu armadura, repetida diez, veinte veces, cada una un poco más atrás que la anterior. Ninguna ha caído todavía.',
    image: 'time_well',
    sectorIds: [3],
    options: [
      {
        id: 'opt_well_rewind',
        text: 'Cambiar treinta créditos por una hora anterior',
        check: { type: 'CREDITS', value: 30 },
        successOutcome: {
          storyText: 'Las monedas caen muy despacio. Cuando tocan la luz, tus heridas aún no han ocurrido.',
          creditsDelta: -30,
          hpDelta: 32
        }
      },
      {
        id: 'opt_well_drop',
        text: 'Dejar caer un recuerdo',
        successOutcome: {
          storyText: 'Una de las figuras se detiene y se agacha a recogerlo. Desde ese momento camina en la otra dirección.',
          removeCardPrompt: true
        }
      },
      {
        id: 'opt_well_reach',
        text: 'Meter el brazo y sacar lo que flota',
        check: { type: 'HP_MIN', value: 9 },
        successOutcome: {
          storyText: 'El brazo te vuelve diez años más viejo y con una ampolla en la mano. En la etiqueta, tu letra: «Ahora o nunca».',
          hpDelta: -8,
          gainCardId: 'ADRENALINE_OVERDRIVE'
        }
      }
    ]
  }
};
