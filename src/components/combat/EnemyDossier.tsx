import React from 'react';
import { X } from 'lucide-react';
import type { Enemy } from '../../types/game';
import type { IntentPreview } from '../../engine/CombatEngine';
import { sortStatuses, STATUS_VISUALS } from '../common/statusVisuals';
import { ArtImage } from '../common/ArtImage';
import { enemyArt } from '../../art/artPaths';
import { STATUS_LABEL } from '../../data/cards';

/** Everything the player may know about one enemy: plan, phases, statuses. */
export const EnemyDossier: React.FC<{ enemy: Enemy; preview?: IntentPreview; onClose: () => void }> = ({ enemy, preview, onClose }) => {
  const phases = enemy.phases ?? [];
  const sequence = phases[enemy.currentPhase]?.intentSequence ?? enemy.intentSequence;
  return (
    <div className="veil" role="dialog" aria-modal="true" aria-label={`Análisis de ${enemy.name}`} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="sheet frame dossier">
        <header className="sheet-head"><h2>{enemy.name}</h2><button className="icon-btn" onClick={onClose} aria-label="Cerrar"><X /></button></header>
        <div className="sheet-body dossier-body">
          <div className="dossier-art"><ArtImage sources={enemyArt(enemy.id)} alt="" lazy={false} /></div>
          <div>
            <p className="soft">{enemy.title}</p>
            {enemy.quote && <p className="dossier-quote">«{enemy.quote}»</p>}
            <h3>Secuencia de acciones</h3>
            <ol className="dossier-plan">{sequence.map((intent, i) => (
              <li key={i} className={i === enemy.intentIndex % sequence.length ? 'now' : ''}>{i === enemy.intentIndex % sequence.length && preview ? preview.description : intent.description}</li>
            ))}</ol>
            {phases.length > 1 && <><h3>Fases</h3><ul className="dossier-phases">{phases.map((p, i) => (
              <li key={i} className={i === enemy.currentPhase ? 'now' : i < enemy.currentPhase ? 'past' : ''}>
                <b>{p.name}</b>{i > 0 && <> con {Math.floor(enemy.maxHp * p.hpThreshold)} HP o menos</>}
                {i > enemy.currentPhase && !!p.onEnterShield && <>. Gana {p.onEnterShield} de escudo</>}
                {i > enemy.currentPhase && p.onEnterStatuses?.map(s => <React.Fragment key={s.type}>. Gana {s.value} de {STATUS_LABEL[s.type]}</React.Fragment>)}
              </li>))}</ul></>}
            {sortStatuses(enemy.statuses).length > 0 && <><h3>Estados</h3><ul className="dossier-status">{sortStatuses(enemy.statuses).map(([t, v]) => (
              <li key={t}><b style={{ color: STATUS_VISUALS[t].color }}>{STATUS_VISUALS[t].label} {v}</b> {STATUS_VISUALS[t].describe(v)}</li>))}</ul></>}
          </div>
        </div>
      </div>
    </div>
  );
};
