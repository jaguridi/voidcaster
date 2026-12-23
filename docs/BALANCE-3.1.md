# Balance 3.1: todos los mazos pueden ganar y cada nivel cuesta más

Objetivo: que se pueda ganar con mazos distintos, que no sea demasiado fácil y que la dificultad crezca de forma continua.

## Resultado

Porcentaje de partidas completas ganadas por mazos construidos con un plan. Dos jugadores simulados, 20 mazos.

| Nivel de dificultad | 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| Jugador medio, antes | 99 % | 92 % | 80 % | 54 % | 65 % | 48 % |
| **Jugador medio, ahora** | **60 %** | **45 %** | **36 %** | **22 %** | **15 %** | **8 %** |
| Jugador experto, antes | 95 % | 92 % | 98 % | 85 % | 93 % | 83 % |
| **Jugador experto, ahora** | **81 %** | **73 %** | **64 %** | **54 %** | **43 %** | **34 %** |

Error aproximado: ±4 puntos (medio, ahora), ±6 (medio, antes), ±8 (experto, ahora), ±13 (experto, antes).

- **Se puede ganar con distintos mazos.** Los 20 han ganado en el nivel 5 con al menos uno de los dos jugadores.
- **Elegir cartas importa.** Antes, cogerlas al azar ganaba casi igual que elegirlas (70 % frente a 73 % de media). Ahora, 18 % frente a 31 %, y 43 % para el mazo equilibrado. No añadir ninguna baja al 13 %.
- **Las clases están cerca.** Medias del jugador medio: Exo 36 %, Nano 34 %, Cyber 28 %, Acechador 26 %. Antes iban de 52 % (Cyber) a 97 % (Nano).

### Dentro de una partida

Combates del jugador medio en el nivel 0: vida perdida y, entre paréntesis, cuántos acaban en derrota.

| Sector | Normales | Élite | Jefe | Jefe, antes |
|---|---|---|---|---|
| 1 | 8 % (0,0 %) | 12 % (1,1 %) | 11 % (2,0 %) | 2 % (0,4 %) |
| 2 | 7 % (1,1 %) | 20 % (1,3 %) | 16 % (9,0 %) | −2 % (0,4 %) |
| 3 | 9 % (4,8 %) | 15 % (6,8 %) | 21 % (12,7 %) | 4 % (0,4 %) |

Antes, los combates normales de los sectores 2 y 3 quitaban un 1 % de vida y el jefe final casi nunca mataba.

### Los 20 mazos

| Clase y mazo | Medio: nivel 0 | nivel 3 | nivel 5 | media | Experto: media |
|---|---|---|---|---|---|
| Cyber-Operativo, equilibrado | 63 % | 37 % | 30 % | **46 %** | 88 % |
| Cyber-Operativo, mazo corto | 33 % | 10 % | 7 % | **16 %** | 67 % |
| Cyber-Operativo, perforante | 43 % | 20 % | 3 % | **24 %** | 71 % |
| Cyber-Operativo, camuflaje | 70 % | 30 % | 17 % | **37 %** | 75 % |
| Cyber-Operativo, ráfagas | 23 % | 7 % | 3 % | **16 %** | 62 % |
| Exo-Dreadnought, equilibrado | 80 % | 47 % | 13 % | **49 %** | 69 % |
| Exo-Dreadnought, mazo corto | 70 % | 20 % | 7 % | **32 %** | 48 % |
| Exo-Dreadnought, quemadura | 67 % | 20 % | 20 % | **39 %** | 48 % |
| Exo-Dreadnought, fortaleza | 70 % | 27 % | 13 % | **37 %** | 58 % |
| Exo-Dreadnought, golpes pesados | 43 % | 13 % | 3 % | **21 %** | 40 % |
| Nano-Mancer, equilibrado | 83 % | 40 % | 10 % | **44 %** | 60 % |
| Nano-Mancer, mazo corto | 47 % | 3 % | 3 % | **18 %** | 42 % |
| Nano-Mancer, corrosión | 70 % | 30 % | 7 % | **36 %** | 58 % |
| Nano-Mancer, drones | 83 % | 30 % | 13 % | **44 %** | 69 % |
| Nano-Mancer, pulso EMP | 63 % | 17 % | 3 % | **30 %** | 54 % |
| Acechador del Vacío, equilibrado | 77 % | 33 % | 3 % | **35 %** | 62 % |
| Acechador del Vacío, mazo corto | 37 % | 0 % | 0 % | **14 %** | 25 % |
| Acechador del Vacío, sifón | 63 % | 13 % | 7 % | **29 %** | 54 % |
| Acechador del Vacío, sacrificio | 53 % | 3 % | 3 % | **21 %** | 50 % |
| Acechador del Vacío, gravedad | 70 % | 30 % | 3 % | **34 %** | 67 % |

