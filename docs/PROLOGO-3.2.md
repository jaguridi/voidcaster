# Prólogo 3.2: el Muelle 7

Tres etapas antes del primer sector que enseñan a jugar dentro de la historia. Se activan por defecto en la primera incursión y se pueden saltar.

## Qué ocurre

Atracas en el único muelle del Tártaro que responde. Una voz, «control de muelle», te guía. En la cabina descubres quién hablaba: un traje con nueve años de polvo y el cable del micrófono cortado. La estación te ha enseñado a bajar.

| Etapa | Qué pasa | Qué enseña |
|---|---|---|
| Muelle | Cargador de Muelle (34 HP), solo | Intención enemiga, atacar, energía, escudo o Camuflaje, terminar el turno, aprovechar un turno sin ataque, arma |
| Préstamo | Una carta de tres | Cómo se elige una recompensa |
| Esclusa | Descanso opcional; Traje Vacío (28 HP) y Soldador de Casco (20 HP) | Elegir ruta, elegir objetivo, carta nueva, pasiva de la clase, Quemadura, ficha del enemigo |
| Cabina | Señal con dos respuestas | Cómo funcionan las señales |

La respuesta de la cabina solo cambia una línea del epílogo.

## Cómo enseña

- Hay pasos que explican (oscurecen la pantalla y esperan un botón) y pasos que piden una jugada (dejan la mesa libre y avanzan al hacerla).
- Una lección solo aparece si es cierta en ese momento. El Cyber-Operativo empieza con Camuflaje: ve esa lección en el muelle y la del escudo en la esclusa.
- Nadie queda atrapado. Si haces otra cosa, la lección pasa; si terminas el turno antes de tiempo, se descartan las de ese turno.
- La primera mano de cada combate está ordenada para que haya con qué practicar.
- «Sin ayuda» quita la guía. «Saltar el prólogo» lleva directo al sector 1, con los cuatro avisos breves de siempre en el primer combate.

## Por qué no cambia la dificultad

Al terminar o saltar el prólogo, la incursión empieza de cero con la misma clase, dificultad y semilla. La carta prestada, la mejora del descanso y la vida perdida se quedan en el muelle.

- Los combates del muelle usan siempre la dificultad 0 y no dan créditos ni experiencia.
- Perder no termina la partida: la voz dice «otra vez» y el combate vuelve a empezar con toda la vida.
- Solo quedan dos cosas: la respuesta de la cabina y los tres enemigos en el Códice.

Comprobado de dos formas:

- `test:controller` juega el prólogo con las cuatro clases en cuatro dificultades. El guardado resultante es igual al de empezar sin prólogo, salvo la respuesta de la cabina y los identificadores internos de las cartas.
- 240 partidas simuladas con las semillas de la 3.1 (mazo equilibrado, cuatro clases, niveles 0 y 3) dan las mismas victorias en las ocho combinaciones.

```sh
npm run test:prologue
npm run test:controller
node scripts/deck-matrix.cjs --bot casual --draft trial --runs 30 --seed 90000 --decks balanced --corruption 0,3
```

`test:prologue` hace de alumno: sigue la guía con cada clase, cada carta prestada y seis semillas. Exige que todas las lecciones salgan en orden y que los dos combates se ganen con más de la mitad de la vida.

## Dónde está

- `src/data/prologue.ts`: textos, préstamos, primera mano y guion de la guía. Es la única fuente.
- `src/components/combat/Coach.tsx`: dibuja la guía. `DockVoice.tsx`: la voz en el mapa y el préstamo.
- `GameContext.tsx`: `leaveDock` y `retryDockFight`.
- Internamente el prólogo es el sector 0. No está en `SECTORS`, que sigue teniendo tres.

## Guardados

- Las partidas guardadas antes de la 3.2 siguen igual.
- Una partida guardada **dentro del prólogo** no se puede abrir con una versión anterior.
- La preferencia nueva `prologue` empieza activada, también para quien ya jugaba. Se apaga al terminar o saltar el prólogo. Se vuelve a activar en Ajustes o en la casilla «Empezar por el Muelle 7».

## Límites

- Está probado con reglas y en el navegador, no con jugadores nuevos. Falta ver si alguien que nunca jugó lo entiende.
- No enseña la forja, los implantes, los talentos ni los pactos. Cada pantalla los explica al llegar.
