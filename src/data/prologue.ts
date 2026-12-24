// The prologue: Dock 7, the place where the station teaches you to fight before
// it lets you in. Everything here is data, so scripts/prologue-tests.ts can play
// every lesson with every class.
//
// The dock never changes the run that follows: what you pick there is on loan and
// GameContext starts the descent from scratch, with the same seed, when it ends.
import type { Card, StoryEvent, StoryFlags } from '../types/game';
import type { CombatState, IntentPreview } from '../engine/CombatEngine';

export const PROLOGUE_SECTOR_ID = 0;
export const PROLOGUE_FLOORS = 3;
export const PROLOGUE_STOPS = ['Muelle', 'Esclusa', 'Cabina'];
export const isPrologue = (sectorId: number): boolean => sectorId === PROLOGUE_SECTOR_ID;

/** One attack, one defence and one special card per class. None is in a starting deck. */
export const LOAN_CARDS: Record<string, [string, string, string]> = {
  CYBER_OPERATIVE: ['CONCUSSION_BLAST', 'FLAK_JACKET', 'RECON_SCAN'],
  EXO_DREADNOUGHT: ['INDUCTION_LANCE', 'THERMAL_VENT', 'FLAK_CANNON'],
  NANO_MANCER: ['BOTNET_INVASION', 'SUBROUTINE_SHIELD', 'NANITE_GRENADE'],
  VOID_STALKER: ['ENTROPIC_CHAIN', 'ECLIPSE_BARRIER', 'WARP_DISRUPTION']
};
export const loanedCard = (classId: string, deck: Card[]): Card | undefined =>
  deck.find(c => LOAN_CARDS[classId]?.includes(c.baseId));

const FIRST_DRAWS: Record<string, [string[], string[]]> = {
  CYBER_OPERATIVE: [
    ['KINETIC_STRIKE', 'SCRAP_SHIELD', 'KINETIC_STRIKE', 'BREACHING_ROUND', 'TACTICAL_ROLL', 'SHRAPNEL_BURST', 'STIM_INJECTION'],
    ['SHRAPNEL_BURST', 'SCRAP_SHIELD', 'KINETIC_STRIKE', 'BREACHING_ROUND']
  ],
  EXO_DREADNOUGHT: [
    ['KINETIC_STRIKE', 'RIOT_BARRIER', 'PLASMA_BOLT', 'KINETIC_STRIKE', 'HEAVY_BASH', 'HEAT_SINK', 'RIOT_BARRIER'],
    ['PLASMA_BOLT', 'RIOT_BARRIER', 'HEAVY_BASH']
  ],
  NANO_MANCER: [
    ['NANITE_SWARM', 'NANITE_REPAIR_CLOUD', 'NANITE_SWARM', 'EMP_PULSE', 'ICE_BREAKER_HACK', 'ENERGY_CELL', 'DEFENSE_DRONE'],
    ['NANITE_SWARM', 'NANITE_REPAIR_CLOUD', 'DEFENSE_DRONE']
  ],
  VOID_STALKER: [
    ['VOID_DART', 'ENTROPIC_SHIELD', 'VOID_DART', 'ENTROPIC_SHIELD', 'DARK_MATTER_RIFT', 'SOUL_DRAIN', 'STIM_INJECTION'],
    ['VOID_DART', 'ENTROPIC_SHIELD', 'DARK_MATTER_RIFT']
  ]
};
/** Base ids in the order they are drawn, so each lesson finds the card it talks about. */
export function prologueOpening(classId: string, floor: number, deck: Card[]): string[] {
  const draws = FIRST_DRAWS[classId]?.[floor - 1] ?? [];
  const loan = loanedCard(classId, deck);
  return loan ? [loan.baseId, ...draws] : draws;
}

// ----------------------------------------------------------------------------
// Story
// ----------------------------------------------------------------------------

export const DOCK_VOICE = { name: 'Control de muelle', avatar: 'dock_control' };

