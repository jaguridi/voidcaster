import { StoryEvent } from '../types/game';

export const STORY_EVENTS: Record<string, StoryEvent> = {
  DERELICT_AI_CORE: {
    id: 'DERELICT_AI_CORE',
    title: 'Terminal de IA Abandonada',
    location: 'Cubierta de Servidores Primarios - Sector 1',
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
    location: 'Esclusa de Despresurización Cero',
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
    location: 'Laboratorio Bio-Genético',
    description: 'Cápsulas de éxtasis rotas ensucian el suelo de esterilización. Una única cápsula de rejuvenecimiento celular sigue zumbando con energía de reserva.',
    image: 'med_bay',
    options: [
      {
        id: 'opt_heal_full',
        text: 'Entrar a la cámara de rejuvenecimiento celular',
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
  QUANTUM_ANOMALY: {
    id: 'QUANTUM_ANOMALY',
    title: 'Fisura de Materia Oscura',
    location: 'Túnel de Confinamiento Gravitacional',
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
