# Voidcaster 4.0 — roguelite completo y dos expansiones

Pedido (24-12-2026): dos expansiones que se liberan al completar el juego, con cartas y dinámicas nuevas y dos
subclases por clase; todo el juego, original incluido, pasa a ser roguelite: se acumula un recurso que ayuda al
empezar cada intento. Sin mejoras debe ser casi imposible ganar; con ellas, cada vez más posible y nunca fácil.

## 1. Progreso entre intentos

- El recurso son las **esquirlas** (`voidShards`, ya existían). Toda incursión las da, también las perdidas:

| Concepto | Esquirlas |
| --- | --- |
| Por intentarlo | 20 |
| Por lo profundo | 3 por planta alcanzada, contando las de sectores anteriores |
| Por los enemigos | 3 por cada uno derrotado |
| Por los sectores | 20 por cada uno terminado |
| Por la victoria | 50 |

  El total se multiplica por el nivel de dificultad y por la mejora «Rescate de Esquirlas» (`shardReport` en `src/engine/runRules.ts`).
- Se gastan en el **Laboratorio**, que se abre desde el título, desde la elección de operador y al morir. Son 13 mejoras en 36 niveles y tres ramas (Aguantar, Golpear, Preparar); instalarlo todo cuesta 2.640 esquirlas. Los identificadores de las mejoras antiguas se conservan.
- Algunas mejoras abren un paso nuevo antes de la primera planta: elegir un implante, elegir una carta o escoger talento.
- La dificultad base está en `src/data/hostility.ts`: cuánto pegan y cuánto aguantan los enemigos de cada sector, con valores aparte para la sala del jefe. El laboratorio es lo que cierra esa distancia.

## 2. Historias

`src/data/stories.ts` es la única lista. La historia de una partida se deduce de su sector: no hace falta guardarla.

| Historia | Sectores | Regla | Se libera |
| --- | --- | --- | --- |
| La Singularidad | 1, 2, 3 | — | siempre |
| La Fosa | 11, 12 | Profundidad: ganas Presión cada turno | al completar la primera |
| Turno de guardia | 21, 22 | Alarma: cada 4 turnos todos recuperan la mitad de lo perdido | al completar la primera |

El botín de una partida es el catálogo base más el de su historia y el de la subclase elegida. Las partidas del
juego original con clase base conservan exactamente su catálogo.

## 3. Reglas nuevas (`src/engine/dynamics.ts`)

- **Presión**: no baja sola. Al llegar a 10 se gasta e implosiona: 15 de daño que ignora el escudo. Igual para enemigos y jugador. La energía sin gastar libera 2 por punto.
- **Eco**: la carta se repite gratis al empezar el turno siguiente. Un eco no cuenta como carta jugada, no paga HP y no deja otro eco. Máximo 3 en espera.
- **Alarma**: al terminar los turnos 4, 8, 12… cada combatiente vivo recupera la mitad del HP perdido desde la anterior.
- **Imitación**: hay ataques enemigos que crecen con cada carta que juegas ese turno; la previsión se actualiza en vivo.
- **Rebobinar** y **Rellamada**: recuperar la mitad de lo perdido en el último turno enemigo; recuperar la última carta descartada.

## 4. Subclases

Una subclase conserva `id` de su clase (talentos, afinidad y opciones de clase siguen valiendo) y cambia pasiva, arma, HP y mazo. Se
liberan junto con las expansiones y valen en las tres historias.

| Clase | Subclase | HP | Pasiva |
| --- | --- | --- | --- |
| Cyber-Operativo | Arponero | 76 | La primera carta de Ataque de cada turno aplica 2 de Presión |
| Cyber-Operativo | Cronotirador | 75 | El segundo Ataque de cada turno gana Eco |
| Exo-Dreadnought | Batinauta | 92 | Cada impacto que golpea su Escudo aplica 3 de Presión al atacante |
| Exo-Dreadnought | Centinela | 90 | Conserva hasta 14 de Escudo entre turnos |
| Nano-Mancer | Criador Abisal | 86 | Sus unidades desplegadas aplican además 3 de Presión al actuar |
| Nano-Mancer | Relojero | 86 | Sus unidades actúan también al desplegarse |
| Acechador del Vacío | Ahogado | 68 | Cada vez que paga HP con una carta, todos los enemigos reciben 2 de Presión |
| Acechador del Vacío | Reincidente | 70 | Una vez por combate, por debajo del 30 % de HP, cura 10 y gana 1 de Camuflaje |

Contenido nuevo: 30 cartas, 34 enemigos, 4 sectores, 16 eventos, 6 implantes, 8 armas y 124 imágenes pintadas.

## 5. Dificultad medida

Simulador con el motor real, mazos construidos con criterio, dificultad 0. El jugador **medio** elige bien pero comete errores; el
**experto** calcula cada turno. Porcentaje de victorias:

