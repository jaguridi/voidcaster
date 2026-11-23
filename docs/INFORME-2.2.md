# Voidcaster 2.2 — identidad visual, ritmo táctico, sonido ambiental y cadenas reactivas

Revisión integral de jugabilidad y presentación sobre `feat/voidcaster-2-0`, manteniendo ciencia ficción con horror cósmico, partidas con semilla determinista y compatibilidad de guardados v2.

## Diagnóstico inicial (qué fallaba en 2.1)

1. **Arte homogéneo y fondos ocultos:** `signalArt.ts` reutilizaba 6 siluetas genéricas para las 104 cartas, 4 operadores y escenas, asignando iconos incompatibles (por ejemplo, el mismo escudo en `Evasión Táctica` e `Inyección de Estimulante`). Además, `SectorBackdrop.tsx` ocultaba los tres entornos procedurales existentes (Reactor, Sub-Nivel de Neón y Singularidad Dyson) detrás de una imagen SVG genérica al 20% de opacidad.
2. **Fricción y solapamientos de interfaz:** en `1280×800`, el botón principal «Iniciar descenso» quedaba debajo del pliegue; el botón fijo `Ajustes` tapaba el texto de la carta derecha en combate (escritorio y móvil); la mano de 5 cartas desbordaba en escritorio; armar una carta empujaba a los enemigos fuera de pantalla; los botones superiores en móvil medían ~24 px; y `VictoryModal` anunciaba `+4%` por nivel de alerta cuando el motor aplica `+3%` (`ALERT_PERCENT_PER_LEVEL`).
3. **Ritmo en combate:** jugar cada carta exigía dos clics en zonas distantes sin atajos de teclado ni números dinámicos en la mano tras aplicar Vulnerable o Sobrecarga.
4. **Ambiente sonoro incompleto:** `startAmbientDrone` usaba un único seno de 55 Hz con un LFO mal conectado que nunca se limpiaba al detenerse, y no distinguía sectores ni exposición.
5. **Consecuencias narrativas de pactos:** aceptar dispositivos del Vacío modificaba el combate y una frase del epílogo, pero ningún encuentro de sector reaccionaba al hardware instalado (pendiente desde `INFORME-2.1.md`).

## Mejoras implementadas

### 1. Dirección artística y escenarios
- **Motor vectorial por arquetipo (`src/art/signalArt.ts` y `src/art/enemyIllustrations.ts`):** ilustraciones locales deterministas con iluminación radial, degradados metálicos y siluetas reconocibles sin depender del color:
  - Escena de portada con la singularidad, disco de acreción doble y silueta del carguero Tártaro con baliza de socorro.
  - 4 retratos dedicados para los operadores (`Cyber-Operativo`, `Exo-Dreadnought`, `Nano-Mancer`, `Acechador del Vacío`).
  - Siluetas diferenciadas para los 3 jefes (`NEXUS-9`, `Malakor`, `Núcleo de la Singularidad`), élites y todos los roles tácticos (médico, torreta, mecha pesado, asesino/sigilo, controlador, enjambre, dron de patrulla y asaltante).
  - 14 arquetipos visuales de cartas emparejados automáticamente con las propiedades reales de `CARD_DATABASE` (perforante, ráfaga, área, escudo, camuflaje, curación/estimulante, quemadura/plasma, corrosión, EMP, desplegable, sifón/sacrificio, protocolo, malware y balístico).
  - Retratos holográficos propios para NPCs y escenas panorámicas para eventos y jefes.
- **Fondos por sector (`src/components/common/SectorBackdrop.tsx`):** se restauraron los tres entornos diferenciados por sector con viñeta de contraste y un tinte violeta progresivo vinculado a `voidExposure`.

### 2. Interfaz, accesibilidad y ergonomía táctica
- **Portada sobre el pliegue (`src/signal.css`, `ClassSelectModal.tsx`):** reajuste de ritmo vertical para mostrar relato, ficha de operador, selector de hostilidad, semilla e «Iniciar descenso» visibles a `1280×800`, con `Ajustes` acoplado en la cabecera.
- **Sin solapamientos de `Ajustes` (`App.tsx`, `Settings.tsx`, `CombatScreen.tsx`, `SectorMapView.tsx`):** acceso integrado en la barra superior de portada, mapa y combate; el disparador flotante queda solo como respaldo en pantallas secundarias.
- **Mano y previsualización en vivo (`HandView.tsx`, `CardView.tsx`, `CombatScreen.tsx`):**
  - Previsualización pura en vivo mediante `CombatEngine.previewCard()` para mostrar daño efectivo en verde/rojo según Vulnerable/Sobrecarga/Debilidad, distintivo `ECO` cuando una carta dispara una resonancia del Vacío y alerta `LETAL` en sacrificios mortales.
  - Barra compacta `.action-preview` que mantiene visibles a los enemigos al armar una carta.
  - **Doble clic / segundo clic sobre carta armada** para ejecutar sin desplazar el puntero (los sacrificios letales siguen exigiendo confirmación explícita).
  - Opción persistente **Ejecución rápida** en Ajustes (previsualización al pasar el cursor y ejecución en un clic en cartas no letales).
  - Atajos de teclado en combate: `1–9` carta, `Enter` confirmar, `Esc` cancelar/cerrar, `Q` cambiar objetivo, `W` arma, `E` fin de turno.
