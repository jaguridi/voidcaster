import { StoryEvent } from '../types/game';

export const STORY_EVENTS: Record<string, StoryEvent> = {
  DERELICT_AI_CORE: {
    id: 'DERELICT_AI_CORE',
    title: 'Terminal de IA Abandonada',
    location: 'Cubierta de Servidores Primarios - Sector 1',
    speakerName: 'Sub-Rutina Echo-4',
    speakerTitle: 'Fragmento de Inteligencia Artificial Confinada',
    speakerQuote: '...ADVERTENCIA: PROTOCOLO DE PURGA INICIADO... NECESITO UN ANFITRIÓN ANTES DEL BORRADO CUÁNTICO...',
    speakerAvatarId: 'ai_core',
    speakerColor: '#00f0ff',
    description: 'Una torre de servidores cuánticos parpadea en la penumbra. Una voz sintetizada y temblorosa emite un código de socorro en bucle a través del intercomunicador local.',
    image: 'ai_core',
    options: [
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
      },
      {
        id: 'opt_salvage',
        text: 'Desmantelar los condensadores de aleación (Seguro)',
        successOutcome: {
          storyText: 'Con herramientas de corte extraes metales preciosos y baterías intactas.',
          creditsDelta: 30
        }
      },
      {
        id: 'opt_implant',
        text: 'Extraer e injertar el procesador de nanitos en tu exoesqueleto',
        requirementText: 'Cuesta 6 de HP',
        check: { type: 'HP_MIN', value: 10 },
        successOutcome: {
          storyText: 'Soportas el dolor mientras los nanitos se integran bajo tu epidermis metálica.',
          hpDelta: -6,
          gainImplantId: 'NANITE_SUB_DERMAL'
        }
      }
    ]
  },
  CYBER_BLACK_MARKET: {
    id: 'CYBER_BLACK_MARKET',
    title: 'El Contrabandista de las Sombras',
    location: 'Esclusa de Despresurización Cero - Sector 2',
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
        text: 'Entrar a la cámara de rejuvenecimiento celular (Restaurar 25 HP)',
        successOutcome: {
          storyText: 'El gel criogénico sella tus heridas y repara los microcircuitos dañados. ¡Recuperas 25 de HP!',
          hpDelta: 25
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
    location: 'Túneles de Desecho - Sector 2',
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
    location: 'Túnel de Confinamiento Gravitacional - Sector 3',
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
  }
};
