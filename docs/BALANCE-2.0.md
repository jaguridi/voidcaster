# Voidcaster 2.0 — balance reproducible

Fecha: 5 de septiembre de 2026. Resultados automáticos del motor real; no son tasas de victoria de jugadores humanos.

## Diseño de la comparación

Semilla base 20260905; cuatro clases × hostilidad 0, 2 y 5 × políticas prudent/sweep × 25 intentos = 600 partidas por condición. Se repiten las mismas celdas y semillas con y sin aceptación de pactos: 1200 partidas evaluadas. Máximo 60 rondas por combate.

En la condición con pactos, el bot acepta uno por sector y prioriza el que conecta con más cartas presentes. La política no aprende a construir el mazo alrededor de cada resonancia ni decide rechazar un coste inadecuado. No se aplican mejoras de metaprogresión. El simulador comparte combate y contenido, pero aproxima navegación, recompensas y compras mediante su propio controlador.

| Condición | Victorias | Tasa | Intervalo Wilson 95% | Partidas censuradas |
|---|---:|---:|---:|---:|
| Sin pactos | 222/600 | 37.0% | 33.2%–40.9% | 0 |
| Aceptar pactos | 208/600 | 34.7% | 31.0%–38.6% | 0 |

Diferencia observada: **-2.3 puntos porcentuales**. Los intervalos marginales son descriptivos; no equivalen a una prueba de significancia de la diferencia emparejada. La mezcla de clases y dificultades tampoco representa una población aleatoria de jugadores.

## Hostilidad inicial

| Hostilidad | Sin pactos | Con pactos | Diferencia (pp) |
|---|---:|---:|---:|
| 0 | 131/200 · 65.5% | 124/200 · 62.0% | -3.5 |
| 2 | 75/200 · 37.5% | 70/200 · 35.0% | -2.5 |
| 5 | 16/200 · 8.0% | 14/200 · 7.0% | -1.0 |

## Desglose por clase y política

Cada porcentaje de esta tabla procede de 25 partidas: un solo resultado mueve la tasa cuatro puntos. Evitar ajustar una clase por una diferencia de una o dos victorias.

| Clase | Hostilidad | Política | Sin pactos | Con pactos | Diferencia (pp) |
|---|---:|---|---:|---:|---:|
| Operativo | 0 | prudent | 11/25 · 44.0% | 9/25 · 36.0% | -8.0 |
| Operativo | 0 | sweep | 16/25 · 64.0% | 16/25 · 64.0% | 0.0 |
| Operativo | 2 | prudent | 7/25 · 28.0% | 9/25 · 36.0% | +8.0 |
| Operativo | 2 | sweep | 8/25 · 32.0% | 6/25 · 24.0% | -8.0 |
| Operativo | 5 | prudent | 3/25 · 12.0% | 3/25 · 12.0% | 0.0 |
| Operativo | 5 | sweep | 1/25 · 4.0% | 0/25 · 0.0% | -4.0 |
| Acorazado | 0 | prudent | 20/25 · 80.0% | 20/25 · 80.0% | 0.0 |
| Acorazado | 0 | sweep | 16/25 · 64.0% | 16/25 · 64.0% | 0.0 |
| Acorazado | 2 | prudent | 11/25 · 44.0% | 14/25 · 56.0% | +12.0 |
| Acorazado | 2 | sweep | 9/25 · 36.0% | 6/25 · 24.0% | -12.0 |
| Acorazado | 5 | prudent | 2/25 · 8.0% | 3/25 · 12.0% | +4.0 |
| Acorazado | 5 | sweep | 0/25 · 0.0% | 0/25 · 0.0% | 0.0 |
| Nanomante | 0 | prudent | 20/25 · 80.0% | 18/25 · 72.0% | -8.0 |
| Nanomante | 0 | sweep | 8/25 · 32.0% | 7/25 · 28.0% | -4.0 |
| Nanomante | 2 | prudent | 14/25 · 56.0% | 12/25 · 48.0% | -8.0 |
| Nanomante | 2 | sweep | 6/25 · 24.0% | 7/25 · 28.0% | +4.0 |
| Nanomante | 5 | prudent | 6/25 · 24.0% | 2/25 · 8.0% | -16.0 |
| Nanomante | 5 | sweep | 0/25 · 0.0% | 1/25 · 4.0% | +4.0 |
| Acechador | 0 | prudent | 19/25 · 76.0% | 16/25 · 64.0% | -12.0 |
| Acechador | 0 | sweep | 21/25 · 84.0% | 22/25 · 88.0% | +4.0 |
| Acechador | 2 | prudent | 7/25 · 28.0% | 4/25 · 16.0% | -12.0 |
| Acechador | 2 | sweep | 13/25 · 52.0% | 12/25 · 48.0% | -4.0 |
| Acechador | 5 | prudent | 0/25 · 0.0% | 2/25 · 8.0% | +8.0 |
| Acechador | 5 | sweep | 4/25 · 16.0% | 3/25 · 12.0% | -4.0 |

## Lectura de diseño y siguiente experimento

1. Aceptar poder prohibido indiscriminadamente no garantiza ventaja. Esto permite una decisión real, pero hay que comprobar que cada dispositivo compense su amenaza cuando el jugador construye una sinergia deliberada.
2. Comparar cada resonancia por separado contra una condición sin pacto en las mismas semillas, con mazos compatibles y una política capaz de ordenar sus disparadores. Medir supervivencia, turnos, recursos ganados y activaciones útiles; después decidir si se modifica el poder o el coste.
3. Revisar muertes por encuentro y tramo de ruta. Hostilidad inicial y contacto voluntario son ejes distintos: no sumar estadísticas de ambos como si fueran una sola dificultad.
4. Validar economía con humanos antes de tocar precios. El bot conserva muchos créditos y su política de tienda no representa a un jugador que planifica una build.
5. Hacer sesiones observadas con jugadores nuevos y experimentados: primera decisión entendida, primera sinergia voluntaria, causa de muerte explicable, momentos de repetición y deseo de otra partida. Estas simulaciones no miden diversión.

## Reproducir

```sh
npm run sim -- --runs 25 --seed 20260905 --corruption 0,2,5 --policy prudent,sweep --json docs/sim-without-pacts.json
npm run sim -- --runs 25 --seed 20260905 --corruption 0,2,5 --policy prudent,sweep --pacts --pact-mode legacy --json docs/sim-with-pacts.json
node scripts/balance-report.cjs
```

Datos completos: [sin pactos](sim-without-pacts.json), [con pactos](sim-with-pacts.json). Incluyen detalle por intento, profundidad, encuentros, economía y resúmenes por celda. Los archivos `.log` conservan la salida legible.