| Laboratorio | La Singularidad | La Fosa | Turno de guardia |
| --- | --- | --- | --- |
| nada | 2 | 0 | 0 |
| 25 % | 5 | 4 | 3 |
| 50 % | 16 | 13 | 11 |
| 75 % | 27 | 34 | 23 |
| completo | 40 | 47 | 37 |
| completo, nivel 5 | 15 | 27 | 20 |
| completo, con subclases | 28 | 45 | 33 |
| experto, sin nada | 16 | 8 | 12 |
| experto, completo | 60 | 68 | 73 |

Cada celda del jugador medio son 100 partidas (60 en el nivel 5); las del experto, entre 40 y 80. Con 100 partidas, una cifra
puede moverse unos 10 puntos por azar.

**Cada subclase**, jugador medio, laboratorio completo, 30 o 40 partidas por casilla (el azar puede mover 15 puntos):

| Subclase | La Singularidad | La Fosa | Turno de guardia |
| --- | --- | --- | --- |
| Arponero | 40 | 50 | 30 |
| Cronotirador | 53 | 50 | 37 |
| Batinauta | 17 | 37 | 20 |
| Centinela | 23 | 27 | 27 |
| Criador Abisal | 13 | 53 | 30 |
| Relojero | 8 | 40 | 48 |
| Ahogado | 23 | 65 | 30 |
| Reincidente | 43 | 37 | 40 |

**Una campaña entera.** 24 jugadores medios simulados, 30 intentos cada uno de La Singularidad, gastando las esquirlas entre intentos:

| Intentos | Victorias | Laboratorio instalado | Esquirlas por intento |
| --- | --- | --- | --- |
| 1–5 | 3 % | 5 % | 78 |
| 6–10 | 3 % | 21 % | 113 |
| 11–15 | 13 % | 47 % | 188 |
| 16–20 | 29 % | 83 % | 270 |
| 21–25 | 47 % | 99 % | 310 |
| 26–30 | 43 % | 100 % | 303 |

La mitad gana por primera vez en el intento 15 (el 25 % más rápido, en el 12; el 25 % más lento, en el 18). Ninguno ganó en los tres primeros.

Resultados completos: [balance-4.0-resultados.txt](balance-4.0-resultados.txt). Para repetirlos:

```sh
npm run sim:campaign -- --players 24 --attempts 30 --story CORE
node scripts/deck-matrix.cjs --story FOSA --runs 25 --draft trial --decks balanced --seed 92000 --meta 0.5 --bot casual
node scripts/deck-matrix.cjs --story CORE --runs 25 --draft trial --decks balanced --seed 92000 --meta 1 --subclass both
```

`--meta` es la parte del laboratorio instalada (0 a 1) y `--hostility "3:2.1/1.95/2.4/2.2"` prueba otros valores sin tocar los datos.

## 6. Comprobaciones

- Ensayos: contenido 52, expansiones 150, motor 337, reglas 2.0 35, prólogo 3.094 y controlador 21, sin fallos.
- Arte: 322 de 322 imágenes en su sitio.
- Pantallas: 93 pantallas en 24 tamaños (2.232 combinaciones), sin textos cortados ni tapados. La última pasada completa dio un solo aviso, causado por la propia
  auditoría; corregida, esa pantalla se repitió tres veces en los 24 tamaños sin avisos.
- La auditoría de pantallas daba a veces «la mano no se desliza», también con la 3.3. Era el dedo simulado: con el equipo cargado tardaba
  más de medio segundo en moverse y el juego abría, con razón, el detalle de la carta. Ahora lo detecta y repite el gesto.

## 7. Guardados

- Una partida empezada en 3.3 continúa: los campos nuevos son opcionales. Sus combates siguientes usan ya la dificultad de la 4.0.
- Las esquirlas y las mejoras compradas antes se conservan.
- Quien ya había terminado el juego tiene las expansiones abiertas, si esa victoria sigue entre las doce últimas incursiones de la bitácora. Antes de la 4.0 no se guardaba en otro sitio.

## 8. Límites conocidos

- Un simulador no se aburre ni aprende. Mide si se puede ganar, no si es divertido; hace falta jugarlo.
- El original es bastante más difícil que en la 3.3: sin laboratorio, el jugador medio baja del 60 % al 2 %. Es lo que se pidió.
- En la historia original las subclases rinden menos que las clases base (28 % frente a 40 %), sobre todo las del Nano-Mancer. No está comprobado si es la subclase o que el simulador no planifica la Presión ni los ecos.
- El Ahogado en La Fosa (65 %) es la combinación más favorable medida.
- Las figuras y fondos nuevos se revisaron uno a uno; la interfaz, en Chrome. No se ha probado en teléfonos físicos ni en Safari.