«Mazo corto» no pasa de 8 cartas. «Equilibrado» coge lo que mejor funciona en cada momento.

## Qué estaba mal y qué cambió

| Problema medido | Cambio |
|---|---|
| Las mejoras sumaban +3 fijo. Una carta inicial mejorada superaba a las raras. | Suman 2 de daño y 2 de escudo por punto de energía. Las de varios impactos reparten el daño. Curación +1. |
| Quemadura, Corrosión y Regeneración perdían 1 por turno y se acumulaban sin límite (39 por turno contra un jefe). | Pierden la mitad, redondeando hacia abajo y como mínimo 1. Las cartas que las aplican empiezan más alto. |
| Las cartas raras y caras rendían menos por energía que las comunes. | 54 cartas revisadas (tabla al final). |
| Los sectores 2 y 3 no hacían daño. | Enemigos normales: +44 % de vida y +58 % de ataque en el sector 2; +68 % y +66 % en el 3. Jefes: +25 %, +35 % y +45 % de vida. |
| Sobraban unos 950 créditos y se compraban casi todos los implantes. | Implantes un 40–55 % más caros; 30 % menos de créditos en el sector 2 y 50 % menos en el 3. |
| El nivel 4 era más fácil que el 3. | Tabla de dificultad nueva. |
| El malware del nivel 2 bajaba la victoria 35 puntos por sí solo. | Llega en el nivel 3 y quita 1 de vida, no 2. |

Vida inicial: Cyber 70 → 75, Exo 82 → 90. Nano (80) y Acechador (70) no cambian.

### Niveles de dificultad

| Nivel | Daño enemigo | Qué añade |
|---|---|---|
| 1 | +9 % | |
| 2 | +15 % | Tercer combate en la planta 1 de cada sector |
| 3 | +17 % | Malware en el mazo inicial y precios +30 % |
| 4 | +20 % | Élites con +20 % de vida; el resto, +5 % |
| 5 | +25 % | Resto con +8 % de vida, élites con Sobrecarga y jefe final reforzado |

Los números viven en `src/data/corruption.ts`. El motor y los textos leen la misma tabla, y una prueba falla si un nivel no supera al anterior.

## Cómo se midió

- **Jugador medio:** reglas fijas, sin planificar el turno. Elige cartas probándolas en combates de práctica.
- **Jugador experto:** prueba turnos enteros en copias del combate y se queda con el mejor. No ve la siguiente carta.
- **Controles:** cartas al azar y mazo sin cartas nuevas.
- Las semillas finales no se usaron para ajustar. La misma semilla da el mismo resultado.

```sh
node scripts/deck-matrix.cjs --bot casual --draft trial --runs 30 --seed 90000
node scripts/deck-matrix.cjs --bot expert --runs 8 --seed 90000
```

Resultados de estas 10.248 partidas, por clase, mazo y nivel: `docs/balance-3.1-resultados.csv`.

**Error corregido en el simulador.** El bot terminaba el turno al jugar una carta que roba otra. Hacía parecer más difícil el juego, sobre todo con el Nano-Mancer. Las cifras de informes anteriores llevan ese error; el «antes» de este documento se volvió a medir sin él, sobre una copia de la versión 3.0.

## Límites

