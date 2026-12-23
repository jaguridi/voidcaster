import React from 'react';
import { Shield, Swords, HeartPulse, Users, Sparkles, Bot, Skull } from 'lucide-react';
import { Card } from '../../types/game';
import { useGame } from '../../engine/GameContext';
import { ArtImage } from '../common/ArtImage';
import { LucideIcon } from '../common/LucideIcon';
import { cardArt } from '../../art/artPaths';
import { ENCHANTMENTS } from '../../data/enchantments';
import { CARD_TYPE_LABEL, ENERGY_COLOR, KEYWORD_LABEL, RARITY_LABEL } from '../../data/labels';
import { STATUS_LABEL } from '../../data/cards';

export interface CardViewProps {
  card: Card;
  effectiveCost?: number;
  /** Affordable and allowed right now (hand) or selectable (rewards, forge). */
  isPlayable?: boolean;
  /** Dim the card, e.g. in hand when it cannot be paid. */
  dimmed?: boolean;
  selected?: boolean;
  hotkey?: number;
  /** Exact totals from CombatEngine.previewCard against the active target. */
  predictedDamage?: number | null;
  predictedShield?: number | null;
  triggersResonance?: boolean;
  isLethal?: boolean;
  onClick?: () => void;
  /** Right click / long press opens the inspector unless disabled. */
  inspectable?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

const HIGHLIGHT = new RegExp(
  `(\\d+(?:[.,]\\d+)?%?|${[...Object.values(STATUS_LABEL), 'Perforante', 'Sifón', 'Ejecutar', 'Combo', 'Purga', 'Retener', 'Energía', 'Daño'].join('|')})`, 'gi');
/** Numbers and game terms stand out so a card can be read at a glance. */
export const richText = (text: string): React.ReactNode[] =>
  text.split(HIGHLIGHT).map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part));

export const CardView: React.FC<CardViewProps> = ({
  card, effectiveCost, isPlayable = false, dimmed = false, selected = false, hotkey,
  predictedDamage = null, predictedShield = null, triggersResonance = false, isLethal = false,
  onClick, inspectable = true, className = '', style
}) => {
  const { openCardInspector } = useGame();
  const cost = effectiveCost ?? card.energyCost;
  const hits = Math.max(1, card.hits ?? 1);
  const base = (card.damage ?? 0) * hits;
  const live = predictedDamage !== null && !!card.damage && predictedDamage !== base ? predictedDamage : null;
  const liveShield = predictedShield !== null && !!card.shield && predictedShield !== card.shield ? predictedShield : null;
  const enchantment = card.enchantment ? ENCHANTMENTS[card.enchantment] : undefined;
  const tone = (now: number | null, was: number) => (now === null ? '' : now > was ? 'up' : 'down');

  const press = React.useRef<{ timer: number; fired: boolean }>({ timer: 0, fired: false });
  const startPress = (e: React.PointerEvent) => {
    if (!inspectable || e.button > 0) return;
    press.current.fired = false;
    const { clientX, clientY } = e;
    const cancel = (ev?: PointerEvent) => {
      if (ev && ev.type === 'pointermove' && Math.hypot(ev.clientX - clientX, ev.clientY - clientY) < 9) return;
      clearTimeout(press.current.timer);
      removeEventListener('pointermove', cancel); removeEventListener('pointerup', cancel); removeEventListener('pointercancel', cancel);
    };
    press.current.timer = window.setTimeout(() => { press.current.fired = true; cancel(); openCardInspector(card); }, 520);
    addEventListener('pointermove', cancel); addEventListener('pointerup', cancel); addEventListener('pointercancel', cancel);
  };
  React.useEffect(() => () => clearTimeout(press.current.timer), []);
  const click = () => { if (press.current.fired) { press.current.fired = false; return; } onClick?.(); };

  return (
    <div
      className={`card r-${card.rarity.toLowerCase()} t-${card.type.toLowerCase()} ${onClick ? 'is-button' : ''} ${isPlayable ? 'playable' : ''} ${dimmed ? 'dim' : ''} ${selected ? 'selected' : ''} ${className}`}
      style={{ '--e': ENERGY_COLOR[card.energyType], ...style } as React.CSSProperties}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-label={`${card.name}. Coste ${cost}. ${card.description}`}
      aria-pressed={onClick ? selected : undefined}
      onClick={onClick ? click : undefined}
      onKeyDown={onClick ? e => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onClick(); } } : undefined}
      onContextMenu={inspectable ? e => { e.preventDefault(); openCardInspector(card); } : undefined}
      onPointerDown={startPress}
    >
      <div className="card-in">
        <div className="card-art">
          <ArtImage sources={cardArt(card.baseId)} alt="" lazy={false} className="card-img" fallback={<div className="card-img blank" />} />
        </div>
        <div className={`card-cost ${cost < card.energyCost ? 'up' : cost > card.energyCost ? 'down' : ''}`}>{cost}</div>
        <div className="card-stats">
          {!!card.damage && <span className={`dmg ${tone(live, base)}`}><Swords />{live !== null ? live : <>{card.damage}{hits > 1 && <i>×{hits}</i>}</>}</span>}
          {!!card.shield && <span className={`shd ${tone(liveShield, card.shield)}`}><Shield />{liveShield ?? card.shield}</span>}
          {!!card.heal && card.heal > 0 && <span className="hea"><HeartPulse />{card.heal}</span>}
          {card.target === 'ALL_ENEMIES' && <span className="area"><Users /></span>}
        </div>
        <div className="card-name"><span>{card.name.replace(/ \+\d+$/, '')}{card.level > 0 && <em> +{card.level}</em>}</span></div>
        <div className="card-type">{CARD_TYPE_LABEL[card.type]} · {RARITY_LABEL[card.rarity]}</div>
        <div className={`card-text ${card.description.length > 92 ? 'long' : ''} ${card.description.length > 138 ? 'xlong' : ''}`}>
          <p>{richText(card.description)}</p>
        </div>
        <div className="card-tags">
          {isLethal && <span className="tag bad"><Skull />Letal</span>}
          {triggersResonance && <span className="tag eco"><Sparkles />Eco</span>}
          {card.deployable && <span className="tag"><LucideIcon name={card.deployable.icon} fallback={Bot} />{card.deployable.turns} turnos</span>}
          {enchantment && <span className="tag ench"><LucideIcon name={enchantment.icon} />{enchantment.name}</span>}
          {card.keywords?.map(k => <span key={k} className="tag">{KEYWORD_LABEL[k]}</span>)}
        </div>
        {hotkey !== undefined && <kbd className="card-key">{hotkey}</kbd>}
      </div>
    </div>
  );
};
