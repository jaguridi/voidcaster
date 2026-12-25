import React from 'react';
import { Ban, Bug, Droplets, Gauge, HeartPulse, Info, Layers, Shield, ShieldOff, Swords, TrendingUp, UserPlus } from 'lucide-react';
import type { Enemy, IntentType } from '../../types/game';
import type { IntentPreview } from '../../engine/CombatEngine';
import { StatusRow, STATUS_VISUALS } from '../common/statusVisuals';
import { ArtImage } from '../common/ArtImage';
import { IconComponent } from '../common/LucideIcon';
import { enemyArt, enemyAspect, enemyCutout } from '../../art/artPaths';
import { figureOf } from '../../art/figures';

const INTENT: Record<IntentType, { Icon: IconComponent; color: string; label: string }> = {
  ATTACK: { Icon: Swords, color: '#ff7657', label: 'Ataque' },
  DEFEND: { Icon: Shield, color: '#92d8ec', label: 'Defensa' },
  BUFF: { Icon: TrendingUp, color: '#ff9db0', label: 'Potencia' },
  CHARGE: { Icon: Gauge, color: '#ffb23f', label: 'Carga' },
  DEBUFF: { Icon: Droplets, color: '#c9b3ff', label: 'Debilita' },
  HEAL: { Icon: HeartPulse, color: '#93d9a8', label: 'Repara' },
  SUMMON: { Icon: UserPlus, color: '#c9b3ff', label: 'Refuerzo' },
  MALWARE: { Icon: Bug, color: '#ff8fc0', label: 'Malware' },
  STUN: { Icon: Ban, color: '#d8d4c8', label: 'Aturdido' }
};

export interface PredictedHit { hpLoss: number; shieldLoss: number; cloakSpent: number }

export const IntentBadge: React.FC<{ preview: IntentPreview }> = ({ preview: p }) => {
  const kind = INTENT[p.stunned ? 'STUN' : p.type] ?? INTENT.ATTACK;
  const attack = p.type === 'ATTACK' && !p.stunned;
  const status = !p.stunned && p.statusType && p.statusValue ? STATUS_VISUALS[p.statusType] : undefined;
  const detail = p.stunned ? 'Pierde su próxima acción.' : [
    p.description,
    attack ? (p.hpLoss > 0 ? `Perderías ${p.hpLoss} HP.` : 'Lo absorbes por completo.') : '',
    attack && p.blocked > 0 ? `Tu escudo frena ${p.blocked}.` : '',
    attack && p.pierce ? 'Ignora tu escudo.' : ''
  ].filter(Boolean).join(' ');
  return (
    <div className={`intent ${attack ? 'attack' : ''} ${attack && p.hpLoss >= 14 ? 'heavy' : ''}`} style={{ '--c': kind.color } as React.CSSProperties} data-tip={`${kind.label}|${detail}`} data-coach="intent">
      <kind.Icon className="intent-main" />
      {attack ? <b>{p.perHit}{p.hits > 1 && <i>×{p.hits}</i>}</b>
        : p.stunned ? <span>Aturdido</span>
          : p.type === 'DEFEND' ? <b>+{p.shieldGain ?? 0}</b>
            : p.type === 'HEAL' ? <b>+{p.healAmount ?? 0}</b>
              : p.type === 'MALWARE' ? <b>×{p.statusValue || p.total || 1}</b>
                : <span>{p.type === 'SUMMON' ? p.summonName ?? kind.label : kind.label}</span>}
      {attack && !!p.perCard && <em className="per-card"><Layers />+{p.perCard}</em>}
      {attack && p.pierce && <ShieldOff className="intent-sub" />}
      {status && p.type !== 'MALWARE' && <em style={{ color: status.color }}><status.Icon />{p.statusValue}</em>}
      {attack && (p.shieldGain ?? 0) > 0 && <em style={{ color: '#92d8ec' }}><Shield />{p.shieldGain}</em>}
      <span className="sr-only">{kind.label}: {detail}</span>
    </div>
  );
};

