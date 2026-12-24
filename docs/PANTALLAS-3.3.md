# Pantallas 3.3: el juego se adapta a teléfono, tableta y computador

La 3.2 se veía bien en las dos o tres ventanas donde se había revisado y mal en muchas otras: cartas de la mano tapadas, descripciones de destinos recortadas y pantallas que no se movían con el dedo. En la 3.3 se corrigió y se mide.

## Qué cambia al jugar

**La mano**
- Las cartas no se tapan entre sí. Si no caben, forman una tira que se desliza con el dedo, la rueda, arrastrando con el ratón o con los botones de los bordes, que dicen cuántas quedan fuera.
- Con el dedo: de lado, mira la mano; hacia arriba o hacia un enemigo, juega la carta. Un toque la levanta para leerla y el segundo la juega.
- Una carta sin energía suficiente también se levanta para leerla. No gasta nada.

**Destinos y elecciones**
- Las tarjetas del mapa crecen con su descripción. Ningún texto se recorta con puntos suspensivos.
- Mapa, botín, nivel, descanso, forja, señales y finales se deslizan enteros. Los botones que deciden quedan fijos al pie.
- En la forja y el descanso, al elegir una carta la vista va a la comparación entre antes y después.
- Mantener pulsada una carta abre su detalle. Si deslizas, no se abre.

**La guía del prólogo**
- Cada lección mide el espacio y se coloca en el hueco libre más cercano a lo que explica. Donde no hay sitio, se estrecha o deja solo la regla. Cuando pide una jugada, no tapa las cartas, la intención enemiga, la energía ni el botón de turno.

**Formatos**
- Teléfono vertical y ventana estrecha: la mano ocupa todo el ancho y los controles van debajo.
- Teléfono horizontal: textos y elecciones en dos columnas.
- Monitores grandes: crecen letra, cartas y controles.

Ninguna regla, probabilidad ni carta cambió. Las partidas guardadas siguen igual.

## Cómo se mide

```sh
npm run build
npm run test:layout
```

Abre 65 pantallas con los textos más largos del juego en 24 tamaños de ventana (14 táctiles y 10 con ratón): 1.560 combinaciones. Usa el Chrome o Edge instalado, sin ventana, y gestos táctiles reales. Se puede acotar con `--only mapa --size 375x812` y guardar capturas con `--shots carpeta`.

| Problema | 3.2 | 3.3 |
|---|---:|---:|
| Combinaciones con algún problema | 372 | 0 |
| Textos recortados | 722 | 0 |
| Textos o elementos tapados | 167 | 0 |
| Botones o lecciones fuera de la pantalla | 105 | 0 |
| Lugares donde deslizar el dedo no mueve nada | 106 | 0 |
| Cartas de la mano que no se pueden leer enteras | 287 | 0 |
| Gestos de juego que fallan | 20 | 0 |
| Carta más tapada en reposo (parte visible) | 17 % | 89 % |

Las dos versiones se midieron con las mismas pantallas y tamaños. En la 3.2, además, 26 comprobaciones no pudieron terminar y no se cuentan: 24 buscan un botón que solo existe en la 3.3 y 2 se detuvieron al no encontrar dónde tocar una carta.

## Un fallo intermitente

Durante las pruebas, cerca del 3 % de los intentos de deslizar el botín en pantallas pequeñas no movía nada. La causa era la pulsación larga: si el teléfono iba cargado, el aviso de que el dedo se movía llegaba tarde y se abría el detalle de la carta. Ahora la pulsación larga espera a que la pantalla responda con fluidez. Después del cambio: 0 de 160 intentos, 80 de ellos con el procesador frenado cuatro veces.

## Límites

- Se probó en Chrome de escritorio imitando pantallas táctiles, no en teléfonos físicos ni en Safari.
- Por debajo de 320 × 568 no está probado.
- La prueba comprueba que el texto se pueda leer entero y que los gestos funcionen. No juzga si una pantalla es bonita.
