# Encargo para Antigravity — siguiente iteración de Voidcaster

**Actualización 2.1:** la primera implementación de los puntos 1 y 2, la lectura de roles/fases y seis retratos ya están realizadas. Lee [INFORME-2.1.md](INFORME-2.1.md) y [PACT-EXPERIMENT-2.1.md](PACT-EXPERIMENT-2.1.md) antes de trabajar. Las ofertas inertes iniciales se redujeron en la batería, pero no mejoró la tasa de victoria; el siguiente experimento debe aislar dispositivo y momento de adquisición. Las cadenas narrativas siguen pendientes. El caso 4242 descrito abajo es la reproducción histórica corregida, no un fallo todavía abierto.

Mantén **ciencia ficción con horror cósmico** y el combate táctico de cartas. Trabaja sobre `feat/voidcaster-2-0`. Lee primero `AGENTS.md`, `VOIDCASTER-2.0.md`, `INFORME-2.0.md` y `BALANCE-2.0.md`. Verifica el estado de Git antes de modificar. La iteración anterior ya implementó guardado de combate, siete resonancias, pactos, previsualización, nuevas pantallas y ajustes; parte de esa base.

## Diagnóstico que debe guiar el trabajo

La base técnica está más preparada para iterar, pero la calidad comercial sigue dependiendo de que el jugador reconozca una build, perciba enemigos distintos y quiera repetir. No añadas cartas para esconder decisiones débiles. Las 1.200 simulaciones son una referencia reproducible, no evidencia de diversión ni una tasa esperada para humanos.

### 1. Calidad de las ofertas del primer pacto

**Observación reproducible:** Cyber-Operativo, hostilidad 0, semilla 4242; completar Patrulla de Perímetro, elegir Carga Conmocionante y alojar a Echo-4 en planta 2. En planta 3 aparecen Archivo ausente y Prisma de interferencia. El mazo no tiene Purga ni fuentes de EMP. La interfaz ya lo explica correctamente, pero ambos premios exigen conseguir otra pieza antes de aportar su efecto.

**Trabajo:** medir cuántas primeras ofertas carecen de activación inmediata. Probar una selección determinista que reserve una opción operativa y otra de especialización futura; comparar contra las ofertas actuales. Considerar armas, talentos y drones como fuentes, no solo etiquetas de cartas. Mantener la opción de rechazar y no eliminar todas las decisiones arriesgadas.

**Aceptación:** ofertas reproducibles tras recargar; no se repiten implantes poseídos; se distingue activador de beneficio; un mazo compatible puede demostrar la interacción en un escenario de prueba. Medir si la selección reduce ofertas inertes sin convertir la aceptación en automática.

### 2. Balance por build y economía

**Observación:** victorias sin/con pactos: 37,0%/34,7%. Hostilidad 0: 65,5%/62,0%; hostilidad 5: 8,0%/7,0%. El bot acepta pactos por coincidencia amplia de etiquetas, no por un plan de activación. En varias celdas conserva cientos de créditos.

**Trabajo:** añadir políticas que prioricen activadores, fuentes de estados, eliminación de cartas débiles y compras coherentes. Registrar dispositivo, activaciones útiles, energía producida, daño evitado, cartas sin jugar y motivo de rechazo. Comparar cada dispositivo contra las mismas semillas y clases. Ajustar una variable por experimento.

**Aceptación:** informe por dispositivo y dificultad; límite de rondas y partidas censuradas explícitos; reproducibilidad; ningún bucle ilimitado. No subir todos los poderes ni bajar todos los precios a partir de la media agregada.

### 3. Identidad de enemigos y jefes

**Observación:** los roles y fases existen, pero seis familias de siluetas no bastan para reconocer todo el catálogo. Un apoyo que potencia al siguiente atacante cambia mucho el peligro; el pronóstico ya resuelve ese orden.

**Trabajo:** priorizar arte y señales para apoyo, atacante pesado, invocador y los tres jefes. Dar a cada jefe una presentación del siguiente problema táctico: qué va a ocurrir, qué puede responder el jugador y qué cambia de fase. Reutilizar sus mecánicas existentes antes de inventar otras.

**Aceptación:** se identifica el rol sin depender del color; intención y resolución coinciden; la transición por daño continuo conserva la apertura de fase; presentación legible en 390 px; el movimiento reducido conserva toda la información necesaria.

### 4. Historia con consecuencias concretas

**Trabajo:** crear tres cadenas breves que reaccionen a dispositivos, sin sustituir Echo-4. Propuestas: un médico detecta el pulso del condensador; mantenimiento reconoce el coro; el archivo ausente altera un registro de identidad. Cada cadena debe tener planteamiento, elección con coste visible y una consecuencia posterior comprobable.

**Aceptación:** no repetir el mismo evento dentro del sector; flags persistentes; variación posterior observable y reflejada en el cierre. La narración describe tecnología y anomalías físicas, evitando convertir las clases en magos de fantasía medieval.

### 5. Ritmo y presentación final

**Trabajo:** observar sesiones antes de añadir más confirmaciones. Comprobar si seleccionar carta y ejecutar se siente claro o repetitivo; si se añade modo rápido, debe ser opcional y conservar una forma de consultar costes y resultados. Producir primero cuatro operadores, tres jefes y doce cartas emblemáticas con una dirección artística consistente. Añadir ambiente sonoro por sector con control de volumen y pausas de silencio.

**Aceptación:** textos completos y controles alcanzables en móvil; acciones por teclado; ningún sonido imprescindible como única señal; recursos locales con procedencia documentada. Validar el arte dentro del combate, no solo como ilustración aislada.

### 6. Prueba humana y portabilidad

Observar al menos cinco jugadores nuevos y dos con experiencia, con consentimiento, sin explicarles cada sistema. Registrar dónde se detienen, qué esperan que haga una carta, si entienden el primer pacto y si pueden explicar su muerte. Probar Android y Safari/iOS reales, pausa en segundo plano y almacenamiento lleno. No afirmar compatibilidad móvil completa usando solo emulación de anchura.

## Entrega esperada

Implementa primero la mejora de mayor impacto que confirme la evidencia. Conserva commits por hito. Ejecuta `npm test`, build, escenarios afectados y partidas comparables. Entrega cambios realizados, resultados, límites y siguiente prioridad; diferencia claramente implementación, hipótesis y propuesta. Mantén los diagnósticos fuera de la interfaz normal y no añadas backend ni publicación remota.
