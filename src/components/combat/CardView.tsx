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

// Whole words only: «EMP» must not light up inside «empezar».
const HIGHLIGHT = new RegExp(
  `(\\d+(?:[.,]\\d+)?%?|\\b(?:${[...Object.values(STATUS_LABEL), 'Perforante', 'Sifón', 'Ejecutar', 'Combo', 'Purga', 'Retener', 'Eco', 'Energía', 'Daño'].join('|')})(?![a-záéíóúüñ]))`, 'gi');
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

  const press = React.useRef<{ timer: number; frame: number; fired: boolean }>({ timer: 0, frame: 0, fired: false });
  const startPress = (e: React.PointerEvent) => {
    if (!inspectable || e.button > 0) return;
    press.current.fired = false;
    const { clientX, clientY } = e;
    const cancel = (ev?: PointerEvent) => {
      if (ev && ev.type === 'pointermove' && Math.hypot(ev.clientX - clientX, ev.clientY - clientY) < 9) return;
      clearTimeout(press.current.timer); cancelAnimationFrame(press.current.frame);
      removeEventListener('pointermove', cancel); removeEventListener('pointerup', cancel); removeEventListener('pointercancel', cancel);
    };
    // On a busy phone the news that the finger is sliding arrives late. A hold only counts
    // once the screen is answering again, or a swipe would open the card instead of scrolling.
    const confirm = (last: number, smooth: number) => {
      press.current.frame = requestAnimationFrame(now => {
        if (smooth < 4) { confirm(now, now - last < 45 ? smooth + 1 : 0); return; }
        press.current.fired = true; cancel(); openCardInspector(card);
      });
    };
    press.current.timer = window.setTimeout(() => confirm(performance.now(), 0), 460);
    addEventListener('pointermove', cancel); addEventListener('pointerup', cancel); addEventListener('pointercancel', cancel);
  };
  React.useEffect(() => () => { clearTimeout(press.current.timer); cancelAnimationFrame(press.current.frame); }, []);
  // A card that does nothing else opens its details, so no text is ever out of reach.
  const act = onClick ?? (inspectable ? () => openCardInspector(card) : undefined);
  const click = () => { if (press.current.fired) { press.current.fired = false; return; } act?.(); };
  const size = card.description.length;

  return (
    <div
      className={`card r-${card.rarity.toLowerCase()} t-${card.type.toLowerCase()} ${act ? 'is-button' : ''} ${isPlayable ? 'playable' : ''} ${dimmed ? 'dim' : ''} ${selected ? 'selected' : ''} ${size > 136 ? 'text-l' : size > 100 ? 'text-m' : size > 72 ? 'text-s' : ''} ${className}`}
      style={{ '--e': ENERGY_COLOR[card.energyType], ...style } as React.CSSProperties}
      role={act ? 'button' : undefined}
      tabIndex={act ? 0 : undefined}
      aria-label={`${card.name}. Coste ${cost}. ${card.description}`}
      aria-pressed={onClick ? selected : undefined}
      onClick={act ? click : undefined}
      onKeyDown={act ? e => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); act(); } } : undefined}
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
        <div className="card-text">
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
