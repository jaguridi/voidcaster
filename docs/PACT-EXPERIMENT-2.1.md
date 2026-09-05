# Voidcaster 2.1 — ofertas y decisiones de build

Comparación reproducible: 5 condiciones × 600 partidas = 3.000 simulaciones; mismas clases, hostilidades, rutas y semillas de partida. Cada condición incluye cuatro clases × hostilidad 0/2/5 × ruta prudent/sweep × 25 intentos. Sin mejoras de metaprogresión.

| Condición | Victorias | Censuradas | Primeras ofertas sin piezas | Pactos aceptados / vistos | Créditos gastados en tienda por partida |
|---|---:|---:|---:|---:|---:|
| Sin pactos / bot anterior | 222/600 · 37.0% | 0 | 0/0 | 0/0 | 174.2 |
| Ofertas anteriores / bot anterior | 208/600 · 34.7% | 0 | 173/560 | 1216/1216 | 163.7 |
| Ofertas adaptadas / bot anterior | 198/600 · 33.0% | 0 | 0/560 | 1207/1207 | 160.3 |
| Ofertas adaptadas / bot de builds | 203/600 · 33.8% | 0 | 0/560 | 970/1220 | 180.5 |
| Sin pactos / bot de builds | 223/600 · 37.2% | 0 | 0/0 | 0/0 | 192.1 |

## Qué compara cada condición

El control anterior y las ofertas anteriores conservan la heurística previa. La tercera condición cambia solo las ofertas. La cuarta añade selección por requisitos, rechazo con menos de 40% de HP o sin piezas, prioridades de cartas/armas compatibles, preparación de estados y eliminación de cartas débiles en tienda. La quinta aplica esa misma política sin pactos para separar el beneficio de la economía general.

No es un jugador óptimo: utiliza heurísticas, un controlador de ruta aproximado y una previsión parcial. La definición de «piezas presentes» comprueba activadores y fuentes del estado en cartas, drones y arma; no garantiza energía, orden de robo ni supervivencia del objetivo. Los amplificadores no cuentan como fuentes iniciales.

## Dispositivos con el bot de builds

| Dispositivo | Adquisiciones | Activaciones | Daño directo registrado | Escudo generado | Energía generada | Cartas robadas | Turnos de dron añadidos |
|---|---:|---:|---:|---:|---:|---:|---:|
| ECHO_LENS | 312 | 6401 | 23592 | 0 | 0 | 0 | 0 |
| ASH_CONVERTER | 185 | 3189 | 0 | 0 | 0 | 0 | 0 |
| NULL_ARCHIVE | 171 | 1932 | 0 | 5796 | 0 | 0 | 0 |
| RED_CAPACITOR | 107 | 1472 | 0 | 0 | 1472 | 1280 | 0 |
| ROT_RELAY | 93 | 723 | 0 | 0 | 0 | 0 | 0 |
| PRISM_ARRAY | 47 | 817 | 3649 | 0 | 0 | 0 | 0 |
| CHOIR_BUS | 55 | 769 | 0 | 0 | 0 | 0 | 1134 |

Las activaciones no equivalen a efectos útiles: aplicar estados puede no llegar a causar daño y el escudo generado puede no absorber golpes. El daño de Quemadura/Corrosión posterior y el de drones no se atribuye causalmente al dispositivo. Comparar recuentos entre dispositivos sin corregir por momento de adquisición y composición del mazo sería engañoso.

## Evidencia y límites

El archivo JSON contiene las 24 celdas por condición, rechazos, gasto, cartas eliminadas y manos remanentes al terminar turno. Las manos remanentes son una medida de utilización, no un recuento de cartas inútiles: conservar una carta puede ser correcto. Las trazas completas quedan en `.cache/pact-experiment-*.json` para inspección local.

Las tasas agregadas describen esta batería de bots. No prueban diversión, equilibrio humano ni superioridad estadística de un dispositivo. No se modificaron los valores de poder ni las penalizaciones de contacto para forzar una tasa mayor.

Reproducir: `node scripts/pact-experiment.cjs`. Límite: 60 rondas por combate. Los resultados previos de 2.0 se conservan y se reproducen con `--pact-mode legacy`.
