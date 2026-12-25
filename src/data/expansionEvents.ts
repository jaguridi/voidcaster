// Scenes of the two expansions. Same rules as events.ts: one scene each, every cost readable
// before choosing, and always a way out that costs nothing.
import type { StoryEvent } from '../types/game';

export const EXPANSION_EVENTS: Record<string, StoryEvent> = {
  // ==========================================================================
  // La Fosa — sector 11
  // ==========================================================================
  FLOODED_MESS: {
    id: 'FLOODED_MESS',
    title: 'La mesa puesta',
    location: 'Comedor de Estación Batial',
    description: 'El comedor está lleno de agua hasta la cintura y las mesas siguen puestas. Los platos no flotan. En la cabecera hay un cubierto de más, con tu nombre escrito en una servilleta seca.',
    image: 'flooded_mess',
    sectorIds: [11],
    options: [
      {
        id: 'opt_mess_eat', text: 'Sentarte y comer',
        successOutcome: { storyText: 'Está caliente. Comes despacio y el agua no se mueve. Al levantarte, alguien ha retirado ya tu plato y tienes los pies mojados por dentro.', hpDelta: 20, gainCardId: 'MALWARE_WATER' }
      },
      {
        id: 'opt_mess_plates', text: 'Desmontar las placas de lastre de las patas',
        successOutcome: { storyText: 'Pesan lo que tú. Encajan bien en tu armazón, como si las hubieran cortado a medida. La mesa sube hasta el techo y se queda allí.', gainCardId: 'BALLAST_PLATING' }
      },
      {
        id: 'opt_mess_silver', text: 'Llevarte la cubertería',
        successOutcome: { storyText: 'Plata de verdad, con el sello de la compañía. Falta un cuchillo. Buscas cuál de los comensales lo tenía y decides no terminar de buscar.', creditsDelta: 40 }
      }
    ]
  },
  LISTENING_BOOTH: {
    id: 'LISTENING_BOOTH',
    title: 'Cabina de escucha',
    location: 'Puesto Hidrofónico',
    description: 'Una silla, unos auriculares y una pared entera de cintas con fecha. Todas son de esta semana. En la etiqueta de la última pone «usted, dentro de un momento».',
    image: 'listening_booth',
    sectorIds: [11],
    options: [
      {
        id: 'opt_booth_listen', text: 'Ponerte los auriculares', check: { type: 'HP_MIN', value: 9 },
        successOutcome: { storyText: 'Primero oyes el mar. Luego una respiración y, detrás, un golpe, un silencio y dos golpes. Te sangra un oído, pero ya sabes hacer esa llamada.', hpDelta: -8, gainCardId: 'SONAR_PING' }
      },
      {
        id: 'opt_booth_gauge', text: 'Comprar el manómetro del operador', check: { type: 'CREDITS', value: 60 },
        successOutcome: { storyText: 'El dispensador acepta los créditos y suelta la pieza. Aún está tibia. Se ajusta entre dos costillas y mide algo que baja y sube con tu pulso.', creditsDelta: -60, gainImplantId: 'PRESSURE_GAUGE' }
      },
      {
        id: 'opt_booth_erase', text: 'Borrar la última cinta',
        successOutcome: { storyText: 'La cinta se borra entera. Al salir te cuesta recordar por qué habías entrado. Es un alivio pequeño y muy concreto.', removeCardPrompt: true }
      }
    ]
  },
  DECOMPRESSION_CHAMBER: {
    id: 'DECOMPRESSION_CHAMBER',
    title: 'Trescientos segundos',
    location: 'Cámara de Descompresión',
    description: 'El ciclo de descompresión dura cinco minutos. El contador de la pared marca cuatro minutos y cincuenta y nueve segundos, y lleva ahí tanto tiempo que ha manchado la pantalla. Dentro hay un banco y una manta doblada.',
    image: 'decompression_chamber',
    sectorIds: [11],
    options: [
      {
        id: 'opt_chamber_wait', text: 'Esperar el segundo que falta',
        successOutcome: { storyText: 'Te sientas. Te tapas. En algún momento el contador llega a cero y la puerta se abre con un suspiro. No sabes cuánto has dormido. La manta vuelve a estar doblada.', hpDelta: 24 }
      },
      {
        id: 'opt_chamber_manual', text: 'Arrancar el protocolo de la pared',
        successOutcome: { storyText: 'Es una hoja plastificada con diecisiete pasos. El último está tachado y encima alguien ha escrito a mano: «respira».', gainCardId: 'DECOMPRESSION' }
      },
      {
        id: 'opt_chamber_exo', text: 'Forzar la presión contra tu propia coraza', check: { type: 'CLASS', value: 'EXO_DREADNOUGHT' },
        successOutcome: { storyText: 'La cámara empuja. Tú empujas. Las paredes ceden primero, y tu arma sale de allí con el filo más prieto.', weaponDamageDelta: 2 }
      }
    ]
  },
  RETURNED_DIVER: {
    id: 'RETURNED_DIVER',
    title: 'El que subió',
    location: 'Vestuario Húmedo',
    speakerName: 'Buzo sin identificar',
    speakerTitle: 'Desaparecido hace once días',
    speakerQuote: '«¿Ha bajado usted ya? No. Todavía no. Se le nota en que parpadea.»',
    speakerAvatarId: 'returned_diver',
    speakerColor: '#7fe9dc',
    description: 'Está sentado en el banco, chorreando, con el casco entre las manos. La taquilla que tiene detrás lleva su nombre y dentro hay ropa seca. No parece tener intención de cambiarse.',
    image: 'returned_diver',
    sectorIds: [11],
    options: [
      {
        id: 'opt_diver_ask', text: 'Preguntarle qué hay abajo', successRate: 0.6, check: { type: 'HP_MIN', value: 11 },
        successOutcome: { storyText: '«Alguien muy educado», dice. «No te interrumpe nunca.» Te enseña cómo dejó de luchar contra el agua para que el agua luchara por él.', gainCardId: 'YIELD_TO_DEPTH' },
        failureOutcome: { storyText: 'Abre la boca para contestar y sale agua. Mucha. Cuando para de salir, la sala está vacía y a ti te cuesta respirar.', hpDelta: -10 }
      },
      {
        id: 'opt_diver_locker', text: 'Quedarte con lo que hay en la taquilla',
        successOutcome: { storyText: 'Una cartera, un reloj parado, la foto de una niña. Él te mira hacer. «No va a hacerme falta», dice, y parece aliviado.', creditsDelta: 45 }
      },
      {
        id: 'opt_diver_dry', text: 'Traerle una toalla',
        successOutcome: { storyText: 'Se seca las manos con mucho cuidado y luego te mira las heridas y las venda con la misma toalla. Es la primera cosa que hace deprisa.', hpDelta: 14 }
      }
    ]
  },

  // ==========================================================================
  // La Fosa — sector 12
  // ==========================================================================
  WHALE_FALL: {
    id: 'WHALE_FALL',
    title: 'Caída de ballena',
    location: 'Llanura Abisal',
    description: 'Un esqueleto de ochenta metros descansa en el sedimento. En Leteo no hay ballenas. Miles de cosas pequeñas y blancas viven entre las costillas y todas se apartan a la vez para dejarte pasar.',
    image: 'whale_fall',
    sectorIds: [12],
    options: [
      {
        id: 'opt_whale_heart', text: 'Entrar hasta donde estaba el corazón', check: { type: 'HP_MIN', value: 15 },
        successOutcome: { storyText: 'Sigue ahí, del tamaño de un puño, y late dos veces por minuto. Cuando lo tocas elige latir más cerca. Tardas un rato en poder ponerte de pie.', hpDelta: -14, gainImplantId: 'ABYSSAL_HEART' }
      },
      {
        id: 'opt_whale_spores', text: 'Recoger lo que crece en las costillas',
        successOutcome: { storyText: 'Se deja arrancar sin resistencia y se hincha en tu mano, al ritmo de tu respiración.', gainCardId: 'SPORE_BLADDER' }
      },
      {
        id: 'opt_whale_rest', text: 'Tumbarte entre las vértebras',
        successOutcome: { storyText: 'Es el sitio más silencioso en el que has estado. Las cosas blancas te cubren mientras duermes. Al despertar ya no queda herida que cubrir.', hpDelta: 26 }
      }
    ]
  },
  THE_MICROPHONE: {
    id: 'THE_MICROPHONE',
    title: 'El micrófono',
    location: 'Cota Once Mil',
    description: 'El cable termina en un micrófono antiguo, de pie, clavado en el fondo del océano. La luz roja está encendida: alguien escucha. Es el aparato con el que se grabó el mensaje que pedía que vinieras.',
    image: 'the_microphone',
    sectorIds: [12],
    options: [
      {
        id: 'opt_mic_cut', text: 'Cortar el cable', check: { type: 'HP_MIN', value: 9 },
        successOutcome: { storyText: 'El extremo suelto te cruza el pecho y sube y sube, once kilómetros, hasta que deja de oírse. La luz roja no se apaga.', hpDelta: -8, gainCardId: 'CABLE_SNAP', setFlags: { fosaMicrophone: 'cut' } }
      },
      {
        id: 'opt_mic_speak', text: 'Acercarte y decir tu nombre',
        successOutcome: { storyText: 'Lo dices una vez. Por el altavoz, desde muy abajo, tu nombre vuelve con una entonación mejor. «Gracias», añade. «Hacía tiempo que no me presentaban a nadie.»', hpDelta: 20, gainCardId: 'MALWARE_WATER', setFlags: { fosaMicrophone: 'spoke' } }
      },
      {
        id: 'opt_mic_leave', text: 'No tocar nada y apuntar la frecuencia',
        successOutcome: { storyText: 'Hay quien pagaría por esta frecuencia. Mientras la copias, la aguja del volumen se mueve sola, al compás de tu bolígrafo.', creditsDelta: 60 }
      }
    ]
  },
  LIGHT_NEST: {
    id: 'LIGHT_NEST',
    title: 'Nido de luces',
    location: 'Gruta de los Señuelos',
    description: 'Docenas de linternas de rescate cuelgan del techo, encendidas, meciéndose. Cada una está atada a un trozo de traje. Forman, si las miras de lejos, la ventana iluminada de una casa.',
    image: 'light_nest',
    sectorIds: [12],
    options: [
      {
        id: 'opt_nest_buoy', text: 'Descolgar una y programarla como boya', check: { type: 'CREDITS', value: 30 },
        successOutcome: { storyText: 'Cambias tus baterías por las suyas. Parpadea dos veces y se coloca a tu lado, a la altura del hombro, como si llevara toda la vida haciéndolo.', creditsDelta: -30, gainCardId: 'BATHYAL_BUOY' }
      },
      {
        id: 'opt_nest_dark', text: 'Apagarlas todas',
        successOutcome: { storyText: 'Una a una. Con la última, algo muy grande que no habías visto da media vuelta y se marcha. También se marcha algo tuyo que no echas de menos.', removeCardPrompt: true }
      },
      {
        id: 'opt_nest_nano', text: 'Dejar que tus nanitos aprendan a brillar', check: { type: 'CLASS', value: 'NANO_MANCER' },
        successOutcome: { storyText: 'Aprenden deprisa. Demasiado: durante unos segundos la ventana de la casa se abre y alguien os saluda con la mano.', gainImplantId: 'BALLAST_TANK' }
      },
      {
        id: 'opt_nest_loot', text: 'Registrar los trozos de traje',
        successOutcome: { storyText: 'Tarjetas de identificación, fichas de comedor, un anillo. Lo guardas todo sin leer los nombres.', creditsDelta: 60 }
      }
    ]
  },
  LOST_SUBMARINE: {
    id: 'LOST_SUBMARINE',
    title: 'Submarino de otra guerra',
    location: 'Fosa Exterior',
    description: 'Está partido en dos y no es de vuestro ejército ni de ningún otro. La escotilla tiene arañazos por fuera. En el cuaderno de bitácora, la última entrada dice: «Hemos subido. Aquí arriba también hay agua».',
    image: 'lost_submarine',
    sectorIds: [12],
    options: [
      {
        id: 'opt_sub_torpedo', text: 'Sacar una carga del tubo de proa', check: { type: 'HP_MIN', value: 9 },
        successOutcome: { storyText: 'El tubo se cierra sobre tu brazo antes de rendirse. La carga lleva una dedicatoria en un idioma que no existe.', hpDelta: -8, gainCardId: 'DEPTH_CHARGE' }
      },
      {
        id: 'opt_sub_bunk', text: 'Dormir en una litera',
        successOutcome: { storyText: 'Las sábanas están limpias. Sueñas que alguien pasa lista y que contestas cuando toca.', hpDelta: 22 }
      },
      {
        id: 'opt_sub_safe', text: 'Abrir la caja del capitán',
        successOutcome: { storyText: 'Monedas sin cara, muchas. Un coleccionista las cambiará sin hacer preguntas. Tú te quedas con varias.', creditsDelta: 65 }
      }
    ]
  },

  // ==========================================================================
  // Turno de guardia — sector 21
  // ==========================================================================
  CANTEEN_COFFEE: {
    id: 'CANTEEN_COFFEE',
    title: 'Café de las tres',
    location: 'Cantina de Personal',
    speakerName: 'Odile',
    speakerTitle: 'Cocinera del turno de noche',
    speakerQuote: '«Solo, sin azúcar. No me mires así: lo pides siempre.»',
    speakerAvatarId: 'canteen_cook',
    speakerColor: '#ffd166',
    description: 'La cantina huele a pan. Odile pone una taza en la barra antes de que te sientes y sigue fregando. Faltan cuarenta minutos para el accidente y ella canta por lo bajo.',
    image: 'canteen_coffee',
    sectorIds: [21],
    options: [
      {
        id: 'opt_coffee_drink', text: 'Tomarte el café',
        successOutcome: { storyText: 'Está exactamente como te gusta. Te lo bebes entero sin mirar el reloj. Cuando dejas la taza, Odile ya ha puesto otra al lado, por si vuelves.', hpDelta: 22 }
      },
      {
        id: 'opt_coffee_warn', text: 'Decirle que se vaya de la estación',
        successOutcome: { storyText: 'Se seca las manos, muy seria. «Anoche también me lo dijiste», contesta. Te da la libreta donde lo tiene apuntado, con la hora.', gainCardId: 'REHEARSAL' }
      },
      {
        id: 'opt_coffee_tip', text: 'Dejarle una propina enorme', check: { type: 'CREDITS', value: 50 },
        successOutcome: { storyText: 'Ella mira los créditos, mira la hora y se quita el reloj de la muñeca. «Entonces llévate esto. A mí ya no me hace falta saberla.»', creditsDelta: -50, gainImplantId: 'POCKET_WATCH' }
      }
    ]
  },
  ARRIVAL_LOG: {
    id: 'ARRIVAL_LOG',
    title: 'Registro de llegadas',
    location: 'Oficina de Aduanas',
    description: 'El libro de llegadas está abierto por la noche de hoy. Tu firma aparece en la última línea. También en la penúltima. Pasas la página hacia atrás, y la anterior, y la anterior.',
    image: 'arrival_log',
    sectorIds: [21],
    options: [
      {
        id: 'opt_log_tear', text: 'Arrancar una de tus firmas',
        successOutcome: { storyText: 'El papel cede. En algún lugar de la estación alguien deja de caminar. Tú notas que pesas un poco menos.', removeCardPrompt: true }
      },
      {
        id: 'opt_log_read', text: 'Leer cómo te fue las otras veces', check: { type: 'HP_MIN', value: 9 },
        successOutcome: { storyText: 'Son notas breves, con tu letra, sobre qué puerta se abre primero. Las últimas están escritas con mucha fuerza. Te tiemblan las manos un buen rato.', hpDelta: -8, gainCardId: 'HEAD_START' }
      },
      {
        id: 'opt_log_fees', text: 'Reclamar las tasas cobradas de más',
        successOutcome: { storyText: 'El funcionario revisa el libro, cuenta tus llegadas con el dedo y te devuelve el importe de cuarenta. «Lo demás ha prescrito», dice.', creditsDelta: 40 }
      }
    ]
  },
  CARD_GAME: {
    id: 'CARD_GAME',
    title: 'La partida de los guardias',
    location: 'Cuerpo de Guardia',
    description: 'Cuatro sillas, tres guardias y una mano repartida en el sitio vacío. «Siéntate, que hablas tú», dice uno sin levantar la vista. Miras tus cartas. Son las que llevas en el bolsillo.',
    image: 'card_game',
    sectorIds: [21],
    options: [
      {
        id: 'opt_cards_bet', text: 'Apostar veinticinco créditos', check: { type: 'CREDITS', value: 25 }, successRate: 0.6,
        successOutcome: { storyText: 'Ganas. Nadie se sorprende. Uno de ellos empuja hacia ti las fichas y murmura el número exacto antes de que las cuentes.', creditsDelta: 55 },
        failureOutcome: { storyText: 'Pierdes con la única mano que no recordabas. Los tres se miran, incómodos. «Eso es nuevo», dice el de la gorra.', creditsDelta: -25 }
      },
      {
        id: 'opt_cards_cheat', text: 'Jugar la carta que ellos no han visto todavía', check: { type: 'CLASS', value: 'CYBER_OPERATIVE' },
        successOutcome: { storyText: 'La pones en la mesa y se hace un silencio largo. Uno se levanta, abre el armero y te deja elegir. «Para la próxima noche», dice.', gainCardId: 'LAST_SECOND' }
      },
      {
        id: 'opt_cards_fold', text: 'Dejar las cartas y descansar un rato en la silla',
        successOutcome: { storyText: 'Juegan sin ti y te cuentan la partida de todos modos. Se está bien aquí. Falta media hora.', hpDelta: 15 }
      }
    ]
  },
  NIGHT_WARD: {
    id: 'NIGHT_WARD',
    title: 'Cama número siete',
    location: 'Sala de Observación',
    description: 'Seis camas vacías y una con la cortina echada. Se ven unas botas asomando por debajo de la sábana. Son tus botas, con el mismo arañazo en la izquierda.',
    image: 'night_ward',
    sectorIds: [21],
    options: [
      {
        id: 'opt_ward_curtain', text: 'Descorrer la cortina', check: { type: 'HP_MIN', value: 11 },
        successOutcome: { storyText: 'Duerme. Tiene tu cara y una herida que tú aún no tienes. Cuando la miras de cerca empieza a dolerte a ti. Sobre la mesilla ha dejado algo para quien venga después.', hpDelta: -10, gainImplantId: 'LOOP_RECORDER' }
      },
      {
        id: 'opt_ward_bed', text: 'Acostarte en la cama de al lado',
        successOutcome: { storyText: 'Alguien te arropa. Duermes de verdad. Al despertar, tu cama es la número siete y la cortina está echada.', hpDelta: 24, gainCardId: 'MALWARE_DEJA_VU' }
      },
      {
        id: 'opt_ward_drugs', text: 'Vaciar el armario de medicinas',
        successOutcome: { storyText: 'Te llevas lo que tiene salida en el mercado. En la hoja de inventario ya figuraba el robo, con la hora y tu descripción.', creditsDelta: 40 }
      }
    ]
  },

  // ==========================================================================
  // Turno de guardia — sector 22
  // ==========================================================================
  SAME_CORRIDOR: {
    id: 'SAME_CORRIDOR',
    title: 'El mismo pasillo',
    location: 'Galería C',
    description: 'Una planta, un extintor, una puerta. Una planta, un extintor, una puerta. A la cuarta vez, en la pared, encuentras una raya hecha con tu cuchillo. Al lado hay otras ciento doce.',
    image: 'same_corridor',
    sectorIds: [22],
    options: [
      {
        id: 'opt_corridor_mark', text: 'Hacer tu marca y seguir', check: { type: 'HP_MIN', value: 9 },
        successOutcome: { storyText: 'Ciento catorce. El pasillo se da por satisfecho y te suelta, con los pies en carne viva y una costumbre nueva en las manos.', hpDelta: -8, gainCardId: 'WOUND_TO_COME' }
      },
      {
        id: 'opt_corridor_door', text: 'Abrir la puerta que nunca abres',
        successOutcome: { storyText: 'Es un armario de limpieza. Dentro hay una silla, una manta y una nota tuya: «Aquí no pasa nada. Descansa».', hpDelta: 24 }
      },
      {
        id: 'opt_corridor_leave', text: 'Dejar algo atrás para avanzar',
        successOutcome: { storyText: 'Lo apoyas junto a la planta. A la vuelta siguiente ya no está, y tampoco hay vuelta siguiente.', removeCardPrompt: true }
      }
    ]
  },
  YOUR_LOCKER: {
    id: 'YOUR_LOCKER',
    title: 'Tu taquilla',
    location: 'Vestuario de Personal',
    description: 'Tiene tu nombre, y la combinación es la que habrías puesto. Dentro hay un uniforme de la estación gastado por los codos, una lista de turnos de nueve años y un paquete envuelto en papel de periódico de mañana.',
    image: 'your_locker',
    sectorIds: [22],
    options: [
      {
        id: 'opt_locker_open', text: 'Abrir el paquete', check: { type: 'CREDITS', value: 40 },
        successOutcome: { storyText: 'Hay un pagaré firmado por ti. Lo liquidas. Debajo está la hora que alguien te guardaba, plegada como un pañuelo.', creditsDelta: -40, gainImplantId: 'SPARE_HOUR' }
      },
      {
        id: 'opt_locker_uniform', text: 'Ponerte el uniforme',
        successOutcome: { storyText: 'Te queda perfecto. En el bolsillo hay una orden de servicio sin fecha de caducidad. Te cuadras sin darte cuenta.', gainCardId: 'STANDING_ORDER' }
      },
      {
        id: 'opt_locker_pay', text: 'Cobrar las nóminas atrasadas',
        successOutcome: { storyText: 'Nueve años de sobres sin abrir. Los más antiguos llevan una nota: «No te lo gastes todo la misma noche».', creditsDelta: 65 }
      }
    ]
  },
  DOCK_CONTROL_BEFORE: {
    id: 'DOCK_CONTROL_BEFORE',
    title: 'Control de muelle',
    location: 'Cabina del Muelle 7',
    speakerName: 'Oficial de guardia',
    speakerTitle: 'Control de Muelle, turno de noche',
    speakerQuote: '«Muelle 7 libre. Siempre se lo guardo. No sé por qué, la verdad.»',
    speakerAvatarId: 'dock_officer',
    speakerColor: '#ff8c5a',
    description: 'Conoces esa voz, pero nunca le habías visto las manos. Tiene una taza con el asa rota y una foto pegada al cristal. Faltan seis minutos. Todavía podría levantarse de esa silla.',
    image: 'dock_control_before',
    sectorIds: [22],
    options: [
      {
        id: 'opt_dock_warn', text: 'Contarle lo que va a pasar', check: { type: 'HP_MIN', value: 11 },
        successOutcome: { storyText: 'Escucha hasta el final. Después cierra el muelle, avisa por megafonía y te sostiene la puerta mientras corren los demás. «Alguien tiene que quedarse en la radio», dice. «Es mi turno.»', hpDelta: -10, gainCardId: 'RECALL', setFlags: { bucleDock: 'warned' } }
      },
      {
        id: 'opt_dock_silent', text: 'Pedirle permiso para atracar, como siempre',
        successOutcome: { storyText: '«Concedido», dice, y sonríe sin mirarte. Te quedas un minuto más, por oírle respirar entre frase y frase. Es algo que después ya no hace.', hpDelta: 20, setFlags: { bucleDock: 'silent' } }
      },
      {
        id: 'opt_dock_safe', text: 'Abrir la caja de la cabina mientras no mira',
        successOutcome: { storyText: 'Hay créditos y una lista de naves que nunca atracaron. No levanta la cabeza. «Lléveselo», dice. «Mañana vuelve a estar.»', creditsDelta: 60 }
      }
    ]
  },
  FROZEN_BLAST: {
    id: 'FROZEN_BLAST',
    title: 'La explosión detenida',
    location: 'Punto Cero',
    description: 'El fuego está quieto en mitad de la sala, del tamaño de un edificio, y se puede caminar entre las llamas. Hay esquirlas suspendidas, una silla en el aire y una persona de espaldas que casi había llegado a la puerta.',
    image: 'frozen_blast',
    sectorIds: [22],
    options: [
      {
        id: 'opt_blast_fire', text: 'Meter la mano en el fuego', check: { type: 'HP_MIN', value: 11 },
        successOutcome: { storyText: 'Quema como si acabara de empezar. Cuando retiras la mano, la llama viene contigo y se repite en tu palma.', hpDelta: -10, gainCardId: 'LOOPED_FIRE' }
      },
      {
        id: 'opt_blast_push', text: 'Empujar a la persona hasta la puerta',
        successOutcome: { storyText: 'Pesa muy poco. La dejas al otro lado y cierras. No te ha visto la cara, pero al irte algo en ti ha dejado de doler.', hpDelta: 24 }
      },
      {
        id: 'opt_blast_void', text: 'Robarle un minuto al incendio', check: { type: 'CLASS', value: 'VOID_STALKER' },
        successOutcome: { storyText: 'Lo arrancas de entre dos llamas, caliente y sin fecha. El fuego avanza un centímetro, para compensar.', gainCardId: 'STOLEN_HOUR' }
      },
      {
        id: 'opt_blast_loot', text: 'Recoger lo que flota',
        successOutcome: { storyText: 'Monedas, un reloj, una placa de identificación al rojo. Es fácil: nadie de los que están aquí puede decirte nada.', creditsDelta: 65 }
      }
    ]
  }
};
