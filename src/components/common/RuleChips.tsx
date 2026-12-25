import React from 'react';
import { CircleGauge, Timer } from 'lucide-react';
import { ALARM_REWIND, VENT_PER_ENERGY } from '../../engine/dynamics';
import { combatRulesFor } from '../../data/stories';

/** The rule an expansion adds to its fights, always in sight. `toAlarm` is only known in combat. */
export const RuleChips: React.FC<{ sectorId: number; toAlarm?: number | null }> = ({ sectorId, toAlarm }) => {
  const rules = combatRulesFor(sectorId);
  if (!rules) return null;
  const left = toAlarm ?? rules.alarm;
  return (
    <>
      {rules.depth && <span className="res rule depth" tabIndex={0} data-tip={`Profundidad ${rules.depth}|Cada turno, salvo el primero, ganas ${rules.depth} de Presión. La Energía que no gastes saca ${VENT_PER_ENERGY} por punto.`}><CircleGauge />+{rules.depth}</span>}
      {rules.alarm && <span className={`res rule alarm ${toAlarm === 1 ? 'near' : ''}`} tabIndex={0} data-tip={`${toAlarm === 1 ? 'La alarma suena al acabar este turno' : toAlarm ? `La alarma suena en ${toAlarm} turnos` : `Alarma cada ${rules.alarm} turnos`}|Quien siga vivo recupera el ${Math.round(ALARM_REWIND * 100)}% del HP perdido desde la anterior.`}><Timer />{left}</span>}
    </>
  );
};
