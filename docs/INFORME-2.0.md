# Voidcaster 2.0 — implementación y feedback para Antigravity

Revisión del 5 de septiembre de 2026. Identidad acordada: **ciencia ficción con horror cósmico**. Rama de trabajo: `feat/voidcaster-2-0`; punto de partida recuperable: `9ce29a6`.

## Qué cambió realmente

El mayor avance es convertir la promesa de poder prohibido en una decisión jugable. Una transmisión por sector ofrece dos dispositivos deterministas. Cada uno conecta reglas del mazo y exige aceptar una nueva amenaza permanente. Se puede rechazar. El contacto modifica encuentros y epílogo; la hostilidad inicial continúa siendo una elección distinta.

Se conservaron las partes fuertes: cuatro clases, tres sectores, 104 cartas, 26 talentos, 30 enemigos, 36 encuentros, jefes por fases, unidades desplegables, talentos por experiencia, mejoras de cartas, forja y cadena de Echo-4. No se reconstruyó el juego desde cero ni se cambió a combate de movimiento continuo.

| Área | Cambio implementado | Consecuencia para el jugador |
|---|---|---|
| Confianza | Instantánea de combate, cursor del azar y fase enemiga serializable | Cerrar no reinicia la pelea ni repite ataques |
| Resolución | Fin de combate después de resolver toda la carta | Curaciones y sacrificios siguen funcionando en el golpe final |
| Jefes | Una transición provocada por daño continuo conserva la primera intención de la fase nueva | El jefe ejecuta la secuencia anunciada |
| Builds | Etiquetas comunes y siete resonancias con límites por turno | Las cartas se relacionan por comportamiento |
| Riesgo | Tres niveles acumulativos de contacto voluntario | El poder exige adaptar el orden de acciones |
| Lectura táctica | Previsualización de cartas mediante una copia del motor; pronósticos con apoyos y escudos reactivos | La decisión muestra sus consecuencias antes de ejecutarse |
| Presentación | Puente de expedición, relato de apertura, arte vectorial propio y epílogos de contacto | La identidad conecta inicio, decisiones y final |
| Rejugabilidad | Semillas visibles, coordenadas diarias UTC y bitácora | Se pueden comparar intentos y volver a una ruta |
| Accesibilidad | Navegación de cartas/mapa por teclado, guía, volumen, movimiento y velocidad persistentes | El jugador ajusta el ritmo y la intensidad |
| Estabilidad | Validación de guardados, protección de recompensas/compras, límites de efectos y recuperación ante errores de interfaz | Menos duplicaciones, estados dañados y pantallas en blanco |

## Historia e identidad

La estación transmite desde una tripulación muerta y conoce al operador. Los dispositivos son tecnología físicamente imposible: un archivo vacío que pesa toneladas, drones que respiran al unísono, un disparo que precede al gatillo. Esto mantiene la ciencia ficción en los objetos y introduce horror en las consecuencias.

Los siete fragmentos narrativos de pactos y los cuatro cierres de contacto amplían la historia existente; no sustituyen Echo-4. El epílogo de Echo-4 y el de contacto se muestran juntos. El dispositivo se presenta como una ayuda que aprende a reconocer al jugador. La exposición máxima hace que los jefes recuperen camuflaje al cambiar de fase: el reconocimiento tiene un efecto verificable.

Siguiente mejora de mayor valor narrativo: personajes que reaccionen a un dispositivo concreto. Por ejemplo, el médico detecta un segundo pulso tras instalar el condensador; un bot de mantenimiento interrumpe su ataque ante el coro. Es preferible cerrar tres pequeñas cadenas con consecuencias antes de añadir decenas de eventos independientes. **Esto queda como siguiente iteración, no está implementado.**

## Mecánicas y builds

Las reglas tienen evento, etiqueta opcional, condición de estado, límite por turno y lista de efectos. Comparten vocabulario con el visor de mazo y las recomendaciones de recompensas. Los efectos activados no vuelven a generar eventos de carta jugada. Cada regla consume su presupuesto antes de ejecutar sus efectos; los límites y contadores sobreviven al guardado.

