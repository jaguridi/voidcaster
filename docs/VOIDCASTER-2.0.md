# Voidcaster 2.0 — expedición al horror cósmico

## Dirección

Se conserva el combate de cartas, la energía por afinidad, cuatro clases, tres sectores, talentos, forja y la cadena Echo-4. No se convierte el juego en un arena shooter. La fantasía es un operador que transforma tecnología recuperada mediante una inteligencia que empieza a reconocerlo.

Auditoría inicial: motor sólido con 326 pruebas; encuentros múltiples y jefes por fases ya funcionan. Los principales problemas son guardado que reinicia el combate, pocas conexiones visibles entre sistemas, costes de corrupción principalmente numéricos, ilustraciones ausentes y jerarquía visual demasiado uniforme.

## Plan visual

Paleta: carbón `#080d12`, acero `#14232a`, hueso `#e6e2d5`, señal `#88c7ba`, ámbar `#e5ad66`, anomalía `#b09bda`. Color saturado reservado para amenazas y decisiones. Tipografía de lectura: Segoe UI; títulos: Georgia con espaciado controlado; telemetría: Consolas. Arte vectorial original, con siluetas geométricas y diagramas de instrumental; sin depender de solicitudes fallidas a imágenes inexistentes.

```
ESCRITORIO                         MÓVIL
nombre / sector / ajustes          nombre / ajustes
--------------------------        anomalía y contexto
anomalía  | objetivo / equipo      objetivo / equipo
          | decisión principal    decisión principal
--------------------------        métricas secundarias
telemetría secundaria             navegación
```

Un elemento protagonista por pantalla; información táctica antes que decoración. Foco de teclado visible, objetivos táctiles amplios, movimiento reducido y control de audio. Los poderes prohibidos se explican con desencadenante, efecto, límite y consecuencia.

## Orden de implementación

1. Guardado exacto, cancelación de temporizadores y resolución atómica de acciones.
2. Etiquetas, resonancias y pactos voluntarios con amenazas anunciadas.
3. Puente visual, lectura de builds, accesibilidad y feedback de combate.
4. Regresiones, simulaciones reproducibles, inspección de navegador y documentación de límites.

## Arquitectura y extensión

Los cuatro hitos están implementados. `CombatEngine` resuelve combate; `GameContext` controla navegación, recursos, recompensas y persistencia. El contenido reside en `src/data`; React presenta el estado. Los cambios no requieren un servidor.

- **Carta:** añadir una plantilla tipada en `cards.ts`, efectos compatibles con el motor, coste, objetivo y texto concordantes. Las etiquetas de `resonances.ts` se derivan de su comportamiento. Validar contenido y probar interacciones nuevas.
- **Enemigo:** añadir estadísticas e intenciones en `enemies.ts`; incluirlo en composiciones de `encounters.ts`. Un comportamiento nuevo requiere resolución, pronóstico y prueba propios. Las fases de jefe deben conservar su intención inicial incluso al cruzarse por daño continuo.
- **Resonancia:** añadir contenido y reglas en `resonances.ts`. Cada regla declara evento, condición, efectos y límite por turno. El presupuesto se consume antes de los efectos; una activación no vuelve a emitir carta jugada. Probar límites, muerte, guardado y combinaciones.
- **Encuentro/evento:** usar los esquemas existentes de `game.ts` y las tablas de encuentros/eventos; declarar requisitos y costes en datos. El controlador valida la opción contra el contenido autorizado, no contra un objeto aportado por la interfaz.
- **Arte:** `signalArt.ts` genera SVG originales a partir del identificador y familia; `artPaths.ts` conserva la interfaz de candidatos para añadir ilustraciones individuales después. No se incorporaron assets externos sujetos a nuevas licencias. El archivo histórico de arte se conserva como referencia, no como inventario de nuevas ilustraciones terminadas.

## Persistencia y reglas temporales

Se conserva la clave de guardado v2. La extensión `combatSnapshot` contiene cursor del azar, pilas, enemigos, contadores de resonancias y fase pendiente. Un v2 antiguo sin esa extensión reinicia su encuentro una vez. Una instantánea inválida muestra aviso y conserva el texto original; iniciar deliberadamente una partida nueva puede sustituirla.

El motor anterior cancela sus temporizadores al descartarse. Una fase enemiga guarda qué actor sigue y reanuda sin repetir ataques. Los recién invocados actúan en la ronda siguiente. Las compras y premios se validan antes de actualizar recursos; refs y estadísticas se actualizan antes del guardado.

La previsualización de carta usa una copia independiente del motor. El pronóstico enemigo recorre las intenciones en orden y refleja apoyos y escudos reactivos bajo el estado actual; no representa todos los efectos futuros de terminar turno, como malware retenido, daño continuo del jugador o conversión de energía restante. No debe presentarse como garantía de HP final de la ronda.

El contacto con el Vacío tiene tres niveles: camuflaje adicional inicial, malware cada tres turnos y camuflaje al cambiar de fase de jefe. Es independiente de la hostilidad inicial. Una oferta por sector permite escoger un dispositivo no poseído o rechazar ambos; el precio es visible antes de instalar.

## Evidencia y límites

Consultar `INFORME-2.0.md` y `BALANCE-2.0.md` para resultados, limitaciones del bot y prioridades. El arte utiliza seis familias de siluetas, no ilustraciones exclusivas para las 104 cartas. El límite de efectos y las pruebas de estrés no sustituyen mediciones de FPS en hardware modesto. Las pruebas del controlador usan hooks simulados y se complementan con navegación real.
