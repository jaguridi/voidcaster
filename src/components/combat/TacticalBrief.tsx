import type { Enemy } from '../../types/game';
import { STATUS_LABEL } from '../../data/cards';

export function TacticalBrief({ enemies }: { enemies: Enemy[] }) {
  return <details className="tactical-brief">
    <summary>Analizar patrones y fases</summary>
    <div>{enemies.map(enemy => {
      const sequence = enemy.phases?.[enemy.currentPhase]?.intentSequence ?? enemy.intentSequence;
      const support = sequence.some(i => i.buffAllies || i.type === 'HEAL');
      const summons = sequence.some(i => i.type === 'SUMMON' || i.summonId);
      const disrupts = sequence.some(i => i.type === 'MALWARE' || i.type === 'DEBUFF');
      return <article key={enemy.instanceId}>
        <strong>{enemy.name}</strong>
        <p>{enemy.title}</p>
        {support && <p>Apoya a otras unidades o recupera HP. Evalúa neutralizarlo antes de que prolongue el combate.</p>}
        {summons && <p>Solicita refuerzos. El daño de área y la interrupción pueden impedir que controle la zona.</p>}
        {disrupts && <p>Interfiere con tus sistemas. Reserva recursos para limpiar estados o purgar malware.</p>}
        <p>Intención actual: {enemy.currentIntent.description}</p>
        {!!enemy.phases?.length && <ul>{enemy.phases.map((phase, index) => <li key={index}>
          {index === enemy.currentPhase ? 'Fase actual: ' : index < enemy.currentPhase ? 'Superada: ' : 'Próxima: '}{phase.name}
          {index > 0 && ` · se activa con ${Math.floor(enemy.maxHp * phase.hpThreshold)} HP o menos`}
          {index > enemy.currentPhase && ` · apertura: ${phase.intentSequence[0]?.description}`}
          {index > enemy.currentPhase && !!phase.onEnterShield && ` · gana ${phase.onEnterShield} escudo`}
          {index > enemy.currentPhase && phase.onEnterStatuses?.map(st => ` · gana ${st.value} ${STATUS_LABEL[st.type]}`).join('')}
        </li>)}</ul>}
      </article>;
    })}</div>
  </details>;
}