| Resonancia | Forma de jugar que favorece |
|---|---|
| Lente de repetición | Ordenar dos ataques y gastar el eco en un objetivo relevante |
| Intercambiador de ceniza | Marcar con quemadura y después convertir una defensa en presión de área |
| Bus del coro | Solapar drones, prolongar su servicio y preparar energía del turno siguiente |
| Condensador hemático | Pagar salud para sostener una secuencia de robo y energía; el coste letal sigue siendo letal |
| Relé de extinción | Concentrar corrosión, eliminar al portador y propagarla a los supervivientes |
| Prisma de interferencia | Preparar EMP y usar protocolos para un estallido perforante de área |
| Archivo ausente | Purgar una carta útil para cargar el siguiente ataque; el malware no alimenta este circuito |

No todo dispositivo encaja con todo mazo. La oferta muestra cuántas cartas conectan, pero no asegura que exista una combinación completa. «Escudo» sin una fuente de quemadura no basta para el intercambiador. El contador de afinidad es una ayuda de lectura, no una recomendación matemática de compra.

El contacto I añade un camuflaje al primer enemigo; II introduce malware térmico en el descarte cada tercer turno; III devuelve camuflaje al jefe al cambiar de fase. Hay respuestas concretas: impactos pequeños para abrir cobertura, daño continuo, gestión del descarte y reserva de energía para purgar. Las amenazas se muestran antes de aceptar y pueden consultarse en combate.

## Dificultad y simulaciones

La matriz final contiene 1.200 incursiones: cuatro clases, tres hostilidades (0, 2, 5), dos rutas y 25 semillas por combinación, repetidas con y sin pactos. Las repeticiones posteriores a los ajustes verificaron la misma matriz. No representan 2.400 semillas distintas.

Resultados globales: **222/600 victorias sin pactos (37,0%)**, frente a **208/600 aceptando pactos (34,7%)**. No hubo combates censurados por alcanzar el límite de 60 rondas. Los intervalos de confianza globales se solapan; no corresponde concluir que todos los pactos estén débiles ni que el balance esté terminado.

Las celdas individuales tienen sólo 25 partidas y, por tanto, mucha incertidumbre. Además, el bot acepta siempre una oferta y no adapta toda su política de recompensas al nuevo dispositivo. La comparación es una prueba de estabilidad y una primera señal de costes, no un ensayo con expertos humanos.

Hallazgos útiles para Antigravity:

1. Exo mantiene rutas iniciales resistentes; puede servir como operador sugerido para aprender, sin bloquear los demás.
2. Barrer todas las salas es muy peligroso en hostilidad 5. Conviene enseñar mejor cuándo retirarse de una planta, antes de reducir daños globales.
3. El Acechador cambia mucho según la ruta: la economía y la adquisición de talentos importan tanto como el daño de las cartas.
4. El bot acumula muchos créditos en algunas rutas. Debe mejorarse su política de compras antes de usar esas partidas para decidir nerfs de la economía.
5. La siguiente prueba debe comparar rechazo selectivo de pactos con aceptación por compatibilidad completa, además de pruebas humanas. No aumentar todos los dispositivos sólo para elevar el porcentaje global.

Los datos y sus intervalos por celda están en `BALANCE-2.0.md` y en los JSON de simulación adjuntos al repositorio.

## Diseño visual y sensaciones

Se reemplazó la pantalla inicial por un puente de expedición con una anomalía protagonista y un dossier de operador. Se adoptaron carbón, acero, hueso, señal verdosa, ámbar y violeta; las fuentes son locales. El arte vectorial original cubre todas las rutas de ilustración sin solicitudes a archivos ausentes. Se mantienen los antiguos JPG en el repositorio para recuperación, aunque la interfaz usa el nuevo lenguaje visual.