- **Telemetría de jugador (`PlayerRig.tsx`):** indicador de amenaza entrante neta (`-X` o `Cubierto`), nombre completo y daño del arma en escritorio, etiqueta compacta de daño en móvil (`7D`), más animaciones acotadas de retroceso por impacto y destello de escudo (respetando movimiento reducido).
- **Accesibilidad y correcciones:** `role="dialog"` + `aria-modal` + cierre con `Esc` en `DeckInspectorModal`, `StoryEventModal` (con scroll interno `max-h-[92vh]`) y registro de combate; `VictoryModal` corregido para usar `ALERT_PERCENT_PER_LEVEL` (3%).

### 3. Audio adaptativo y respuesta de resonancias
- **Paisaje sonoro por sector (`src/audio/SoundFX.ts`, `GameContext.tsx`):** síntesis procedural diferenciada para Sector 1 (casco hueco), Sector 2 (sub-zumbido industrial) y Sector 3 (acorde gravitacional disonante), con modulación respiratoria suave, desplazamiento armónico según exposición al Vacío, corrección de la fuga de nodos LFO y pausa automática al ocultar la pestaña.
- **Señal de resonancia:** aviso visual efímero + timbre armónico `SoundFX.resonanceTrigger()` cada vez que se activa un dispositivo de pacto en combate.

### 4. Tres cadenas narrativas reactivas de pactos
- Nuevos eventos de cadena en `src/data/events.ts` y `src/data/story.ts`:
  1. `PACT_HEARTBEAT` (**Doble Pulso en Telemetría** — reacciona a `RED_CAPACITOR`): MED-404 detecta un segundo latido; permite sincronizar el condensador (`capacitorCalibrated`) u obtener curación/créditos con costes visibles.
  2. `PACT_CHOIR` (**Respiración en el Taller** — reacciona a `CHOIR_BUS`): drones de mantenimiento acompasan su ventilación al Bus del coro; permite acoplar drones (`choirHarmonized`) o cortar la emisión.
  3. `PACT_ARCHIVE` (**Manifiesto de Seis Toneladas** — reacciona a `NULL_ARCHIVE`): terminal aduanera muestra tu defunción junto a un archivo vacío de seis toneladas; permite sobrescribir el manifiesto (`archiveRewritten`) o borrar la terminal.
- **Prioridad, determinismo y compatibilidad:** Echo-4 conserva prioridad en sectores 2–3 cuando ambas cadenas coinciden; no se altera el flujo de RNG de `generateFloorChoices`; cada desenlace marca su flag `*Seen` evitando repeticiones; las consecuencias se reflejan en el epílogo de `VictoryModal` (`getPactChronicle`); las partidas guardadas anteriores a 2.2 rellenan automáticamente los flags de dispositivos poseídos al reanudar.

## Verificación

- `npm test`: `tsc --noEmit`, 40 validaciones de contenido, 326 pruebas de motor, 35 pruebas de Voidcaster 2.x (incluyendo cadenas reactivas, epílogos y variedad de arte) y 8 pruebas del controlador.
- `npm run build`: compilación de producción sin errores.
- Simulación reproducible (`npm run sim -- --runs 5 --seed 20260905 --corruption 0 --policy prudent --pacts --build-aware`): autocomprobación determinista (`0b8e6e2b`) y 0 partidas censuradas.
- Inspección visual en navegador real a `1280×800` y `390×844`: portada, ajustes, mapa de sector, combate normal, carta armada, ejecución con segundo clic, actualización dinámica de daño tras Vulnerable, visor de mazo y vista móvil.

## Límites conocidos

- Las ilustraciones siguen siendo vectoriales procedurales locales; sustituir piezas clave por arte pintado o pixel art de autor sigue siendo posible añadiendo archivos en `artPaths.ts`.
- El audio requiere interacción previa del usuario por política de reproducción de navegadores y no sustituye ninguna señal visual.
- Las pruebas en dispositivos físicos iOS/Android reales siguen pendientes fuera de emulación de ancho.
