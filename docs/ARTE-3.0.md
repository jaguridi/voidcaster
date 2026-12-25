# Arte 3.0: cómo se hizo y cómo rehacerlo

Todo el arte pintado del juego se generó en local, sin cuentas ni servicios externos, con un modelo de licencia Apache 2.0. Este documento explica qué hay, cómo se conecta con el juego y cómo cambiar una imagen.

## Qué hay

| Carpeta en `public/art` | Contenido | Tratamiento |
|---|---|---|
| `enemies`, `operators` | Figuras de combate | Recortadas, con transparencia |
| `classes` | Retratos de los operadores y sus subclases | Opaco |
| `sectors`, `scenes`, `events` | Fondos de combate, pantallas y eventos | Opaco |
| `npcs`, `weapons`, `implants`, `cards` | Retratos, armas, implantes y cartas | Opaco |

`src/art/artIndex.ts` se genera solo y contiene cada archivo con su tamaño. La interfaz pide únicamente lo que está en ese índice, así que nunca solicita una imagen que no existe. Si falta una, `signalArt` dibuja la versión vectorial de siempre.

`npm run validate:art` compara el índice con el disco (falla si no coinciden) y dice qué contenido sigue sin pintura.

## Herramientas

- Programa: [stable-diffusion.cpp](https://github.com/leejet/stable-diffusion.cpp), versión `master-1281-b76a6c3`, con CUDA.
- Modelo: Z-Image-Turbo Q4_K, codificador de texto Qwen3-4B-Instruct Q4_K_M y su VAE.
- Equipo usado: RTX 3050 Ti de 4 GB. Entre 17 y 60 segundos por imagen.

Los guiones están en `tools/art`; los modelos no se guardan en el repositorio.

| Archivo | Para qué sirve |
|---|---|
| `queue.json` | Las 213 peticiones: texto, tamaño, semilla y destino |
| `queue-expansiones.json` | Las 124 de la 4.0: cartas, enemigos, subclases, sectores y eventos de las expansiones |
| `retoques-expansiones.py` | Correcciones a mano de la 4.0: dos marcos recortados y tres relojes puestos en hora (3:14 y 3:15) |
| `run-server.sh` | Arranca el generador en `127.0.0.1:7899` |
| `gen.py` | Recorre la cola y salta lo ya hecho, así que se puede parar y retomar |
| `key.py` | Recorta las figuras (fondo verde, o negro para las que brillan) |
| `finish.py` | Reduce, convierte a WebP y reescribe `artIndex.ts` |

## Cambiar una imagen

1. Edita su `prompt` o su `seed` en `queue.json`.
2. `python gen.py queue.json --only CREW_CHOIR --force`
3. `python finish.py <carpeta del juego>`
4. `npm run validate:art`

Para voltear una figura que mira hacia el lado equivocado, añade su clave (por ejemplo `enemies/vent_crawler`) a `flip.json` junto a `finish.py`. En combate, los operadores miran a la derecha y los enemigos a la izquierda.

## Criterios

- Estilo único en todas las peticiones: pintura semirrealista, una sola fuente de luz y mucho contraste.
- Un color por sector: ámbar en Tártaro, magenta y cian en el Sub-Nivel, oro y violeta en Dyson. El violeta se reserva para el Vacío. En las expansiones, verde azulado en La Fosa y blanco con rojo de alarma en Turno de guardia; `finish.py` oscurece esos fondos blancos para que el texto se lea.
- Sin letras ni carteles dentro de las imágenes. El modelo escribe texto sin sentido.

## Lección para nuevas cartas

No escribas «card illustration» en el texto de una carta: el modelo a veces dibuja un marco de papel gastado o rótulos inventados. Hubo que rehacer 25 cartas; las demás de la cola conservan esa frase porque salieron bien. Describe solo la escena.
