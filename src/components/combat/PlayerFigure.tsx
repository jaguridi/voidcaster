import React from 'react';
import { Bot, Repeat, ShieldCheck, Swords, Timer } from 'lucide-react';
import type { CharacterClass, DeployedUnit, StatusEffectType, Weapon } from '../../types/game';
import { StatusRow, STATUS_VISUALS } from '../common/statusVisuals';
import { ArtImage } from '../common/ArtImage';
import { LucideIcon } from '../common/LucideIcon';
import { classArt, operatorCutout, weaponArt } from '../../art/artPaths';
import { HealthBar } from './EnemyFigure';

const unitText = (unit: DeployedUnit): string => {
  const s = unit.spec, out: string[] = [];
  if (s.damagePerTurn) out.push(`${s.damagePerTurn} de daño`);
  if (s.shieldPerTurn) out.push(`${s.shieldPerTurn} de escudo`);
  if (s.healPerTurn) out.push(`${s.healPerTurn} HP`);
  if (s.targetStatusPerTurn) out.push(`${s.targetStatusPerTurn.value} de ${STATUS_VISUALS[s.targetStatusPerTurn.type].label}`);
  if (s.selfStatusPerTurn) out.push(`${s.selfStatusPerTurn.value} de ${STATUS_VISUALS[s.selfStatusPerTurn.type].label}`);
  return `Al empezar tu turno: ${out.join(', ')}. Le quedan ${unit.turnsLeft} ${unit.turnsLeft === 1 ? 'turno' : 'turnos'}.`;
};

interface Props {
  hp: number; maxHp: number; shield: number;
  statuses: Partial<Record<StatusEffectType, number>>;
  deployables: DeployedUnit[];
  /** Cards waiting to repeat themselves at the start of the next turn. */
  echoes: Array<{ name: string; description: string }>;
  characterClass: CharacterClass;
  /** HP the enemy phase would remove right now. */
  incoming: number;
  hasIncoming: boolean;
  /** Effect of the previewed card on the player. */
  cardHp: number; cardShield: number;
}

export const PlayerFigure: React.FC<Props> = ({ hp, maxHp, shield, statuses, deployables, echoes, characterClass, incoming, hasIncoming, cardHp, cardShield }) => {
  const cut = operatorCutout(characterClass.avatarImage);
  const loss = cardHp < 0 ? -cardHp : incoming;
  return (
    <div className={`hero ${hp <= maxHp * .3 ? 'critical' : ''}`}>
      <div className="hero-fig" data-player-anchor>
        <span className="foe-shadow" />
        {cut && <img className="hero-cut" src={cut} alt="" draggable={false} />}
        <ArtImage sources={classArt(characterClass.avatarImage)} alt="" lazy={false} className={`hero-portrait ${cut ? 'only-small' : ''}`} />
        {shield > 0 && <span className="foe-shield" />}
        {deployables.length + echoes.length > 0 && (
          <div className="units">{echoes.length > 0 && <span className="unit echo" data-tip={`Eco: ${echoes.map(c => c.name).join(', ')}|Se ${echoes.length > 1 ? 'repiten' : 'repite'} gratis al empezar tu próximo turno. ${echoes.map(c => c.description).join(' ')}`}><Repeat /><b>{echoes.length}</b></span>}{deployables.map(u => (
            <span key={u.instanceId} className="unit" data-tip={`${u.spec.name}|${unitText(u)}`}><LucideIcon name={u.spec.icon} fallback={Bot} /><b>{u.turnsLeft}</b></span>
          ))}</div>
        )}
      </div>
      <div className="hero-plate" data-coach="hero">
        <div className="hero-line">
          <span className="hero-name">{characterClass.name}</span>
          {cardShield > 0 ? <span className="hero-delta shd">+{cardShield} escudo</span>
            : cardHp > 0 ? <span className="hero-delta hea">+{cardHp} HP</span>
              : hasIncoming && (incoming > 0
                ? <span className="hero-delta dmg" data-tip="Daño entrante|HP que perderás si terminas el turno ahora."><Swords />−{incoming}</span>
                : <span className="hero-delta hea" data-tip="A cubierto|Tu escudo y tu camuflaje detienen todos los ataques previstos."><ShieldCheck />Cubierto</span>)}
        </div>
        <HealthBar own hp={hp} max={maxHp} shield={shield} loss={loss} />
        <div data-coach="status"><StatusRow statuses={statuses} /></div>
      </div>
    </div>
  );
};

export const WeaponButton: React.FC<{ weapon: Weapon; ready: boolean; onUse: () => void }> = ({ weapon, ready, onUse }) => {
  const cooling = weapon.currentCooldown > 0;
  return (
    <button type="button" className={`weapon ${ready ? 'ready' : ''}`} data-coach="weapon" onClick={onUse} aria-disabled={!ready} aria-label={`Usar ${weapon.name}. ${weapon.description}. Coste ${weapon.energyCost}`}
      data-tip={`${weapon.name}|${weapon.description}${cooling ? ` Se recarga en ${weapon.currentCooldown} ${weapon.currentCooldown === 1 ? 'turno' : 'turnos'}.` : ''}`}>
      <ArtImage sources={weaponArt(weapon.id)} alt="" lazy={false} className="weapon-img" />
      <span className="weapon-cost num">{weapon.energyCost}</span>
      {cooling && <span className="weapon-cool num"><Timer />{weapon.currentCooldown}</span>}
      <kbd>W</kbd>
    </button>
  );
};