export interface DockLine { voice: string; hint: string }
/** What the voice says on the map of each stop, before and after the fight. */
export function dockLine(floor: number, fought: boolean): DockLine {
  if (floor <= 1) return {
    voice: 'Te he abierto el Muelle 7. Soy el turno de guardia. Entre tú y la esclusa hay un cargador que ya no distingue la carga de las visitas. Entra: yo te digo cuándo moverte.',
    hint: 'Este es el mapa. Cada tarjeta es un destino: tócala para entrar.'
  };
  if (floor === 2) return fought ? {
    voice: 'Has mirado dentro del casco, ¿verdad? Todos miran. No te preocupes por eso. Sube a la cabina.',
    hint: 'Completado un destino, puedes hacer lo que quede o seguir. Lo que dejes atrás se pierde.'
  } : {
    voice: 'En la esclusa te esperan dos. Uno es un soldador. El otro es un traje que camina. Hay un camastro aquí al lado, por si quieres parar antes.',
    hint: 'En cada planta decides a dónde ir y en qué orden. Más abajo, completar varios combates o señales en la misma planta sube la alerta y refuerza a los enemigos.'
  };
  return {
    voice: 'Ya estás en mi puerta. Está abierta. Hace mucho que no viene nadie en persona.',
    hint: 'Las señales no son combates: lees, eliges y cada opción anuncia lo que cuesta y lo que da.'
  };
}
export const LOAN_LINE = 'Toma algo del armario para la esclusa. Es un préstamo: lo dejas en mi cabina antes de bajar.';
export const LOAN_HINT = 'Tras cada combate eliges una de tres cartas. Mira qué le falta a tu mazo: daño, defensa o efectos. Esta la devolverás al salir del muelle.';
export const RETRY_LINE = '«Otra vez», dice la voz';
/** Shown once, on the first map of the real run, when it follows the prologue. */
export const DESCENT_HINT = 'Empieza la incursión, con la vida y el mazo completos. Cada sector tiene seis plantas y termina en un jefe. Los combates dan cartas, experiencia y créditos; en la planta 5 eliges entre descansar o gastarlos en la forja.';

export const PROLOGUE_EVENTS: Record<string, StoryEvent> = {
  DOCK_CONTROL: {
    id: 'DOCK_CONTROL',
    title: 'El turno de guardia',
    location: 'Cabina del Muelle 7',
    description: 'La cabina está a oscuras salvo por una lámpara ámbar. En la silla hay un traje con los auriculares puestos y nueve años de polvo sobre los hombros. El cable del micrófono cuelga cortado. En tu casco, la voz sigue hablando.',
    speakerName: 'Control de muelle',
    speakerTitle: 'La voz que te ha guiado',
    speakerQuote: 'Lo has hecho muy bien. Deja en el armario lo que te presté y baja. Llevamos mucho tiempo preguntando por ti.',
    speakerAvatarId: 'dock_control',
    speakerColor: '#ecbb6b',
    image: 'dock_booth',
    sectorIds: [PROLOGUE_SECTOR_ID],
    options: [
      {
        id: 'opt_dock_answer',
        text: 'Preguntarle quién es',
        successOutcome: {
          storyText: '«Quien estaba de guardia», dice. Después lo repite otra voz, y otra, cada una un poco más lejos del micrófono. Devuelves el préstamo al armario. La esclusa del Tártaro se abre sin que nadie la toque.',
          setFlags: { dockVoice: 'answered' }
        }
      },
      {
        id: 'opt_dock_silent',
        text: 'Quitarte el auricular y bajar en silencio',
        successOutcome: {
          storyText: 'Dejas el auricular sobre la consola y el préstamo en el armario. La voz sigue, cada vez más baja: dice tu nombre y el número de una cubierta que aún no has visto. La esclusa del Tártaro se abre sin que nadie la toque.',
          setFlags: { dockVoice: 'silent' }
        }
      }
    ]
  }
};

/** Closing note for runs that began at the dock. */
export function getDockNote(flags: StoryFlags, finalEncounterId?: string): string | null {
  const answer = flags?.dockVoice;
  if (answer !== 'answered' && answer !== 'silent') return null;
  if (finalEncounterId === 's3_boss_choir') return answer === 'answered'
    ? 'Una de las voces del coro era la del Muelle 7. Le preguntaste quién era. Ahora lo sabes.'
    : 'Una de las voces del coro era la del Muelle 7. Nunca había dejado de hablarte.';
  return answer === 'answered'
    ? 'Tu pregunta consta en el registro del Muelle 7. Está fechada nueve años antes de tu llegada.'
    : 'En el Muelle 7, el auricular vuelve a estar colgado en su sitio. Nadie ha entrado en la cabina.';
}

// ----------------------------------------------------------------------------
// Guided combat
// ----------------------------------------------------------------------------

export interface GuideView {
  state: CombatState;
  intents: IntentPreview[];
  canPlay: (card: Card) => boolean;
  weaponReady: boolean;
}
interface GuideMark { turn: number; attacks: number; shield: number; target: string | null }
export interface GuideStep {
  id: string;
  /** What the dock says; the rule itself goes in `text`. */
  voice?: string;
  /** Combat turn the step belongs to: it waits for it and is dropped after it. */
  turn: number;
  /** `data-coach` name, or a full selector when it starts with "[". */
  at: string | ((v: GuideView) => string);
  title: string | ((v: GuideView) => string);
  text: string | ((v: GuideView) => string);
  /** Checked once, when the step's moment comes. */
  when?: (v: GuideView) => boolean;
  /** Something for the player to do. Without it the step is a text with a button. */
  goal?: { done: (v: GuideView, from: GuideMark) => boolean; possible: (v: GuideView) => boolean };
}

