# Voidcaster 2.1 — decisiones informadas y enemigos legibles

Continuación de la iteración 2.0, manteniendo ciencia ficción con horror cósmico. Este pase aborda las ofertas de pactos, el análisis de builds, la experimentación de balance y la lectura de enemigos. No aumenta el catálogo de cartas.

## Cambios implementados

**Pactos adaptados al equipo.** Si hay un dispositivo no poseído cuyos requisitos estén presentes, la primera opción procede de ese grupo. La segunda prioriza una especialización futura; si todas tienen sus piezas, ofrece otra compatible. Cuando ninguna es compatible se conserva una oferta explícitamente incompleta, sin inventar una garantía. Rechazar sigue siendo gratuito.

El análisis separa activadores de beneficios secundarios. Una espada de plasma cuenta como fuente de Quemadura y un dron incendiario también. Amplificar Quemadura o propagar Corrosión no cuenta como crear el estado inicial. Lente exige dos cartas de ataque; usar el arma no sustituye a una de ellas. La interfaz explica que las piezas presentes no garantizan energía, robo u orden adecuados.

La primera oferta visible se guarda en los flags `pactOffersSectorN`. Recargar, conseguir cartas o cambiar de arma no la vuelve a sortear. El controlador valida la elección contra esos IDs. Una partida antigua que todavía no haya guardado su oferta adopta la nueva selección cuando la ve por primera vez; los pactos ya aceptados se conservan.

**Lectura de las acciones.** La previsualización muestra qué resonancia se activará realmente. Considera el estado después de resolver la carta: un protocolo que consuma el último EMP con su daño puede dejar al Prisma sin requisito. El bot también usa esa verificación; la presencia del estado antes de jugar ya no basta.

**Enemigos y jefes.** Los roles permanecen visibles en la fila compacta. «Analizar patrones y fases» permite consultar intenciones, apoyos, refuerzos y próximas transiciones con sus umbrales, apertura y recursos de entrada. Es una consulta persistente, independiente de la breve introducción del jefe. Hay geometrías propias para NEXUS, Malakor y la Singularidad, además de siluetas de médico, blindado y controlador.

**Corrección del arte.** La revisión real encontró imágenes cargadas con ancho natural válido que seguían ocultas como sondas de un píxel. Un efecto de montaje podía borrar el resultado de `onLoad`. El componente ahora conserva la carga correcta y comprueba imágenes ya completas. Se verificó después de recargar con caché: cartas y retratos ocupan sus marcos reales.

## Balance: qué mejoró y qué todavía no

La batería final tiene 3.000 partidas en cinco condiciones comparables. En las 560 partidas que alcanzaron el primer pacto, las ofertas sin piezas compatibles pasaron de **173/560 (30,9%) a 0/560**. Esto demuestra una mejora de la calidad estructural de la oferta dentro de esta batería.

| Condición | Victorias |
|---|---:|
| Sin pactos, bot anterior | 222/600 · 37,0% |
| Ofertas anteriores, bot anterior | 208/600 · 34,7% |
| Ofertas adaptadas, bot anterior | 198/600 · 33,0% |
| Ofertas adaptadas, bot de builds | 203/600 · 33,8% |
| Sin pactos, bot de builds | 223/600 · 37,2% |

**No hay una mejora demostrada de la tasa de victoria.** El cambio reduce ofertas inertes y permite decidir con información más precisa. La nueva política rechaza pactos sin requisitos o con HP bajo, compra fuentes relevantes, valora armas por su función y elimina cartas débiles. Sigue siendo una heurística con limitaciones; los resultados no justifican subir todos los poderes o bajar todos los costes.

Los diagnósticos registran activaciones, daño directo, escudo generado, energía, cartas robadas y prolongación de drones. No atribuyen el daño posterior de estados o drones al dispositivo ni confunden escudo generado con daño evitado. El informe [PACT-EXPERIMENT-2.1.md](PACT-EXPERIMENT-2.1.md) y su JSON conservan el desglose y los límites.

## Verificación

- Compilación TypeScript y producción.
- 326 regresiones existentes, 33 escenarios de 2.0/2.1 y 8 pruebas del controlador.
- 40 validaciones de catálogo.
- 10.000 combinaciones de clase inicial y semilla comprobando ofertas, además de las 3.000 partidas completas; ninguna partida alcanzó el límite de rondas.
- Partida real con semilla 4242: victoria, recompensa Carga Conmocionante, alojamiento de Echo-4 y primer pacto. Ahora muestra Lente de repetición y Archivo ausente, distinguiendo las piezas presentes de las ausentes.
- Oferta conservada al recargar y Lente comprobada en el siguiente encuentro: la previsualización anunció su activación y 9 de daño a HP más 4 de escudo perdido; la ejecución dejó al cíborg de 60 en 51 HP, sin escudo.
- Inspección de combate y pactos a 390 × 844, consulta táctica de escritorio y galería de los seis retratos. Corrección de imágenes contrastada con DOM y captura visual.

## Siguiente prioridad

1. Medir cada dispositivo con mazos y momentos de adquisición controlados. El contacto afecta a toda la incursión; una recompensa que llega tarde no tiene el mismo tiempo para compensarlo. Las tasas de runs que poseen un dispositivo están sesgadas por supervivencia y elección.
2. Probar el valor del primer pacto con jugadores: ¿se entiende?, ¿se activa pronto?, ¿se percibe el coste?, ¿rechazar resulta razonable? La mejora estructural todavía necesita validación de experiencia.
3. Añadir las tres cadenas narrativas reactivas propuestas: médico/condensador, mantenimiento/coro y registro/archivo. Este pase no las implementa.
4. Elevar el acabado de las ilustraciones emblemáticas y el ambiente sonoro. Las siluetas vectoriales aportan reconocimiento, pero todavía no equivalen a un catálogo artístico final. Las pruebas en dispositivos móviles reales siguen pendientes.
