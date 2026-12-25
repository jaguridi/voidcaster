# Voidcaster — Al otro lado del silencio

Deckbuilder táctico de ciencia ficción y horror cósmico. Cuatro operadores con dos subclases cada uno, una historia original de tres sectores, dos expansiones que se abren al terminarla y un laboratorio que mejora cada intento con lo que sacaste del anterior. La iteración de producto **2.0** añade pactos voluntarios, resonancias y guardado exacto. El catálogo y esquema v3/v4 existentes conservan sus identificadores; el número de producto no implica reiniciar las partidas.

## Ejecutar

Con Node.js y las dependencias instaladas:

```sh
npm install
npm run dev
```

Para producción: `npm run build` y `npm run preview`. No requiere backend ni claves. El arte, las fuentes y los sonidos van incluidos o se sintetizan en el navegador: el juego no hace ninguna petición externa.

## Jugar

- Es un **roguelite**: sin mejoras, ganar es casi imposible. Cada incursión deja esquirlas, también al morir, y se gastan en el **Laboratorio cuántico** antes del siguiente intento.
- Terminar la historia original abre **La Fosa**, **Turno de guardia** y las ocho subclases.
- La primera incursión empieza en el **Muelle 7**, un prólogo de tres etapas que enseña a jugar. Se puede saltar y no cambia la dificultad.
- Selecciona operador, hostilidad inicial y una semilla opcional. «Coordenadas del día» usa la fecha UTC.
- Toca una carta para ver su resultado sobre el enemigo y tócala otra vez, o toca al enemigo, para jugarla. En **Ajustes** puedes jugar cartas con un solo toque.
- Cada sector tiene dos jefes posibles y lo decide la semilla. Los enemigos que encuentras quedan en el **Códice**.
- En las plantas 3–5 de cada sector aparece una transmisión opcional. Instalar un dispositivo concede una resonancia y aumenta el contacto con el Vacío. Puedes rechazarla.
- **Mazo** muestra etiquetas y conexiones. Las recompensas indican dispositivos compatibles.
- **Ajustes** conserva el volumen general y el de la música, las animaciones y la velocidad. Tab/Enter funcionan en cartas, mapa y controles; Esc cierra los ajustes. La bitácora conserva las doce últimas incursiones terminadas.

## Verificar y simular

```sh
npm test
npm run sim:decks -- --bot casual --draft trial --runs 10
npm run sim:campaign -- --players 24 --attempts 30 --story CORE
npm run sim -- --runs 25 --seed 20260905 --corruption 0,2,5 --policy prudent,sweep --json docs/sim-without-pacts.json
npm run sim -- --runs 25 --seed 20260905 --corruption 0,2,5 --policy prudent,sweep --pacts --pact-mode legacy --json docs/sim-with-pacts.json
```

`--pacts` acepta un dispositivo por sector y escoge el que conecta con más cartas actuales. Es una política de prueba; el jugador puede rechazar ofertas. El bot usa el motor real, pero su controlador de ruta y su política de compras son aproximaciones. No simula percepción humana, aprendizaje o satisfacción.

Pruebas separadas: `test:engine`, `test:content`, `test:void2`, `test:controller`, `test:prologue`, `test:expansions`. `test:layout` abre el juego compilado en 24 tamaños de pantalla y busca textos cortados y gestos que no responden. `validate:art` compara el arte del disco con su índice. El controlador usa un arnés de hooks deterministas; complementa, sin sustituir, las comprobaciones en navegador. `--trace N` y `--verbose` muestran combates del simulador. `CombatEngine.getSnapshot()` y `ParticleFX.getDiagnostics()` facilitan diagnósticos en código de desarrollo; no hay menú de trampas en la interfaz.

## Documentación

- [Expansiones 4.0: progreso entre intentos, dos historias, subclases y dificultad medida](docs/EXPANSIONES-4.0.md)
- [Pantallas 3.3: teléfono, tableta y computador](docs/PANTALLAS-3.3.md)
- [Prólogo 3.2: las tres etapas que enseñan a jugar](docs/PROLOGO-3.2.md)
- [Balance 3.1: mazos, dificultad y cómo se midió](docs/BALANCE-3.1.md)
- [Rediseño 3.0: presentación, contenido, música y balance](docs/INFORME-3.0.md)
- [Arte 3.0: cómo se hizo y cómo cambiar una imagen](docs/ARTE-3.0.md)
- [Mejoras 2.2: arte, ergonomía táctica, audio y cadenas reactivas](docs/INFORME-2.2.md)
- [Mejoras 2.1: pactos, lectura táctica y arte](docs/INFORME-2.1.md)
- [Experimento de 3.000 partidas de 2.1](docs/PACT-EXPERIMENT-2.1.md)

- [Diseño, decisiones y compatibilidad](docs/VOIDCASTER-2.0.md)
- [Informe de implementación y feedback para Antigravity](docs/INFORME-2.0.md)
- [Comparación reproducible de balance](docs/BALANCE-2.0.md)
- [Encargo listo para Antigravity](docs/ANTIGRAVITY-NEXT.md)

Los guardados utilizan `voidcaster_saved_run_v2`, con una extensión opcional para el estado completo del combate. Los antiguos v2 sin instantánea reinician su encuentro una vez al continuar. El guardado exacto de esta versión conserva azar, mano, escudos, enfriamientos y la fase enemiga pendiente.

En 2.1, `--pacts` usa ofertas adaptadas a las piezas del equipo. Añade `--pact-mode legacy` para reproducir la condición histórica de 2.0 y `--build-aware` para la nueva heurística de bot. `npm run sim:pacts` ejecuta cinco condiciones comparables, conserva trazas en `.cache` y regenera el informe compacto. La oferta mostrada en el juego queda congelada en `pactOffersSectorN` dentro de los flags del guardado.
