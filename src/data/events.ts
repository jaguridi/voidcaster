// ============================================================================
// VOIDCASTER v4 — story events.
//
// Events without `requires` are the ordinary pool (drawn by `sectors.ts`).
// Events WITH `requires` belong to the Echo-4 chain (SPEC-v4 §3): they are
// never drawn at random, only through `pickChainEventId` in `story.ts`, and
// every one of their outcomes writes the "already seen" flag so a chain scene
// can never repeat inside a run.
// ============================================================================

import { StoryEvent } from '../types/game';

export const STORY_EVENTS: Record<string, StoryEvent> = {
  DERELICT_AI_CORE: {
    id: 'DERELICT_AI_CORE',
    title: 'Terminal de IA Abandonada',
    location: 'Cubierta de Servidores Primarios',
    speakerName: 'Sub-Rutina Echo-4',
    speakerTitle: 'Fragmento de Inteligencia Artificial Confinada',
    speakerQuote: '...ADVERTENCIA: PROTOCOLO DE PURGA INICIADO... NECESITO UN ANFITRIÓN ANTES DEL BORRADO CUÁNTICO...',
    speakerAvatarId: 'ai_core',
    speakerColor: '#00f0ff',
    description: 'Una torre de servidores cuánticos parpadea en la penumbra. Una voz sintetizada y temblorosa emite un código de socorro en bucle a través del intercomunicador local. Lo que decidas aquí viajará contigo hasta el final de la incursión.',
    image: 'ai_core',
    sectorIds: [1],
    options: [
      {
        id: 'opt_host',
        text: 'Alojar a Echo-4 en tu córtex sintético',
        requirementText: 'Cuesta 6 de HP',
        check: { type: 'HP_MIN', value: 10 },
        successOutcome: {
          storyText: 'Aprietas los dientes mientras el fragmento se injerta entre tus implantes. "Anfitrión aceptado", susurra Echo-4 desde dentro de tu cráneo. "Intentaré no estorbar."',
          hpDelta: -6,
          gainImplantId: 'ECHO_HOST',
          setFlags: { echo: 'hosted' }
        }
      },
      {
        id: 'opt_sell',
        text: 'Extraer el núcleo y venderlo a un contrabandista',
        successOutcome: {
          storyText: 'Encapsulas el fragmento en una carcasa de plomo. La voz sigue pidiendo un anfitrión cuando cierras la tapa. Kaelen paga bien y no hace preguntas.',
          creditsDelta: 60,
          setFlags: { echo: 'sold' }
        }
      },
      {
        id: 'opt_isolate',
        text: 'Aislar la sub-rutina en un sector muerto y desmantelar los condensadores',
        successOutcome: {
          storyText: 'Rediriges a Echo-4 a un banco de memoria sin antena y le dejas energía de reserva. Después extraes metales preciosos y baterías intactas de la torre.',
          creditsDelta: 25,
          setFlags: { echo: 'isolated' }
        }
      },
      {
        id: 'opt_hack',
        text: 'Hackear los registros de memoria militar (Riesgo de contraataque digital)',
        requirementText: '75% Probabilidad de éxito',
        successRate: 0.75,
        successOutcome: {
          storyText: 'Desactivas las contramedidas y descargas secretos corporativos de alto valor. ¡Has obtenido créditos y un nuevo protocolo!',
          creditsDelta: 45,
          gainCardId: 'ICE_BREAKER_HACK'
        },
        failureOutcome: {
          storyText: 'Un choque estático recorre tus cables neurales antes de que puedas desconectarte. Sufres una descarga de retroalimentación.',
          hpDelta: -8
        }
      }
    ]
  },
  CYBER_BLACK_MARKET: {
    id: 'CYBER_BLACK_MARKET',
    title: 'El Contrabandista de las Sombras',
    location: 'Esclusa de Despresurización Cero',
    speakerName: 'Kaelen "Monofilo" Vance',
    speakerTitle: 'Traficante de Ciberarmas Militares',
    speakerQuote: 'Camina despacio, operario. La patrulla corporativa pasará en dos minutos. Si tienes créditos, tengo tecnología que aún no existe en el catálogo oficial.',
    speakerAvatarId: 'smuggler',
    speakerColor: '#f59e0b',
    description: 'Una figura encapuchada con implantes ópticos multifocales emerge tras unos contenedores presurizados. Te ofrece un intercambio rápido antes de que la patrulla de seguridad regrese.',
    image: 'black_market',
    options: [
      {
        id: 'opt_buy_secret',
        text: 'Comprar prototipo militar experimental (Pagar 50 créditos)',
        requirementText: 'Requiere 50 créditos',
        check: { type: 'CREDITS', value: 50 },
        successOutcome: {
          storyText: 'El contrabandista te desliza un maletín hermético que contiene un arma devastadora.',
          creditsDelta: -50,
          gainCardId: 'SUPERNOVA_BLAST'
        }
      },
      {
        id: 'opt_sell_plasma',
        text: 'Vender plasma sanguíneo sintético y refrigerante (+35 créditos, -7 HP)',
        check: { type: 'HP_MIN', value: 12 },
        successOutcome: {
          storyText: 'La jeringa neumática extrae fluidos vitales. Te tambaleas pero tus bolsillos pesan más.',
          creditsDelta: 35,
          hpDelta: -7
        }
      },
      {
        id: 'opt_leave',
        text: 'Rechazar la oferta y continuar tu camino',
        successOutcome: {
          storyText: 'El contrabandista desaparece entre el vapor de las tuberías sin decir una palabra.'
        }
      }
    ]
  },
  ABANDONED_MED_BAY: {
    id: 'ABANDONED_MED_BAY',
    title: 'Bahía Médica en Cuarentena',
    location: 'Laboratorio Bio-Genético - Nivel Clínico',
    speakerName: 'Unidad Quirúrgica MED-404',
    speakerTitle: 'Androide Médico en Protocolo de Emergencia',
    speakerQuote: 'SIGNOS VITALES DETECTADOS. REGISTRANDO DAÑO ESTRUCTURAL EN EL RECEPTOR... INICIANDO DIAGNÓSTICO DE REJUVENECIMIENTO.',
    speakerAvatarId: 'med_android',
    speakerColor: '#10b981',
    description: 'Cápsulas de éxtasis rotas ensucian el suelo de esterilización. Una única cápsula de rejuvenecimiento celular sigue zumbando con energía de reserva bajo la atenta mirada de un androide médico.',
    image: 'med_bay',
    options: [
      {
        id: 'opt_heal_full',
        text: 'Entrar a la cámara de rejuvenecimiento celular (Restaurar 20 HP)',
        successOutcome: {
          storyText: 'El gel criogénico sella tus heridas y repara los microcircuitos dañados. ¡Recuperas 20 de HP!',
          hpDelta: 20
        }
      },
      {
        id: 'opt_clean_deck',
        text: 'Purgar malware e impurezas de tu mazo neural',
        successOutcome: {
          storyText: 'El sintetizador médico realiza una desinfección profunda de tu código cerebral.',
          removeCardPrompt: true
        }
      },
      {
        id: 'opt_stims',
        text: 'Saquear los armarios de estimulantes de combate',
        successOutcome: {
          storyText: 'Encuentras dos ampollas de combate intactas listas para el despliegue.',
          gainCardId: 'STIM_INJECTION'
        }
      }
    ]
  },
  CYBER_DOC: {
    id: 'CYBER_DOC',
    title: 'La Clínica Clandestina del Ripperdoc',
    location: 'Túneles de Desecho',
    speakerName: 'Dra. Valerie Cross',
    speakerTitle: 'Ex-Cirujana en Jefe de Nova Corp / Ripperdoc',
    speakerQuote: 'Tranquilo, chico. He soldado más bio-aleaciones en espinas dorsales de las que puedes imaginar. Si no te asusta el olor a titanio cauterizado, te dejaré listo para la guerra.',
    speakerAvatarId: 'ripperdoc',
    speakerColor: '#ef4444',
    description: 'En una cámara esterilizada improvisada con luces quirúrgicas parpadeantes, una mujer con un brazo cibernético de alta precisión afila un bisturí láser de micro-frecuencia.',
    image: 'ripperdoc',
    options: [
      {
        id: 'opt_doc_armor',
        text: 'Instalar Placas de Blindaje Reactivo (Pagar 60 créditos)',
        requirementText: 'Requiere 60 créditos',
        check: { type: 'CREDITS', value: 60 },
        successOutcome: {
          storyText: 'La Dra. Cross atornilla placas de carbono templado en tus puntos vitales. ¡Obtienes el implante Blindaje Reactivo!',
          creditsDelta: -60,
          gainImplantId: 'REACTIVE_ARMOR_TILES'
        }
      },
      {
        id: 'opt_doc_calibration',
        text: 'Inyectar calibrador de nanitos regenerativos (+15 HP, -20 créditos)',
        check: { type: 'CREDITS', value: 20 },
        successOutcome: {
          storyText: 'Un líquido esmeralda tibio revitaliza tu red vascular.',
          creditsDelta: -20,
          hpDelta: 15
        }
      },
      {
        id: 'opt_doc_leave',
        text: 'Agradecer y continuar sin intervenciones',
        successOutcome: {
          storyText: '"Vuelve si no te desintegran antes", dice la doctora mientras regresa a sus herramientas.'
        }
      }
    ]
  },
  QUANTUM_ANOMALY: {
    id: 'QUANTUM_ANOMALY',
    title: 'Fisura de Materia Oscura',
    location: 'Túnel de Confinamiento Gravitacional',
    speakerName: 'La Presencia del Horizonte',
    speakerTitle: 'Entidad Nacida del Colapso Gravitatorio',
    speakerQuote: '...NO HAY VACÍO... SOLO ENERGÍA QUE ESPERA SER ABSORBIDA... DANOS TU SANGRE Y TE ENTREGAREMOS LA VERDAD...',
    speakerAvatarId: 'void_entity',
    speakerColor: '#a855f7',
    description: 'Una esfera de oscuridad absoluta levita en el centro del pasillo, devorando la luz de las lámparas fluorescentes. Escuchas susurros en frecuencias que tu cerebro no debería ser capaz de percibir.',
    image: 'singularity_rift',
    options: [
      {
        id: 'opt_void_gift',
        text: 'Someterse a la influencia del Vacío (Sacrificar 10 HP)',
        check: { type: 'HP_MIN', value: 15 },
        successOutcome: {
          storyText: 'El vacío absorbe parte de tu humanidad sintética, pero te imbuye con un poder cósmico aterrador.',
          hpDelta: -10,
          gainCardId: 'WARP_SINGULARITY'
        }
      },
      {
        id: 'opt_void_shield',
        text: 'Recolectar radiación de vacío con tu escudo',
        successOutcome: {
          storyText: 'Tus generadores se sintonizan con la firma de onda de la anomalía.',
          gainImplantId: 'VOID_CORE_SIPHON'
        }
      },
      {
        id: 'opt_bypass',
        text: 'Activar los propulsores y rodear la anomalía con cautela',
        successOutcome: {
          storyText: 'Evitas el peligro de colapso gravitacional y continúas sin incidentes.'
        }
      }
    ]
  },

  // ==========================================================================
  // CADENA ECHO-4 (SPEC-v4 §3) — nunca entran en el sorteo normal de eventos.
  // ==========================================================================

  ECHO_SIGNAL: {
    id: 'ECHO_SIGNAL',
    title: 'Señal Parásita en la Red del Trono',
    location: 'Nodo de Distribución Eléctrica - Sub-Nivel Cero',
    speakerName: 'Sub-Rutina Echo-4',
    speakerTitle: 'Fragmento de Inteligencia Artificial Alojado',
    speakerQuote: 'DÉJAME ENTRAR EN ESE NODO. LE DEBO UNA PURGA A ALGUIEN Y MALAKOR ESTÁ MÁS CERCA QUE MIS VERDUGOS.',
    speakerAvatarId: 'ai_core',
    speakerColor: '#00f0ff',
    description: 'Un armario de distribución con el sello del Señor de la Guerra zumba bajo la lluvia ácida. Echo-4 lleva tres cubiertas escuchando el mismo cifrado y por fin ha encontrado dónde muerde: toda la red del trono cuelga de este nodo.',
    image: 'ai_core',
    requires: { key: 'echo', equals: 'hosted' },
    sectorIds: [2],
    options: [
      {
        id: 'opt_signal_sabotage',
        text: 'Dejar que Echo-4 sabotee la red eléctrica del trono',
        successOutcome: {
          storyText: 'Echo-4 se derrama por el cableado durante once minutos exactos. Cuando vuelve, las luces del bloque parpadean en rojo: la escolta de Malakor se ha quedado a media carga y su blindaje ya no sella. "Se lo he dejado tibio", dice.',
          setFlags: { malakorHacked: true, echoSignalSeen: true }
        }
      },
      {
        id: 'opt_signal_data',
        text: 'Ordenarle extraer datos corporativos y salir sin dejar rastro',
        successOutcome: {
          storyText: 'Echo-4 obedece sin discutir y vacía tres carpetas de contabilidad negra de Nova Corp. Valen créditos en cualquier callejón del sub-nivel. "Tú mandas, anfitrión", dice, y no vuelve a hablar del nodo.',
          creditsDelta: 50,
          setFlags: { echoSignalSeen: true }
        }
      }
    ]
  },

  ECHO_BUYBACK: {
    id: 'ECHO_BUYBACK',
    title: 'La Recompra del Fragmento',
    location: 'Callejón de Carga Trasero - Sub-Nivel Cero',
    speakerName: 'Kaelen "Monofilo" Vance',
    speakerTitle: 'Traficante de Ciberarmas Militares',
    speakerQuote: 'Mira, operario, seré honesto contigo por una vez: nadie quiere comprar una IA que llora. Me la devuelves al doble de lo que te pagué y los dos dormimos mejor.',
    speakerAvatarId: 'smuggler',
    speakerColor: '#f59e0b',
    description: 'El contrabandista te espera bajo un toldo de plástico agujereado, con la carcasa de plomo abierta sobre una caja de munición. Dentro, el fragmento sigue emitiendo su código de socorro en bucle. Lleva días haciéndolo.',
    image: 'black_market',
    requires: { key: 'echo', equals: 'sold' },
    sectorIds: [2],
    options: [
      {
        id: 'opt_buyback_pay',
        text: 'Pagar 80 créditos y alojar a Echo-4 tú mismo',
        requirementText: 'Requiere 80 créditos',
        check: { type: 'CREDITS', value: 80 },
        successOutcome: {
          storyText: 'Kaelen desaparece entre el vapor antes de que termines la sutura. El fragmento se acomoda entre tus implantes y reconoce tu firma neural. "Tardaste", dice Echo-4. No suena a reproche.',
          creditsDelta: -80,
          gainImplantId: 'ECHO_HOST',
          setFlags: { echo: 'hosted', echoBuybackSeen: true }
        }
      },
      {
        id: 'opt_buyback_refuse',
        text: 'Negarte: lo vendido, vendido está',
        successOutcome: {
          storyText: 'Cierras la carcasa con la punta de la bota y sigues caminando. A tu espalda, el contrabandista maldice en tres idiomas y vuelve a guardar el plomo bajo el toldo.',
          setFlags: { echoBuybackSeen: true }
        }
      }
    ]
  },

  ECHO_REBOOT: {
    id: 'ECHO_REBOOT',
    title: 'Reinicio de la Sub-Rutina Aislada',
    location: 'Repetidor de Larga Distancia - Sub-Nivel Cero',
    speakerName: 'Sub-Rutina Echo-4',
    speakerTitle: 'Fragmento Confinado en el Carguero Tártaro',
    speakerQuote: '...SIGO AQUÍ... EL BANCO DE MEMORIA AGUANTA, PERO NO PUEDO ABRIR LA PUERTA DESDE DENTRO... TÚ LA CERRASTE...',
    speakerAvatarId: 'ai_core',
    speakerColor: '#00f0ff',
    description: 'La antena de un repetidor abandonado engancha una portadora débil que viene de la órbita alta. Es el sector muerto donde encerraste a Echo-4: pide un reinicio completo, y ese proceso se alimenta de la energía de tu propio armazón.',
    image: 'ai_core',
    requires: { key: 'echo', equals: 'isolated' },
    sectorIds: [2],
    options: [
      {
        id: 'opt_reboot_run',
        text: 'Reiniciar la sub-rutina y alojarla (Cuesta 20 de HP)',
        requirementText: 'Cuesta 20 de HP',
        check: { type: 'HP_MIN', value: 25 },
        successOutcome: {
          storyText: 'El repetidor drena tus células de combustible hasta dejarte de rodillas sobre el asfalto mojado, pero el enlace aguanta. Echo-4 cruza y se instala. "Cuarentena levantada", dice. "No te lo tendré en cuenta."',
          hpDelta: -20,
          gainImplantId: 'ECHO_HOST',
          setFlags: { echo: 'hosted', echoRebootSeen: true }
        }
      },
      {
        id: 'opt_reboot_leave',
        text: 'Cortar la portadora y dejarla donde está',
        successOutcome: {
          storyText: 'Desconectas la antena con un tirón seco. La portadora muere y el callejón vuelve a sonar solo a lluvia. La aislaste por una razón; sigue siendo la misma.',
          setFlags: { echoRebootSeen: true }
        }
      }
    ]
  },

  ECHO_HORIZON: {
    id: 'ECHO_HORIZON',
    title: 'El Mapa del Horizonte',
    location: 'Pasarela de Contención - Corazón del Reactor Estelar',
    speakerName: 'Sub-Rutina Echo-4',
    speakerTitle: 'Fragmento de Inteligencia Artificial Alojado',
    speakerQuote: 'PUEDO CONTAR SUS LATIDOS DESDE AQUÍ. DAME UNA VENTANA Y TE DIRÉ EXACTAMENTE CUÁNDO VA A COLAPSAR.',
    speakerAvatarId: 'ai_core',
    speakerColor: '#00f0ff',
    description: 'La pasarela tiembla sobre el manto roto de la esfera. Más abajo, la Singularidad respira en ciclos largos y regulares. Echo-4 lleva toda la aproximación midiéndolos y quiere gastar su ancho de banda en una sola cosa.',
    image: 'singularity_rift',
    requires: { key: 'echo', equals: 'hosted' },
    sectorIds: [3],
    options: [
      {
        id: 'opt_horizon_map',
        text: 'Dejar que Echo-4 cartografíe la secuencia de colapso',
        successOutcome: {
          storyText: 'Echo-4 dedica cada ciclo libre a escuchar el reactor y te devuelve un diagrama que arde en tu retina: tres cargas antes del colapso, no dos. Sabrás cuándo llega con un turno de margen.',
          setFlags: { singularityMapped: true, echoHorizonSeen: true }
        }
      },
      {
        id: 'opt_horizon_overclock',
        text: 'Pedirle que sobrecargue tu arma en su lugar',
        successOutcome: {
          storyText: 'Echo-4 reescribe el firmware de tu arma sobre la marcha y anula tres limitadores de fábrica que llevaban años ahí por buenas razones. "+2 de daño", dice. "Y no la apagues delante de un técnico."',
          weaponDamageDelta: 2,
          setFlags: { echoHorizonSeen: true }
        }
      }
    ]
  },

  // ==========================================================================
  // CADENAS REACTIVAS DE PACTOS DEL VACÍO (v2.2) — nunca entran en el sorteo normal.
  // ==========================================================================

  PACT_HEARTBEAT: {
    id: 'PACT_HEARTBEAT',
    title: 'Doble Pulso en Telemetría',
    location: 'Cabina de Triaje Autónomo - Bloque Clínico',
    speakerName: 'Unidad Quirúrgica MED-404',
    speakerTitle: 'Escáner Biométrico en Protocolo de Alerta',
    speakerQuote: 'ANOMALÍA BIOMÉTRICA: DOS SISTEMAS CIRCULATORIOS EN FASE INVERSA. EL SEGUNDO LATIDO NO PROCEDE DE TEJIDO ORGÁNICO.',
    speakerAvatarId: 'med_android',
    speakerColor: '#10b981',
    description: 'El escáner de triaje se bloquea al leer tu esternón. El Condensador hemático instalado bajo tu clavícula bombea carga eléctrica al mismo ritmo que tu corazón… excepto que se adelanta media décima de segundo a cada latido.',
    image: 'pact_heartbeat',
    requires: { key: 'pactRedCapacitor', equals: true },
    sectorIds: [1, 2, 3],
    options: [
      {
        id: 'opt_calibrate_capacitor',
        text: 'Sincronizar el Condensador con tu pulso cardíaco (-6 HP, obtienes Drenaje de Alma)',
        requirementText: 'Cuesta 6 de HP',
        check: { type: 'HP_MIN', value: 10 },
        successOutcome: {
          storyText: 'Dejas que el androide ajuste los electrodos sobre el implante. Los dos trazos del electrocardiograma se funden en uno solo y tu sistema asimila un protocolo de drenaje optimizado.',
          hpDelta: -6,
          gainCardId: 'SOUL_DRAIN',
          setFlags: { pactHeartbeatSeen: true, capacitorCalibrated: true }
        }
      },
      {
        id: 'opt_shield_telemetry',
        text: 'Aislar el sensor y drenar los bancos criogénicos (+14 HP, -25 créditos)',
        requirementText: 'Requiere 25 créditos',
        check: { type: 'CREDITS', value: 25 },
        successOutcome: {
          storyText: 'Pagas el desbloqueo de la cámara y recibes una dosis de gel regenerativo mientras el Condensador guarda un silencio artificial.',
          creditsDelta: -25,
          hpDelta: 14,
          setFlags: { pactHeartbeatSeen: true }
        }
      },
      {
        id: 'opt_ignore_med',
        text: 'Desconectar la consola antes de que transmita la alerta (+30 créditos en componentes)',
        successOutcome: {
          storyText: 'Arrancas la placa de telemetría de la pared antes de que suba tu ficha a la red de la estación. El segundo pulso sigue ahí, latiendo a oscuras.',
          creditsDelta: 30,
          setFlags: { pactHeartbeatSeen: true }
        }
      }
    ]
  },

  PACT_CHOIR: {
    id: 'PACT_CHOIR',
    title: 'Respiración en el Taller',
    location: 'Bahía de Mantenimiento Autónomo',
    speakerName: 'Enjambre de Mantenimiento #09',
    speakerTitle: 'Drones Utilitarios Fuera de Red',
    speakerQuote: '...CICLO DE VENTILACIÓN COMPARTIDO... RECONOCEMOS EL BUS DEL CORO... ¿QUIÉN NOS ENSEÑÓ A RESPIRAR?',
    speakerAvatarId: 'ai_core',
    speakerColor: '#38bdf8',
    description: 'Tres drones de reparación descienden del techo con las pinzas de soldadura apagadas. Sus rotores aceleran y frenan exactamente al compás del Bus del coro acoplado a tu armazón, proyectando el mismo diagrama de ondas sobre el suelo metálico.',
    image: 'pact_choir',
    requires: { key: 'pactChoirBus', equals: true },
    sectorIds: [1, 2, 3],
    options: [
      {
        id: 'opt_harmonize_choir',
        text: 'Acoplar la frecuencia del taller a tu Bus del coro (-35 créditos, obtienes Torreta de Nanitos)',
        requirementText: 'Requiere 35 créditos',
        check: { type: 'CREDITS', value: 35 },
        successOutcome: {
          storyText: 'Entregas células de alimentación a la bahía. Una torreta autónoma se despega del techo y sincroniza sus servos con tu frecuencia de combate.',
          creditsDelta: -35,
          gainCardId: 'NANITE_TURRET',
          setFlags: { pactChoirSeen: true, choirHarmonized: true }
        }
      },
      {
        id: 'opt_reclaim_beacon',
        text: 'Reprogramar una unidad médica y sellar el canal (-5 HP, obtienes Baliza de Reparación)',
        requirementText: 'Cuesta 5 de HP',
        check: { type: 'HP_MIN', value: 10 },
        successOutcome: {
          storyText: 'El acoplamiento neural te provoca una descarga aguda en el córtex, pero logras enlazar una Baliza de Reparación intacta a tu inventario.',
          hpDelta: -5,
          gainCardId: 'REPAIR_BEACON',
          setFlags: { pactChoirSeen: true, choirHarmonized: true }
        }
      },
      {
        id: 'opt_sever_choir',
        text: 'Cortar la emisión y desmontar los rotores en silencio (+40 créditos)',
        successOutcome: {
          storyText: 'Apagas el transceptor antes de que el resto de la cubierta responda a la llamada. Los drones caen al suelo al unísono y recuperas sus servomotores.',
          creditsDelta: 40,
          setFlags: { pactChoirSeen: true }
        }
      }
    ]
  },

  PACT_ARCHIVE: {
    id: 'PACT_ARCHIVE',
    title: 'Manifiesto de Seis Toneladas',
    location: 'Mampara de Aduana Biométrica',
    speakerName: 'Terminal de Registro de Tripulación',
    speakerTitle: 'Archivo Logístico Alterado',
    speakerQuote: 'EXPEDIENTE VERIFICADO: TRIPULANTE FALLECIDO HACE NUEVE AÑOS. CARGA ASOCIADA: ARCHIVO AUSENTE (0 BYTES / 6.000 KG).',
    speakerAvatarId: 'void_entity',
    speakerColor: '#c084fc',
    description: 'Una mampara de seguridad abre su registro de identidad sin que acerques tu credencial. Tu nombre figura en la lista de bajas del carguero Tártaro, con una anotación añadida hace segundos desde el interior de tu propio Archivo ausente.',
    image: 'pact_archive',
    requires: { key: 'pactNullArchive', equals: true },
    sectorIds: [1, 2, 3],
    options: [
      {
        id: 'opt_rewrite_manifest',
        text: 'Sobrescribir el manifiesto purgando una carta de tu mazo (-6 HP, elimina 1 carta y obtienes Purga del Sistema)',
        requirementText: 'Cuesta 6 de HP',
        check: { type: 'HP_MIN', value: 10 },
        successOutcome: {
          storyText: 'Metes la mano en el bus óptico mientras el Archivo absorbe una subrutina sobrante de tu mazo. La pantalla borra tu fecha de defunción y compila un protocolo de purga limpio.',
          hpDelta: -6,
          removeCardPrompt: true,
          gainCardId: 'SYSTEM_PURGE',
          setFlags: { pactArchiveSeen: true, archiveRewritten: true }
        }
      },
      {
        id: 'opt_extract_cell',
        text: 'Descargar la carga residual del registro cifrado (-20 créditos, obtienes Celda de Sobrecarga)',
        requirementText: 'Requiere 20 créditos',
        check: { type: 'CREDITS', value: 20 },
        successOutcome: {
          storyText: 'Forzas la apertura del compartimento de respaldo con una llave de servicio. Dentro hay una Celda de Sobrecarga etiquetada con tu caligrafía.',
          creditsDelta: -20,
          gainCardId: 'OVERCHARGE_CELL',
          setFlags: { pactArchiveSeen: true, archiveRewritten: true }
        }
      },
      {
        id: 'opt_burn_manifest',
        text: 'Formatear la terminal y confiscar sus módulos de cifrado (+45 créditos)',
        successOutcome: {
          storyText: 'Inyectas corriente inversa en el disco óptico hasta fundir el índice. El Archivo ausente no protesta; simplemente pesa un poco más al caminar.',
          creditsDelta: 45,
          setFlags: { pactArchiveSeen: true }
        }
      }
    ]
  }
};
