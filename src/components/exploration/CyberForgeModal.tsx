import React from 'react';
import { ArrowRight, Coins, Crosshair, HelpCircle } from 'lucide-react';
import { useGame } from '../../engine/GameContext';
import { upgradeCard } from '../../data/cards';
import { ENCHANTMENTS } from '../../data/enchantments';
import { RARITY_COLOR, RARITY_LABEL } from '../../data/labels';
import type { Card, EnchantmentDefinition, Weapon } from '../../types/game';
import { implantArt, weaponArt } from '../../art/artPaths';
import { ArtImage } from '../common/ArtImage';
import { LucideIcon } from '../common/LucideIcon';
import { Scene } from '../common/Scene';
import { STATUS_VISUALS } from '../common/statusVisuals';
import { CardView } from '../combat/CardView';
import { RunBar } from './RunBar';
import { BenchSide } from './BenchSide';

type Tab = 'buy' | 'upgrade' | 'enchant' | 'transform' | 'purge';
const PRICE = { upgrade: 35, purge: 45, enchant: 50, transform: 30, weapon: 90 };
const MIN_DECK = 4;

const Price: React.FC<{ value: number; ok: boolean }> = ({ value, ok }) => <span className={`price num ${ok ? '' : 'no'}`}><Coins />{value}</span>;

const WeaponSheet: React.FC<{ weapon: Weapon; label: string }> = ({ weapon, label }) => {
  const st = weapon.statusType ? STATUS_VISUALS[weapon.statusType] : undefined;
  const facts = [weapon.damage && `${weapon.damage} de daño${weapon.pierce ? ' perforante' : ''}`, weapon.shield && `${weapon.shield} de escudo`, st && `${st.label} ${weapon.statusValue ?? 0}`, weapon.heal && `${weapon.heal} de curación`, `${weapon.energyCost} de energía`, `recarga de ${weapon.cooldown} ${weapon.cooldown === 1 ? 'turno' : 'turnos'}`].filter(Boolean).join(', ');
  return <div className="weapon-sheet"><div className="offer-art"><ArtImage sources={weaponArt(weapon.id)} alt="" fallback={<LucideIcon name={weapon.icon} fallback={Crosshair} />} /></div><div><small>{label}</small><b>{weapon.name}</b><p>{weapon.description}</p><small>{facts}</small></div></div>;
};