Se ampliaron retratos enemigos, se redujo el protagonismo del fondo y se acotó el alto de las ilustraciones de cartas para que sus reglas conserven espacio. Las cartas pueden crecer en altura si su texto lo requiere. La previsualización muestra energía, salud, escudo, daño por objetivo, bajas y posibles costes letales. El botón de ejecución recibe el foco al seleccionarla.

El audio mantiene señales procedurales distintas para ataques, escudo, evasión, despliegues y estados; ahora pasa por un control de volumen. Las partículas quedan limitadas a 512, los textos a 40 y los haces a 24. El bucle de dibujo se detiene cuando no quedan efectos y se limpia al desmontar combate. No se afirma una tasa de fotogramas medida en dispositivos de gama baja.

**Límite artístico:** este pase usa seis familias de siluetas vectoriales y variaciones semánticas. No equivale a un catálogo de 104 ilustraciones pintadas o pixel art de autor. El próximo gasto artístico debería concentrarse en cuatro operadores, tres jefes y unas doce cartas emblemáticas; expandir después de validar la dirección con jugadores.

## Calidad técnica y validación

- TypeScript y build de producción.
- 326 aserciones de regresión del motor existente.
- 29 escenarios nuevos de motor, guardado, azar, sinergias, pronósticos, consejos de build y rendimiento acotado.
- 7 regresiones del controlador: pactos, rechazo, recarga en descanso, recompensa doble, compras y guardados dañados.
- 40 validaciones de catálogo.
- 1.200 incursiones de la matriz final, sin censura por duración.
- Inspección visual en navegador de escritorio y a 390 × 844; selección de objetivos, previsualización, ejecución, victoria, recompensa, evento Echo-4, pacto y recarga durante combate. La recarga conservó objetivo, estados, mano y energía. Volumen, movimiento y velocidad conservaron sus valores tras recargar. La pantalla inicial de producción cargó sin errores de consola ni imágenes fallidas.

Los guardados v2 antiguos sin instantánea todavía reinician el encuentro al continuar; no existe información suficiente para reconstruir un turno que nunca guardaron. Los nuevos conservan el estado completo. Los guardados inválidos se rechazan con un aviso y no se borran automáticamente. El arnés del controlador es determinista y no reproduce la concurrencia de React: las pruebas visuales lo complementan.

## Orden recomendado para la próxima iteración

El [encargo para Antigravity](ANTIGRAVITY-NEXT.md) convierte este feedback en tareas con criterios de aceptación. Incluye una observación de la partida real: en la semilla 4242, el primer pacto puede ofrecer dos dispositivos cuyos requisitos el mazo aún no cumple. Ya se corrigió la explicación de compatibilidad; mejorar la composición de las ofertas queda como experimento de diseño.

1. **Playtest de comprensión:** observar a cinco jugadores sin explicar el sistema. ¿Predicen el próximo ataque? ¿Entienden el coste del primer pacto? ¿Pueden expresar por qué una recompensa ayuda a su mazo?
2. **Balance por construcción:** añadir una política de bot que compre y escoja cartas alrededor del dispositivo adquirido. Medir activaciones útiles, cartas muertas y frecuencia de rechazo, además de victorias.
3. **Identidad de enemigos:** invertir en siluetas y presentación de los apoyos; deben reconocerse antes de leer el nombre. Mantener las fases y sus intenciones como parte central de la dificultad.
4. **Narrativa reactiva:** tres cadenas breves que reconozcan dispositivos concretos y sus costes. Evitar más prólogos sin consecuencias.
5. **Arte y sonido final:** completar un pequeño conjunto emblemático y probarlo en la interfaz real. Añadir paisajes sonoros por sector después de comprobar que no fatigan.
6. **Portabilidad:** probar pausas, pestañas en segundo plano, guardado sin espacio y gestos en Safari/iOS y Android reales. Todavía no hay certificación móvil ni sincronización entre dispositivos.

La base ahora permite iterar sobre decisiones y experiencia con menos ruido técnico. El paso pendiente hacia calidad comercial es validarla con jugadores y elevar el arte específico; no necesita multiplicar el catálogo ni añadir servicios remotos.
