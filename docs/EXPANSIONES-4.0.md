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
| Nano-Mancer | Criador Abisal | 86 | Sus unidades, al actuar, aplican además 2 de Presión y 2 de Corrosión, y le curan 1 de HP |
| Nano-Mancer | Relojero | 86 | Sus unidades actúan también al desplegarse, y cada despliegue le devuelve 1 de Energía |
| Acechador del Vacío | Ahogado | 68 | Cada vez que paga HP con una carta, todos los enemigos reciben 2 de Presión |
| Acechador del Vacío | Reincidente | 70 | Una vez por combate, por debajo del 30 % de HP, cura 10 y gana 1 de Camuflaje |

Contenido nuevo: 30 cartas, 34 enemigos, 4 sectores, 16 eventos, 6 implantes, 8 armas y 124 imágenes pintadas.

## 5. Dificultad medida

Simulador con el motor real, mazos construidos con criterio, dificultad 0. El jugador **medio** elige bien pero comete errores; el
**experto** calcula cada turno. Porcentaje de victorias, medido de nuevo en la 4.0.1 (ver abajo por qué):

| Laboratorio, clases base | La Singularidad | La Fosa | Turno de guardia |
| --- | --- | --- | --- |
| nada | 1 | 1 | 1 |
| 25 % | 8 | 5 | 1 |
| 50 % | 16 | 19 | 11 |
| 75 % | 31 | 44 | 27 |
| completo | 41 | 54 | 46 |
| completo, con subclases | 31 | 57 | 42 |

Las filas parciales son 160 partidas por casilla; las completas, 480 con clases base y 960 con subclases, promediando las cuatro
clases por igual. Una segunda medición de La Fosa completa con otras semillas (320 partidas) dio 62: la cifra real anda probablemente entre 54 y 62.

Sin repetir desde la 4.0, con el simulador anterior: nivel 5 con todo instalado 15 / 27 / 20; experto sin nada 16 / 8 / 12; experto
con todo 60 / 68 / 73.

**Cada subclase**, jugador medio, laboratorio completo. Nano-Mancer con 240 partidas por casilla (±6 puntos); el resto con 80 (±11):

| Clase o subclase | La Singularidad | La Fosa | Turno de guardia |
| --- | --- | --- | --- |
| *Cyber-Operativo* | 56 | 61 | 50 |
| Arponero | 34 | 51 | 25 |
| Cronotirador | 44 | 51 | 53 |
| *Exo-Dreadnought* | 30 | 38 | 25 |
| Batinauta | 18 | 46 | 13 |
| Centinela | 23 | 55 | 44 |
| *Nano-Mancer* | 40 | 64 | 56 |
| Criador Abisal | 25 | 74 | 48 |
| Relojero | 29 | 56 | 50 |
| *Acechador del Vacío* | 36 | 53 | 54 |
| Ahogado | 30 | 61 | 36 |
| Reincidente | 44 | 64 | 68 |

### Revisión 4.0.1: las subclases del Nano-Mancer

La 4.0 dejó una duda: si eran débiles o el simulador las jugaba mal. Eran débiles. El jugador experto, que calcula sobre el motor real y no usa
esas reglas aproximadas, también perdía 21 puntos con ellas (35 % las dos, 56 % la clase base; 80 partidas cada una).

| Mismo simulador, mismas semillas | La Singularidad | La Fosa | Turno de guardia |
| --- | --- | --- | --- |
| Criador Abisal, antes → ahora | 15 → 25 | 47 → 74 | 29 → 48 |
| Relojero, antes → ahora | 17 → 29 | 40 → 56 | 35 → 50 |
| Nano-Mancer base | 40 | 64 | 56 |

- **Causa.** Sus peleas del sector 3 duraban unos dos turnos más. La pasiva propia no valía más que la que sustituye, y el mazo inicial era peor.
- **Criador Abisal.** Sus unidades aplican 2 de Presión y 2 de Corrosión (antes, 3 de Presión), así que vuelve a aprovechar los talentos de su
  clase, y le curan 1 de HP cada vez que actúan. En el mazo inicial, una Pila de Energía sustituye a la Vejiga de Esporas.
- **Relojero.** Cada despliegue le devuelve 1 de Energía. El mazo no cambia.
- **Simulador.** No contaba la Presión del arma ni la implosión que remata, no sabía lo que hacen estas pasivas y elegía los talentos e implantes de
  Presión y Eco aunque el mazo no los usara. Corregirlo casi no movió a las subclases en La Singularidad, pero sí La Fosa:
  **la 4.0 publicó 47 % con el laboratorio completo y es más fácil que eso.** No se ha tocado su dificultad.
- Las variantes se compararon con las mismas 3.624 peleas cada una; el resultado final se midió con semillas no usadas para elegir.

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

Resultados completos: [balance-4.0.1-resultados.txt](balance-4.0.1-resultados.txt) y, de la 4.0, [balance-4.0-resultados.txt](balance-4.0-resultados.txt). La campaña es de la 4.0. Para repetirlos:

```sh
npm run sim:campaign -- --players 24 --attempts 30 --story CORE
node scripts/deck-matrix.cjs --story FOSA --runs 25 --draft trial --decks balanced --seed 92000 --meta 0.5 --bot casual
node scripts/deck-matrix.cjs --story CORE --runs 25 --draft trial --decks balanced --seed 92000 --meta 1 --subclass both
```

`--meta` es la parte del laboratorio instalada (0 a 1) y `--hostility "3:2.1/1.95/2.4/2.2"` prueba otros valores sin tocar los datos.

## 6. Comprobaciones

- Ensayos: contenido 52, expansiones 153, motor 337, reglas 2.0 35, prólogo 3.094 y controlador 22, sin fallos.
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
- En la historia original las subclases rinden todavía menos que las clases base (31 % frente a 41 %). Sus ofertas incluyen además el contenido de su expansión, y a la clase base añadirle el de La Fosa le cuesta unos 8 puntos (37 a 29, 320 partidas); pero quitárselo a las subclases del Nano-Mancer no las mejoró con claridad, así que no se ha cambiado.
- El Batinauta es ahora la subclase más floja (18 / 46 / 13).
- La combinación más favorable medida es el Criador Abisal en La Fosa (74 %).
- El jugador simulado cambia casi siempre un arma de escudo o estado por una de daño; las armas de ese tipo pueden valer más de lo que muestran estas cifras.
- Las figuras y fondos nuevos se revisaron uno a uno; la interfaz, en Chrome. No se ha probado en teléfonos físicos ni en Safari.