export const CyberForgeModal: React.FC = () => {
  const game = useGame();
  const { credits, deck, implants, corruptionLevel, shopInventory, selectedClass, getEnchantmentOffers, leaveRestOrShop } = game;
  const [tab, setTab] = React.useState<Tab>('buy');
  const [cardId, setCardId] = React.useState<string | null>(null);
  const [offers, setOffers] = React.useState<EnchantmentDefinition[]>([]);
  const [result, setResult] = React.useState<Card | null>(null);
  const waiting = React.useRef<Set<string> | null>(null);

  const rate = corruptionLevel >= 3 ? 1.3 : 1;
  const cost = (base: number) => Math.round(base * rate);
  const card = deck.find(c => c.id === cardId);
  const weapon = shopInventory?.weapon ?? null;
  const pick = (t: Tab) => { setTab(t); setCardId(null); setResult(null); };

  // Offers are rolled once per card and visit and persisted by the context.
  React.useEffect(() => { setOffers(tab === 'enchant' && cardId ? getEnchantmentOffers(cardId) : []); }, [tab, cardId]); // eslint-disable-line react-hooks/exhaustive-deps
  // The transformed card is a new instance: it is the id that was not there before.
  React.useEffect(() => {
    if (!waiting.current) return;
    const made = deck.find(c => !waiting.current!.has(c.id));
    if (made) { setResult(made); waiting.current = null; setCardId(null); }
  }, [deck]);

  const can: Record<Exclude<Tab, 'buy'>, (c: Card) => string | null> = {
    upgrade: c => (c.type === 'MALWARE' ? 'El malware no se mejora' : (c.level || 0) >= 2 ? 'Ya está al máximo' : null),
    enchant: c => (c.type === 'MALWARE' ? 'El malware no se encanta' : c.enchantment ? `Ya tiene ${ENCHANTMENTS[c.enchantment]?.name}` : null),
    transform: () => null,
    purge: () => (deck.length <= MIN_DECK ? `Tu mazo no puede bajar de ${MIN_DECK} cartas` : null)
  };
  const intro: Record<Exclude<Tab, 'buy'>, string> = {
    upgrade: 'Elige una carta y verás cómo queda mejorada.',
    enchant: 'Cada carta admite un solo encantamiento permanente. Elige una para ver lo que ofrece el taller.',
    transform: 'La carta se funde y sale otra al azar de la misma rareza. Pierde su nivel y su encantamiento.',
    purge: 'Quitar una carta débil hace que robes antes las buenas.'
  };

  return (
    <main className="screen forge">
      <Scene name="forge" sector={2} shade="center" still />
      <RunBar title="Forja clandestina" subtitle={rate > 1 ? 'Precios un 30% más altos por la dificultad' : 'Todo tiene un precio'} />
      <div className="forge-tabs"><div className="tabs" role="tablist" aria-label="Servicios de la forja">
        <button role="tab" aria-selected={tab === 'buy'} onClick={() => pick('buy')}>Comprar</button>
        <button role="tab" aria-selected={tab === 'upgrade'} onClick={() => pick('upgrade')}>Mejorar <Price value={cost(PRICE.upgrade)} ok /></button>
        <button role="tab" aria-selected={tab === 'enchant'} onClick={() => pick('enchant')}>Encantar <Price value={cost(PRICE.enchant)} ok /></button>
        <button role="tab" aria-selected={tab === 'transform'} onClick={() => pick('transform')}>Transformar <Price value={cost(PRICE.transform)} ok /></button>
        <button role="tab" aria-selected={tab === 'purge'} onClick={() => pick('purge')}>Eliminar <Price value={cost(PRICE.purge)} ok /></button>
      </div><button className="btn" onClick={leaveRestOrShop}>Salir</button></div>

      {tab === 'buy' ? (
        <div className="shop">
          <section className="shop-cards">{(shopInventory?.cards ?? []).map(c => { const price = cost(c.costInShop || 40), ok = credits >= price; return (
            <div key={c.id}><CardView card={c} dimmed={!ok} /><button className="btn-ghost buy" disabled={!ok} aria-label={`Comprar ${c.name} por ${price} créditos`} onClick={() => game.buyCardInShop(c)}><Price value={price} ok={ok} /></button></div>); })}</section>
          <section className="shop-side">
            {(shopInventory?.implants ?? []).map(imp => { const price = cost(imp.costInShop || 75), own = implants.some(i => i.id === imp.id), ok = credits >= price && !own; return (
              <article key={imp.id} className="ware frame" style={{ '--rar': RARITY_COLOR[imp.rarity] } as React.CSSProperties}>
                <div className="offer-art"><ArtImage sources={implantArt(imp.id)} alt="" fallback={<LucideIcon name={imp.icon} />} /></div>
                <div><b>{imp.name}</b><small className="rar">Implante, {RARITY_LABEL[imp.rarity].toLowerCase()}</small><p>{imp.description}</p></div>
                <button className="btn-ghost buy" disabled={!ok} aria-label={`Comprar ${imp.name}`} onClick={() => game.buyImplantInShop(imp)}>{own ? 'Instalado' : <Price value={price} ok={ok} />}</button>
              </article>); })}
            {weapon && <article className="ware ware-arms frame"><WeaponSheet weapon={weapon} label="Arma a la venta" />{selectedClass?.weapon && <WeaponSheet weapon={selectedClass.weapon} label="Sustituye a la tuya" />}
              <button className="btn-ghost buy" disabled={credits < cost(weapon.costInShop ?? PRICE.weapon)} onClick={() => game.buyWeaponInShop(weapon.id)}>Equipar <Price value={cost(weapon.costInShop ?? PRICE.weapon)} ok={credits >= cost(weapon.costInShop ?? PRICE.weapon)} /></button></article>}
            {!shopInventory && <p className="soft">El contrabandista no tiene nada hoy.</p>}
          </section>
        </div>
      ) : (
        <div className="bench">
          <div className="bench-deck card-grid">{deck.map(c => { const why = can[tab](c); return <div key={c.id} data-tip={why ? `${c.name}|${why}.` : undefined}><CardView card={c} dimmed={!!why} selected={c.id === cardId} onClick={why ? undefined : () => { setCardId(c.id); setResult(null); }} /></div>; })}</div>
          <BenchSide picked={result?.id ?? cardId}>
            {result ? <><h2>La fundición te devuelve</h2><CardView card={result} /><p className="soft">Ya está en tu mazo.</p></>
              : !card ? <p className="soft">{intro[tab]}</p>
              : tab === 'upgrade' ? <><div className="versus"><CardView card={card} /><ArrowRight /><CardView card={upgradeCard({ ...card })} /></div><button className="btn" disabled={credits < cost(PRICE.upgrade)} onClick={() => game.upgradeCardInDeck(card.id)}>Mejorar <Price value={cost(PRICE.upgrade)} ok /></button></>
              : tab === 'purge' ? <><CardView card={card} /><p className="soft">Desaparece del mazo para siempre.</p><button className="btn danger" disabled={credits < cost(PRICE.purge)} onClick={() => { if (game.removeCardFromDeck(card.id)) setCardId(null); }}>Eliminar <Price value={cost(PRICE.purge)} ok /></button></>
              : tab === 'transform' ? <><div className="versus"><CardView card={card} /><ArrowRight /><div className="mystery" style={{ '--rar': RARITY_COLOR[card.rarity] } as React.CSSProperties}><HelpCircle /><span>{RARITY_LABEL[card.rarity]}</span></div></div><p className="soft">El resultado es aleatorio y no se puede deshacer.</p><button className="btn" disabled={credits < cost(PRICE.transform)} onClick={() => { waiting.current = new Set(deck.map(c => c.id)); if (!game.transformCardInDeck(card.id)) waiting.current = null; }}>Fundir <Price value={cost(PRICE.transform)} ok /></button></>
              : <><CardView card={card} />{offers.length ? offers.map(o => <button key={o.id} className="enchant" disabled={credits < cost(PRICE.enchant)} onClick={() => { if (game.enchantCardInDeck(card.id, o.id)) setCardId(null); }}><LucideIcon name={o.icon} /><span><b>{o.name}</b>{o.description}</span></button>) : <p className="soft">Ningún encantamiento del taller sirve para esta carta.</p>}</>}
            {card && credits < cost(PRICE[tab]) && <p className="no-credits">Te faltan {cost(PRICE[tab]) - credits} créditos.</p>}
          </BenchSide>
        </div>
      )}
    </main>
  );
};
