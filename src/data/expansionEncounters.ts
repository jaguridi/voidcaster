// Fights of the two expansions. `minFloor` keeps the heavier rooms out of the first floor.
import type { EncounterDefinition } from '../types/game';

type Row = [id: string, minFloor: number, name: string, description: string, enemyIds: string[]];
const normal = (sectorId: number, rows: Row[]): EncounterDefinition[] =>
  rows.map(([id, minFloor, name, description, enemyIds]) => ({ id: `s${sectorId}_n_${id}`, sectorId, tier: 'NORMAL', name, description, enemyIds, minFloor }));
const big = (sectorId: number, tier: 'ELITE' | 'BOSS', slug: string, name: string, description: string, enemyIds: string[]): EncounterDefinition =>
  ({ id: `s${sectorId}_${tier === 'ELITE' ? 'e' : 'boss'}_${slug}`, sectorId, tier, name, description, enemyIds });

export const EXPANSION_ENCOUNTERS: EncounterDefinition[] = [
  // --- La Fosa -------------------------------------------------------------
  ...normal(11, [
    ['diver', 1, 'El Que Vuelve Andando', 'Un traje de gran cota camina por el fondo de la sala. Nadie ha contestado a su radio en semanas.', ['HOLLOW_DIVER']],
    ['lampreys', 1, 'Ruido en las Juntas', 'Dos lampreas trabajan en la misma soldadura, una por cada lado.', ['HULL_LAMPREY', 'HULL_LAMPREY']],
    ['jelly_drone', 1, 'Luz de Posición', 'Un dron cuida del cable mientras una medusa le hace de baliza.', ['SONAR_JELLY', 'TETHER_DRONE']],
    ['crab', 1, 'Muelle de Carga Seis', 'La grúa del muelle ha echado patas. Conserva las instrucciones.', ['BALLAST_CRAB']],
    ['diver_lamprey', 2, 'Pasajera', 'El buzo no sabe que lleva algo agarrado a la espalda. O sí.', ['HOLLOW_DIVER', 'HULL_LAMPREY']],
    ['crab_drone', 3, 'Mantenimiento del Cable', 'El dron tensa, el cangrejo sujeta. Tú estás en medio.', ['BALLAST_CRAB', 'TETHER_DRONE']],
    ['nest', 3, 'Conducto Inundado', 'Tres bocas a la altura del suelo y una luz que las llama.', ['HULL_LAMPREY', 'SONAR_JELLY', 'HULL_LAMPREY']]
  ]),
  big(11, 'ELITE', 'bell', 'Alerta Roja: Cápsula de Descenso 3', 'La campana volvió sola a la superficie. Bajó con cuatro personas y alguien sigue golpeando el cristal.', ['DIVING_BELL']),
  big(11, 'ELITE', 'mother', 'Alerta Roja: Nido del Conducto 9', 'Las crías se sueltan de ella cada pocos segundos. Cuanto más esperas, más hay.', ['LAMPREY_MOTHER']),
  big(11, 'BOSS', 'dive_master', 'Cota Cero: Maestra Noor', 'La última persona cuerda de la estación corta los cables de todo el que baja. Cree que te está salvando.', ['DIVE_MASTER']),
  ...normal(12, [
    ['angler', 1, 'Linterna de Rescate', 'Una luz se balancea al final del pasillo. No la lleva nadie.', ['ABYSSAL_ANGLER']],
    ['worm_shoal', 1, 'Campo de Fumarolas', 'El agua hierve y miles de cuerpos giran alrededor del calor.', ['VENT_WORM', 'BLIND_SHOAL']],
    ['voices', 1, 'Canal de Emergencia', 'Dos voces se turnan en la radio. Ninguna espera a que contestes.', ['DROWNED_ECHO', 'DROWNED_ECHO']],
    ['coral_shoal', 2, 'Arrecife de los Doce', 'El coral ha crecido sobre la lista de tripulantes. El banco lo rodea como si montara guardia.', ['BONE_CORAL', 'BLIND_SHOAL']],
    ['angler_echo', 2, 'Quien Lleva la Linterna', 'La luz te llama por señas y la voz te confirma que es seguro.', ['ABYSSAL_ANGLER', 'DROWNED_ECHO']],
    ['worm_coral', 3, 'Chimenea Viva', 'El gusano sale del coral, o el coral del gusano.', ['VENT_WORM', 'BONE_CORAL']],
    ['choir', 3, 'La Hora de los Peces', 'Todo lo que se mueve en este tramo se mueve a la vez.', ['BLIND_SHOAL', 'DROWNED_ECHO', 'BLIND_SHOAL']]
  ]),
  big(12, 'ELITE', 'warden', 'Alerta Roja: Mamparo Once Mil', 'Sostiene el océano con los brazos. Lleva mucho tiempo queriendo soltarlo.', ['PRESSURE_WARDEN']),
  big(12, 'ELITE', 'leviathan', 'Alerta Roja: Leviatán Joven', 'Es una cría. Por eso cabe en el pasillo.', ['YOUNG_LEVIATHAN']),
  big(12, 'BOSS', 'listener', 'El Final del Cable: La Que Escucha', 'Once kilómetros de cable y al otro lado una membrana del tamaño de una catedral. Aprendió a hablar para llamarte.', ['THE_LISTENER']),

  // --- Turno de guardia ----------------------------------------------------
  ...normal(21, [
    ['guard', 1, 'Control de Accesos', 'El guardia te pide un pase que aún no has perdido.', ['SHIFT_GUARD']],
    ['passengers', 1, 'Andén de Llegadas', 'Dos pasajeras bajan de la misma lanzadera. Vuelven a bajar. Vuelven a bajar.', ['REPEATED_PASSENGER', 'REPEATED_PASSENGER']],
    ['cart_tech', 1, 'Cocina de Personal', 'El técnico cena de pie. El carro no deja que nadie se acerque a su bandeja.', ['SERVICE_CART', 'RELIEF_TECH']],
    ['nurse', 1, 'Enfermería', 'El enfermero ya tiene tu historial. Es muy largo.', ['NIGHT_NURSE', 'REPEATED_PASSENGER']],
    ['guard_tech', 2, 'Cambio de Guardia', 'Uno se va, otro llega y ninguno de los dos te quita los ojos de encima.', ['SHIFT_GUARD', 'RELIEF_TECH']],
    ['cart_nurse', 3, 'Ronda de Medicación', 'El carro lleva la cena y las correas.', ['SERVICE_CART', 'NIGHT_NURSE']],
    ['queue', 3, 'Cola de Embarque', 'Llevan horas esperando. Tú acabas de colarte.', ['REPEATED_PASSENGER', 'SHIFT_GUARD', 'REPEATED_PASSENGER']]
  ]),
  big(21, 'ELITE', 'chief', 'Alerta Roja: Jefa de Seguridad Brandt', 'Es la única que se acuerda de las otras noches. Te ha visto ganarle y te ha visto morir.', ['SECURITY_CHIEF']),
  big(21, 'ELITE', 'clock', 'Alerta Roja: Reloj Maestro', 'Todos los relojes de la estación obedecen a este. Este no obedece a nadie.', ['MASTER_CLOCK']),
  big(21, 'BOSS', 'alarm', 'Las Tres y Catorce: La Alarma', 'Empezó a sonar antes del accidente. Nadie ha encontrado el interruptor.', ['THE_ALARM']),
  ...normal(22, [
    ['reversed', 1, 'Pasillo de Vuelta', 'Dos tripulantes caminan de espaldas hacia el lugar del que huyeron.', ['REVERSED_CREWMAN', 'SECOND_HAND']],
    ['double', 1, 'Puesto Doble', 'Dos guardias comparten el mismo cuerpo y la misma silla.', ['DOUBLE_SHIFT']],
    ['residue', 1, 'Ceniza con Nombre', 'En la sala de al lado siguen vivos. Aquí ya no.', ['TOMORROW_RESIDUE', 'TOMORROW_RESIDUE']],
    ['witness', 2, 'Toma de Declaración', 'La testigo señala. El tripulante hace lo que recuerda haber hecho.', ['LAST_WITNESS', 'REVERSED_CREWMAN']],
    ['hands', 2, 'Sala de Máquinas', 'El segundero no se detiene y la ceniza le sigue el compás.', ['SECOND_HAND', 'TOMORROW_RESIDUE']],
    ['double_witness', 3, 'Careo', 'Uno lo vio todo. Los otros dos dicen que no estaban.', ['DOUBLE_SHIFT', 'LAST_WITNESS']],
    ['clockwork', 3, 'Un Minuto para la Hora', 'Todos los que van a morir esta noche están en este pasillo.', ['SECOND_HAND', 'REVERSED_CREWMAN', 'SECOND_HAND']]
  ]),
  big(22, 'ELITE', 'relief', 'Alerta Roja: El Relevo', 'Nueve años después llega alguien a sustituirte. Trae tu uniforme puesto.', ['THE_RELIEF']),
  big(22, 'ELITE', 'hour', 'Alerta Roja: La Hora que Falta', 'Entre las dos y las tres hay un hueco en todos los registros. Mide dos metros y medio.', ['MISSING_HOUR']),
  big(22, 'BOSS', 'first', 'Muelle 7: Quien Llegó Primero', 'Alguien atracó aquí hace nueve años con tu nave, tu nombre y tus ganas de arreglarlo.', ['FIRST_TRAVELER'])
];