const incoming = (v: GuideView) => v.intents.reduce((n, p) => n + (p.type === 'ATTACK' ? p.hpLoss : 0), 0);
const shieldCard = (v: GuideView) => v.state.hand.filter(c => (c.shield ?? 0) > 0 && c.type !== 'ATTACK' && v.canPlay(c)).sort((a, b) => (b.shield ?? 0) - (a.shield ?? 0))[0];
const attacked: GuideStep['goal'] = {
  done: (v, from) => v.state.attacksPlayedThisTurn > from.attacks,
  possible: v => v.state.hand.some(c => c.type === 'ATTACK' && v.canPlay(c))
};
const COVER: GuideStep = {
  id: 'cover', voice: 'Te va a dar. Que le dé al escudo.', turn: 1, at: 'hand', title: 'Cúbrete',
  when: v => incoming(v) > 0 && !!shieldCard(v),
  text: v => `Si terminas ahora, perderás ${incoming(v)} HP. Juega ${shieldCard(v)?.name ?? 'una carta de escudo'}: el escudo recibe el daño antes que tú. Se suelta en cualquier punto del campo.`,
  goal: { done: (v, from) => v.state.playerShield > from.shield, possible: v => !!shieldCard(v) }
};

export const DOCK_GUIDE: GuideStep[] = [
  { id: 'intent', voice: 'Quieto. Antes de moverse, avisa. Siempre avisan.', turn: 1, at: 'intent', title: 'Mira qué prepara', text: v => `Sobre cada enemigo ves lo que hará cuando termines tu turno. Este va a golpear por ${v.intents[0]?.total ?? 0}. Siempre lo sabrás antes de jugar.` },
  { id: 'attack', voice: 'Ahora tú.', turn: 1, at: 'hand', title: 'Dispara primero', text: 'Arrastra una carta de ataque hasta el cargador. También puedes tocar la carta y después al enemigo.', goal: attacked },
  { id: 'energy', voice: 'No guardes nada. Aquí no sirve de nada ahorrar.', turn: 1, at: 'energy', title: 'La energía', text: v => `Cada carta cuesta la cifra de su esquina. Te ${v.state.energy === 1 ? 'queda' : 'quedan'} ${v.state.energy}. Vuelve completa en cada turno y la que sobra se pierde: gástala.` },
  COVER,
  { id: 'cloak', voice: 'No te ha visto. Todavía.', turn: 1, at: 'hero', title: 'Estás a cubierto', when: v => incoming(v) === 0 && (v.state.playerStatuses.CLOAK ?? 0) > 0, text: 'Empiezas con Camuflaje: esquivarás entero el primer golpe. Junto a tu nombre pone «Cubierto». Ese aviso te dice siempre cuánto vas a perder.' },
  { id: 'end', voice: 'Deja que venga.', turn: 1, at: 'end', title: 'Termina el turno', text: 'Gasta la energía que te quede y termina. El enemigo hará lo que anunció. Tu escudo desaparece al empezar el turno siguiente.', goal: { done: (v, from) => v.state.turnNumber > from.turn, possible: () => true } },
  { id: 'opening', voice: 'Se ha escondido. Yo también me escondía ahí.', turn: 2, at: 'intent', title: 'Ha cambiado de plan', when: v => v.intents[0]?.type === 'DEFEND', text: 'Este turno se cubre y nadie te ataca. No necesitas escudo: es el momento de gastar todo en daño.' },
  { id: 'weapon', voice: '¿Y eso que traes? Úsalo.', turn: 2, at: 'weapon', title: v => v.state.weapon.name, when: v => v.weaponReady, text: v => `Tu arma no ocupa sitio en la mano. ${v.state.weapon.description} Cuesta ${v.state.weapon.energyCost} de energía. Úsala.`, goal: { done: v => v.state.weapon.currentCooldown > 0, possible: v => v.weaponReady } },
  { id: 'finish', voice: 'Para este ya no me necesitas.', turn: 3, at: 'intent', title: 'Ahora decides tú', text: 'Vuelve a atacar. ¿Te cubres o lo rematas? Al elegir una carta verás el daño que hará; si pone «Letal», acaba con él.' }
];

