# Voidcaster 3.0: rediseño visual, contenido nuevo y música

Objetivo: acercar el juego al nivel de un título comercial, en jugabilidad y en presentación. Las reglas del combate no cambian; cambian lo que se ve, lo que se oye y lo que uno puede encontrarse en una incursión.

## Qué cambia para quien juega

**Combate**
- Escenario pintado a pantalla completa, con figuras recortadas para los cuatro operadores y los 38 enemigos.
- Cada carta, arma, golpe, bloqueo y fase de jefe tiene su propia animación y sus números.
- La barra de vida muestra el daño que vas a recibir este turno, ya descontado el escudo.
- La mano siempre cabe: las cartas se encogen o se solapan, y la que tocas sube entera. Probado a 390×844, 844×390, 1280×800 y 1920×1080.

**Contenido**
- Nueve eventos nuevos, tres por sector. Algunos tienen una opción exclusiva de una clase.
- Tres jefes nuevos: Matriarca del Casco, Madame Vesper y El Coro. Cada sector tiene ahora dos jefes posibles y lo decide la semilla.
- Tres élites nuevas: Gólem del Contramaestre, Ronin de Neón y Serafín del Eclipse.
- Un final propio para quien derrota al Coro.
- Códice de enemigos, que se completa al encontrarlos.

**Claridad**
- Los costes, premios y probabilidades de cada opción de un evento salen de los mismos datos que ejecuta el juego. Ninguna opción mata por sorpresa y siempre hay una gratuita.
- Se corrigieron textos que no coincidían con la regla: Sifón cura el 30 %, no el 40 %.

**Sonido**
- El zumbido de fondo se sustituye por música generada en el navegador (`src/audio/Music.ts`), sin archivos ni red.
- Cada sector tiene su tonalidad y su ritmo. La música distingue portada, exploración, descanso, combate, élite, jefe, derrota y victoria.
- Se intensifica con el 30 % de vida o menos, y se desafina con el contacto con el Vacío.
- Un mismo motivo de ocho notas suena en la portada, en los jefes y en los finales.
- Ajustes tiene un volumen de música separado.

## Balance

> Sustituido por [Balance 3.1](BALANCE-3.1.md). Las cifras de esta sección se midieron con un error del simulador que hacía parecer el juego más difícil.

3.600 partidas del simulador (150 por celda; dificultad 0, 2 y 5; políticas prudente y completa), semilla fija.

| Dificultad | Cyber-Operativo | Exo-Dreadnought | Nano-Mancer | Acechador | Total |
|---|---|---|---|---|---|
| 0 | 52 % | 67 % | 57 % | 72 % | 62,0 % |
| 2 | 27 % | 32 % | 35 % | 38 % | 33,2 % |
| 5 | 6 % | 6 % | 14 % | 14 % | 10,0 % |

Total: 35,1 % de victorias. Antes del contenido nuevo era 37,0 % (2.400 partidas).

Mortalidad de los jefes, por combate: Matriarca 6,4 %, NEXUS-9 11,2 %, Malakor 15,1 % (13,0 % hackeado), Vesper 14,2 %, Coro 10,2 %, Singularidad 12,5 % (14,0 % cartografiada).

Dos combates mataban más que cualquier jefe y se suavizaron:

| Combate | Antes | Ahora | Cambio |
|---|---|---|---|
| Brecha de Seguridad (normal, sector 1) | 28,2 % | 10,2 % | De tres enemigos a dos |
| Quimera y Vigilante (élite, sector 2) | 26,4 % | 19,2 % | El dron Mk.II pasa a ser un dron de patrulla |

El simulador usa el motor real, pero su forma de jugar es aproximada: estos porcentajes sirven para comparar versiones, no para predecir a una persona.

## Cómo se comprobó

- Pruebas automáticas: motor 326, reglas 2.0 35, controlador 8, contenido 44; sin fallos. Tipos y compilación de producción correctos.
- Un robot jugó cuatro incursiones completas sobre la compilación de producción, una por clase, de la portada a la victoria: dos en escritorio, una en móvil vertical y otra en horizontal, con dos recargas a mitad de partida. Sin errores ni archivos ausentes. Llevaba vida y daño aumentados, así que demuestra que nada se bloquea, no la dificultad.
- Un detector de texto recortado recorrió mapa, forja, mazo con las 104 cartas, implantes, laboratorio, códice, ajustes y selección de clase en los tres tamaños. Se validó plantando un fallo a propósito.
- Ese repaso encontró dos errores propios de esta versión, ya corregidos: la oferta de armas de la forja salía recortada y no se podía comprar, y en móvil vertical el mazo se ensanchaba más que la pantalla.
- 60 fotogramas por segundo en combate en un portátil con gráfica integrada. En el primer ataque de cada sesión queda un tirón de unos 120 ms (antes, unos 300) mientras la gráfica compila los efectos; desde el segundo combate no aparece.

## Compatibilidad

- El formato de guardado no cambia. Una partida empezada antes se puede continuar.
- Un evento ya abierto en una partida guardada conserva su texto antiguo hasta cerrarlo.
- Claves nuevas en el navegador: `voidcaster_codex_v1` (códice) y el campo `music` dentro de `voidcaster_preferences_v1`.

## Cambios técnicos

- Los estilos son ahora cuatro hojas CSS propias en `src/styles`. Se retiraron Tailwind, PostCSS, autoprefixer y canvas-confetti.
- El motor emite señales de presentación (`fx.cue`) que nunca vuelven a las reglas.
- `scripts/validate-content.ts` comprueba además: dos jefes alcanzables por sector, eventos alcanzables, opciones no letales y estados que el motor ignora en enemigos.
- Fuentes incluidas en el proyecto; ninguna petición externa.
- React va en su propio fichero, que sigue en caché cuando se publica una versión nueva del juego.
- El silencio se recuerda al recargar.

## Limitaciones conocidas

- La música y los niveles se midieron, pero no los ha escuchado nadie todavía. Conviene una escucha con altavoces y con móvil.
- No se probó en un móvil físico, solo con emulación.
- `public/images` (2,8 MB) contiene tres imágenes antiguas que el juego ya no usa.