/** HP bar with the predicted loss carved out of it. */
export const HealthBar: React.FC<{ hp: number; max: number; shield: number; loss?: number; shieldLoss?: number; own?: boolean }> = ({ hp, max, shield, loss = 0, shieldLoss = 0, own }) => {
  const pct = (v: number) => `${Math.max(0, Math.min(100, (v / Math.max(1, max)) * 100))}%`;
  const after = Math.max(0, hp - Math.max(0, loss));
  return (
    <div className={`hpbar ${own ? 'own' : ''} ${shield > 0 ? 'guarded' : ''}`} role="img" aria-label={`${hp} de ${max} HP${shield > 0 ? `, ${shield} de escudo` : ''}`}>
      <i className="lag" style={{ width: pct(hp) }} />
      <i className="now" style={{ width: pct(after) }} />
      {loss > 0 && <i className="cut" style={{ left: pct(after), width: `calc(${pct(hp)} - ${pct(after)})` }} />}
      <span className="num">{loss > 0 ? <>{hp}<u>→</u>{after}</> : <>{hp}<small>/{max}</small></>}</span>
      {shield > 0 && <strong className={`num ${shieldLoss > 0 ? 'losing' : ''}`}><Shield />{shield}</strong>}
    </div>
  );
};

interface Props {
  enemy: Enemy;
  preview?: IntentPreview;
  predicted?: PredictedHit;
  targeted: boolean;
  /** A card that needs a target is armed or being dragged. */
  targetable: boolean;
  dying?: boolean;
  index: number;
  onPick: () => void;
  onInspect: () => void;
  onHover: (inside: boolean) => void;
}

export const EnemyFigure: React.FC<Props> = ({ enemy, preview, predicted, targeted, targetable, dying, index, onPick, onInspect, onHover }) => {
  const cut = enemyCutout(enemy.id);
  const fig = figureOf(enemy);
  const phase = enemy.phases && enemy.phases.length > 1 ? enemy.phases[enemy.currentPhase] : undefined;
  const lethal = !!predicted && predicted.hpLoss >= enemy.hp && enemy.hp > 0;
  return (
    <div
      className={`foe ${enemy.isBoss ? 'boss' : enemy.isElite ? 'elite' : ''} ${targeted ? 'targeted' : ''} ${targetable ? 'targetable' : ''} ${dying ? 'dying' : ''} ${fig.float ? 'floats' : ''} ${lethal ? 'lethal' : ''}`}
      style={{ '--hh': fig.height, '--ar': cut ? enemyAspect(enemy.id) : 1, '--i': index } as React.CSSProperties}
      data-foe={dying ? undefined : enemy.instanceId}
      onPointerEnter={() => onHover(true)} onPointerLeave={() => onHover(false)}
    >
      <div className="foe-top">{!dying && preview && <IntentBadge preview={preview} />}</div>
      <button type="button" className="foe-body" data-enemy-id={enemy.instanceId} disabled={dying} onClick={onPick} onContextMenu={e => { e.preventDefault(); onInspect(); }} aria-pressed={targeted} aria-label={`Fijar objetivo: ${enemy.name}, ${enemy.hp} de ${enemy.maxHp} HP`}>
        <span className="foe-shadow" />
        <span className="foe-fig">
          {cut ? <img src={cut} alt="" draggable={false} /> : <ArtImage sources={enemyArt(enemy.id)} alt="" lazy={false} className="framed" />}
        </span>
        {enemy.shield > 0 && !dying && <span className="foe-shield" />}
        {lethal && <span className="foe-lethal">Letal</span>}
      </button>
      <div className="foe-plate">
        <button type="button" className="foe-name" data-coach="name" onClick={onInspect} aria-label={`Analizar a ${enemy.name}`}>
          <span>{enemy.name}</span><Info />
        </button>
        <HealthBar hp={enemy.hp} max={enemy.maxHp} shield={enemy.shield} loss={predicted?.hpLoss} shieldLoss={predicted?.shieldLoss} />
        {phase && <div className="foe-phases" data-tip={`Fase ${enemy.currentPhase + 1} de ${enemy.phases!.length}|${phase.name}`}>{enemy.phases!.map((_, i) => <i key={i} className={i <= enemy.currentPhase ? 'on' : ''} />)}</div>}
        <StatusRow statuses={enemy.statuses} />
      </div>
    </div>
  );
};