export const LOCK_GUIDE: GuideStep[] = [
  { id: 'target', voice: 'Al del traje no lo mires mucho. Empieza por el otro.', turn: 1, at: '[data-foe^="DOCK_WELDER"] .foe-fig', title: 'Son dos', when: v => v.state.enemies.length > 1, text: 'Un enemigo menos es un golpe menos cada turno. El soldador pega más y aguanta menos: tócalo para apuntarle.', goal: { done: (v, from) => v.state.selectedTargetId !== from.target || v.state.attacksPlayedThisTurn > from.attacks, possible: v => v.state.enemies.length > 1 } },
  { id: 'loan', voice: 'Eso es del armario. Yo elegí lo mismo.', turn: 1, at: v => `[data-card="${loanedCard(v.state.characterClass.id, v.state.hand)?.id}"]`, title: 'Tu carta nueva', when: v => !!loanedCard(v.state.characterClass.id, v.state.hand), text: v => { const c = loanedCard(v.state.characterClass.id, v.state.hand)!; return `${c.name} ya está en tu mazo. ${c.description} Las cartas que juegas van al descarte y vuelven cuando el mazo se agota.`; } },
  { id: 'class', voice: 'Sé lo que eres. Lo pone en tu ficha.', turn: 1, at: 'hero', title: v => v.state.characterClass.passiveName, text: v => `Es lo que te distingue. ${v.state.characterClass.passiveDescription}` },
  COVER,
  { id: 'burn', voice: 'Quema, ¿verdad? Se pasa. Casi todo se pasa.', turn: 2, at: 'status', title: 'Estás ardiendo', when: v => (v.state.playerStatuses.BURN ?? 0) > 0, text: 'La Quemadura quita vida al empezar cada turno, atraviesa el escudo y después baja a la mitad. Los enemigos también arden. Toca cualquier icono de estado para leer qué hace.' },
  { id: 'dossier', voice: 'Pregúntame por ellos. Los conozco a todos.', turn: 2, at: 'name', title: 'Conoce a tu enemigo', text: 'Toca su nombre para ver todo lo que sabe hacer y en qué orden. A partir de aquí, el combate es tuyo.' }
];

/** Short version for whoever goes straight to the first sector. */
export const BASIC_GUIDE: GuideStep[] = [
  { id: 'intent', turn: 1, at: 'intent', title: 'Lee al enemigo', text: 'Sobre su cabeza ves lo que hará cuando termines el turno. Aquí se decide si atacas o te cubres.' },
  { id: 'hand', turn: 1, at: 'hand', title: 'Juega tus cartas', text: 'Arrastra un ataque hasta el enemigo. Las cartas de escudo se sueltan en cualquier punto del campo. También puedes tocar la carta y después el objetivo.' },
  { id: 'energy', turn: 1, at: 'energy', title: 'Vigila la energía', text: 'Cada carta cuesta la cifra de su esquina. La energía vuelve completa en cada turno: gástala.' },
  { id: 'end', turn: 1, at: 'end', title: 'Termina el turno', text: 'El enemigo cumple su intención. Tu escudo se pierde al empezar el turno siguiente, así que cúbrete justo lo necesario.' }
];
export const guideFor = (sectorId: number, floor: number): GuideStep[] =>
  !isPrologue(sectorId) ? BASIC_GUIDE : floor <= 1 ? DOCK_GUIDE : LOCK_GUIDE;

/** `from` is null while the step waits for its turn. */
export interface GuidePosition { index: number; from: GuideMark | null }

export function enterGuide(script: GuideStep[], index: number, v: GuideView): GuidePosition {
  const turn = v.state.turnNumber;
  for (let i = index; i < script.length; i++) {
    const step = script[i];
    if (step.turn > turn) return { index: i, from: null };
    if (step.turn < turn || (step.when && !step.when(v)) || (step.goal && !step.goal.possible(v))) continue;
    return { index: i, from: { turn, attacks: v.state.attacksPlayedThisTurn, shield: v.state.playerShield, target: v.state.selectedTargetId } };
  }
  return { index: script.length, from: null };
}
/** Moves on when the step was done, became impossible or its turn is over. */
export function advanceGuide(script: GuideStep[], at: GuidePosition, v: GuideView): GuidePosition {
  const step = script[at.index];
  if (!step || !v.state.isPlayerTurn || v.state.isCombatOver) return at;
  if (!at.from) return step.turn > v.state.turnNumber ? at : enterGuide(script, at.index, v);
  if (step.turn < v.state.turnNumber) return enterGuide(script, at.index + 1, v);
  if (step.goal && (step.goal.done(v, at.from) || !step.goal.possible(v))) return enterGuide(script, at.index + 1, v);
  return at;
}
