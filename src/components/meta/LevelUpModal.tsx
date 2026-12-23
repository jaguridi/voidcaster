import React from 'react';
import { useGame } from '../../engine/GameContext';
import { CHARACTER_CLASSES } from '../../data/classes';
import { LucideIcon } from '../common/LucideIcon';
import { Scene } from '../common/Scene';

const TIER = ['', 'Rango I', 'Rango II', 'Rango III'];

export const LevelUpModal: React.FC = () => {
  const { level, talentChoices, chooseTalent, pendingLevelUps, currentSectorId } = useGame();
  const owner = (id?: string) => (id ? CHARACTER_CLASSES.find(c => c.id === id)?.name ?? id : 'Cualquier operador');
  return (
    <main className="screen levelup">
      <Scene name="levelup" sector={currentSectorId} shade="center" />
      <section className="reward-in">
        <h1><span className="num">Nivel {level}</span></h1>
        <p className="soft">{talentChoices.length ? 'Elige un talento. Dura toda la incursión.' : 'No quedan talentos disponibles en este rango.'}{pendingLevelUps > 1 ? ` Después eliges ${pendingLevelUps - 1} más.` : ''}</p>
        <div className="offers">{talentChoices.map((t, i) => (
          <button key={t.id} className={`offer talent t${t.tier} rise`} style={{ '--i': i } as React.CSSProperties} onClick={() => chooseTalent(t.id)}>
            <span className="talent-icon"><LucideIcon name={t.icon} /></span>
            <strong>{t.name}</strong><span className="talent-text">{t.description}</span>
            <small>{TIER[t.tier]}, {owner(t.classId).toLowerCase()}{t.stackable ? ', acumulable' : ''}</small>
          </button>))}</div>
        {talentChoices.length === 0 && <button className="btn" onClick={() => chooseTalent('')}>Continuar</button>}
      </section>
    </main>
  );
};