- Son bots, no personas. Sirven para comparar mazos, niveles y versiones; el porcentaje de una persona será otro.
- Los mazos más flojos son los cortos de Cyber, Nano y Acechador, «ráfagas», «golpes pesados» y «sacrificio»: entre el 14 % y el 21 % de media con el jugador medio.
- Al experto le importa menos qué cartas coge: 58 % con plan y 54 % al azar, dentro del margen de error.
- El Cyber-Operativo es el mejor en manos expertas (72 % de media; 78 % en el nivel 5).
- Con todas las mejoras del Laboratorio, el jugador medio pasa a 82 / 80 / 68 / 59 / 43 / 40 %. Es la progresión permanente: invita a subir de nivel.
- Aún se termina con unos 420 créditos sin gastar y 8 implantes de 10.

## Guardados

Los guardados anteriores se cargan. Las cartas ya obtenidas conservan sus valores antiguos hasta terminar esa partida; los combates nuevos usan los enemigos nuevos.

## Cartas revisadas

| Carta | Antes | Ahora |
|---|---|---|
| Andanada en Tándem | Inflige 6 de daño. Combo: si ya jugaste otra carta este turno, +5 de daño por impacto. | Inflige 7 de daño. Combo: si ya jugaste otra carta este turno, +5 de daño por impacto. |
| Aplastamiento Gravitatorio | Inflige 14 de daño. Ignora el Escudo (Perforante). | Inflige 17 de daño. Ignora el Escudo (Perforante). |
| Ariete Neumático | Inflige 16 de daño. Aplica 2 de Débil al objetivo. | Inflige 23 de daño. Aplica 2 de Débil al objetivo. |
| Atracción Gravitacional | Inflige 5 de daño. Genera 10 de Escudo. | Inflige 5 de daño. Genera 7 de Escudo. |
| Barrera Antimotines | Genera 8 de Escudo. | Genera 9 de Escudo. |
| Barrera de Eclipse | Genera 9 de Escudo. Si tu HP está bajo el 50%, cura 3 de HP. | Genera 7 de Escudo. Si tu HP está bajo el 50%, cura 2 de HP. |
| Bastón Conmocionador | Inflige 8 de daño. Aplica 1 de Aturdimiento al objetivo. | Inflige 13 de daño. Aplica 1 de Aturdimiento al objetivo. |
| Blindaje de Juggernaut | Genera 16 de Escudo. Retener: permanece en tu mano. | Genera 20 de Escudo. Retener: permanece en tu mano. |
| Bloqueo Neural | Inflige 7 de daño. Aplica 1 de Aturdimiento al objetivo. | Inflige 10 de daño. Aplica 1 de Aturdimiento al objetivo. |
| Bombardeo Orbital Masivo | Inflige 30 de daño. Aplica 3 de Vulnerable al objetivo. Purga: un solo uso por combate. | Inflige 46 de daño. Aplica 3 de Vulnerable al objetivo. Purga: un solo uso por combate. |
| Bombardeo de Micro-Drones | ÁREA. Inflige 8 de daño a cada enemigo. Aplica 3 de Corrosión a cada enemigo. | ÁREA. Inflige 10 de daño a cada enemigo. Aplica 5 de Corrosión a cada enemigo. |
| Bucle Lógico Infinito | Inflige 13 de daño. Aplica 3 de Corrosión al objetivo. | Inflige 14 de daño. Aplica 7 de Corrosión al objetivo. |
| Cascada de Glitch | Inflige 14 de daño. Duplica la Corrosión y el EMP que ya tenga el objetivo. | Inflige 18 de daño. Duplica la Corrosión y el EMP que ya tenga el objetivo. |
| Cañón Antiaéreo Flak | ÁREA. Inflige 9 de daño a cada enemigo. Genera 5 de Escudo. | ÁREA. Inflige 13 de daño a cada enemigo. Genera 7 de Escudo. |
| Colapso del Horizonte | ÁREA. Inflige 16 de daño a cada enemigo. Ignora el Escudo (Perforante). Pierdes 4 de HP. Purga: un solo uso por combate. | ÁREA. Inflige 22 de daño a cada enemigo. Ignora el Escudo (Perforante). Pierdes 4 de HP. Purga: un solo uso por combate. |
| Decaimiento Entrópico | Aplica 3 de Corrosión y 2 de Vulnerable al objetivo. | Aplica 4 de Corrosión y 2 de Vulnerable al objetivo. |
| Descarga Termonuclear | Inflige 28 de daño. Aplica 6 de Quemadura al objetivo. Purga: un solo uso por combate. | Inflige 28 de daño. Aplica 9 de Quemadura al objetivo. Purga: un solo uso por combate. |
| Desplegar Dron Defensor | Genera 4 de Escudo. Despliega Dron Defensor (3 turnos): +4 de Escudo. | Genera 3 de Escudo. Despliega Dron Defensor (3 turnos): +3 de Escudo. |
| Detonación Supernova | Inflige 28 de daño. Aplica 8 de Quemadura al objetivo. Purga: un solo uso por combate. | Inflige 28 de daño. Aplica 11 de Quemadura al objetivo. Purga: un solo uso por combate. |
| Disparo Francotirador Gauss | Inflige 18 de daño. Ignora el Escudo (Perforante). Si el objetivo tiene Escudo: +8 de daño. | Inflige 23 de daño. Ignora el Escudo (Perforante). Si el objetivo tiene Escudo: +8 de daño. |
| Drenaje Psiónico | Inflige 10 de daño. Si mata al objetivo, cura 6 de HP. | Inflige 13 de daño. Si mata al objetivo, cura 6 de HP. |
| Enjambre de Nanitos | Inflige 4 de daño. Aplica 5 de Corrosión al objetivo. | Inflige 4 de daño. Aplica 4 de Corrosión al objetivo. |
| Estallido de Cortafuegos | Genera 9 de Escudo. Si tienes al menos 1 implante, roba 1 carta. | Genera 6 de Escudo. Si tienes al menos 1 implante, roba 1 carta. |
| Exploit Zero-Day Militar | Inflige 20 de daño. Ejecutar: ×2 de daño si el objetivo está bajo 50% de HP. | Inflige 28 de daño. Ejecutar: ×2 de daño si el objetivo está bajo 50% de HP. |
| Eyección de Masa Coronal | ÁREA. Inflige 16 de daño a cada enemigo. Aplica 4 de Quemadura a cada enemigo. Purga: un solo uso por combate. | ÁREA. Inflige 20 de daño a cada enemigo. Aplica 6 de Quemadura a cada enemigo. Purga: un solo uso por combate. |
| Fisura de Materia Oscura | Inflige 12 de daño. Ignora el Escudo (Perforante). | Inflige 14 de daño. Ignora el Escudo (Perforante). |
| Fulguración Solar | Inflige 16 de daño. Aplica 5 de Quemadura al objetivo. Purga: un solo uso por combate. | Inflige 16 de daño. Aplica 6 de Quemadura al objetivo. Purga: un solo uso por combate. |
| Fusión de Núcleo | Inflige 14 de daño. Aplica 6 de Quemadura al objetivo. | Inflige 14 de daño. Aplica 8 de Quemadura al objetivo. |
| Golpe de Escudo Hidráulico | Inflige 10 de daño. Genera 4 de Escudo. | Inflige 14 de daño. Genera 8 de Escudo. |
| Granada de Nanomaquinaria | ÁREA. Inflige 5 de daño a cada enemigo. Aplica 2 de Corrosión a cada enemigo. | ÁREA. Inflige 4 de daño a cada enemigo. Aplica 3 de Corrosión a cada enemigo. |
| Granada de Termita Cuántica | Aplica 7 de Quemadura y 2 de Vulnerable al objetivo. | Aplica 10 de Quemadura y 2 de Vulnerable al objetivo. |
| Haz de Materia Oscura | Inflige 14 de daño. Aplica 2 de Débil al objetivo. | Inflige 16 de daño. Aplica 2 de Débil al objetivo. |
| Horizonte de Sucesos | Genera 16 de Escudo. Cura 3 de HP. | Genera 18 de Escudo. Cura 3 de HP. |
| Ignición en Cadena | Inflige 5 de daño. Aplica 2 de Quemadura al objetivo. Combo: si ya jugaste otra carta este turno, +4 de daño por impacto. | Inflige 5 de daño. Aplica 3 de Quemadura al objetivo. Combo: si ya jugaste otra carta este turno, +4 de daño por impacto. |
| Impacto Sísmico | Inflige 22 de daño. Si el objetivo tiene Escudo: +8 de daño. | Inflige 36 de daño. Si el objetivo tiene Escudo: +10 de daño. |
| Invasión de Botnet Militar | Aplica 3 de Corrosión y 2 de EMP al objetivo. | Aplica 5 de Corrosión y 2 de EMP al objetivo. |
| Lanza Térmica | Inflige 12 de daño. Si el objetivo tiene Quemadura: +6 de daño. | Inflige 16 de daño. Si el objetivo tiene Quemadura: +9 de daño. |
| Lanza de Inducción Iónica | Inflige 10 de daño. Aplica 2 de Quemadura al objetivo. | Inflige 8 de daño. Aplica 2 de Quemadura al objetivo. |
| Lanzallamas de Plasma Continuo | ÁREA. Inflige 10 de daño a cada enemigo. Aplica 2 de Quemadura a cada enemigo. | ÁREA. Inflige 12 de daño a cada enemigo. Aplica 3 de Quemadura a cada enemigo. |
| Llamarada Solar | ÁREA. Inflige 7 de daño a cada enemigo. Ganas 1 de Enfoque. | ÁREA. Inflige 10 de daño a cada enemigo. Ganas 1 de Enfoque. |
| Látigo de Plasma Iónico | Inflige 6 de daño. Aplica 3 de Quemadura al objetivo. Roba 1 carta. | Inflige 5 de daño. Aplica 2 de Quemadura al objetivo. Roba 1 carta. |
| Malware: Glitch de Memoria | Injugable. Si permanece en tu mano al final del turno, pierdes 2 de HP. | Injugable. Si permanece en tu mano al final del turno, pierdes 1 de HP. |
| Nube de Reparación | Genera 6 de Escudo. Ganas 2 de Regeneración. Cura 5 de HP. | Genera 6 de Escudo. Ganas 1 de Regeneración. Cura 2 de HP. |
| Protocolo Incinerar | Aplica 5 de Quemadura y 1 de Vulnerable al objetivo. | Aplica 6 de Quemadura y 1 de Vulnerable al objetivo. |
| Pulso de Fusión Crítica | Inflige 14 de daño. Aplica 4 de Quemadura al objetivo. | Inflige 16 de daño. Aplica 6 de Quemadura al objetivo. |
| Purga Térmica de Emergencia | Genera 8 de Escudo. Aplica 3 de Quemadura al objetivo. | Genera 8 de Escudo. Aplica 4 de Quemadura al objetivo. |
| Puño de Titán Hidráulico | Inflige 16 de daño. Ejecutar: ×2 de daño si el objetivo está bajo 30% de HP. | Inflige 23 de daño. Ejecutar: ×2 de daño si el objetivo está bajo 30% de HP. |
| Rayo de Plasma | Inflige 7 de daño. Aplica 2 de Quemadura al objetivo. | Inflige 7 de daño. Aplica 3 de Quemadura al objetivo. |
| Replicación Exponencial | Genera 6 de Escudo. Despliega Enjambre Replicante (3 turnos): 2 de Corrosión al objetivo. | Genera 6 de Escudo. Despliega Enjambre Replicante (3 turnos): 3 de Corrosión al objetivo. |
| Rompe-Hielo Neuronal | Inflige 10 de daño. Roba 2 cartas. | Inflige 13 de daño. Roba 2 cartas. |
| Singularidad Warp | Inflige 24 de daño. Aplica 2 de Vulnerable al objetivo. Cura 4 de HP. Sifón: te cura el 30% del daño causado a la salud. Purga: un solo uso por combate. | Inflige 32 de daño. Aplica 2 de Vulnerable al objetivo. Cura 4 de HP. Sifón: te cura el 30% del daño causado a la salud. Purga: un solo uso por combate. |
| Subrutina: Escudo Auto-Adaptativo | Genera 9 de Escudo. Ganas 1 de Enfoque. | Genera 7 de Escudo. Ganas 1 de Enfoque. |
| Tentáculos del Abismo | Inflige 15 de daño. Sifón: te cura el 30% del daño causado a la salud. | Inflige 19 de daño. Sifón: te cura el 30% del daño causado a la salud. |
| Torreta de Nanitos | Despliega Torreta de Nanitos (3 turnos): 5 de daño al objetivo. | Despliega Torreta de Nanitos (3 turnos): 8 de daño al objetivo. |
