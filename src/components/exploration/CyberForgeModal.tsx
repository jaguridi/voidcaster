import React, { useEffect, useState } from 'react';
import { useGame } from '../../engine/GameContext';
import { CardView } from '../combat/CardView';
import { LucideIcon } from '../common/LucideIcon';
import { ArtImage } from '../common/ArtImage';
import { STATUS_VISUALS } from '../common/statusVisuals';
import { implantArt, weaponArt } from '../../art/artPaths';
import { ENCHANTMENTS } from '../../data/enchantments';
import { Card, CyberwareImplant, EnchantmentDefinition, Weapon } from '../../types/game';
import {
  ShoppingCart,
  Sparkles,
  Trash2,
  Coins,
  ChevronRight,
  Cpu,
  Layers,
  Wand2,
  Repeat,
  Crosshair,
  Shield,
  Timer,
  X,
  ArrowRight,
  CheckCircle2
} from 'lucide-react';

type ForgeTab = 'BUY' | 'UPGRADE' | 'PURGE' | 'ENCHANT' | 'TRANSFORM' | 'ARMORY';

/** Base prices (SPEC-v4 §1 / §5); corruption >= 3 adds 30%. */
const ENCHANT_BASE_COST = 50;
const TRANSFORM_BASE_COST = 30;
const WEAPON_BASE_COST = 90;

export const CyberForgeModal: React.FC = () => {
  const {
    credits,
    deck,
    implants,
    corruptionLevel,
    shopInventory,
    selectedClass,
    buyCardInShop,
    buyImplantInShop,
    upgradeCardInDeck,
    removeCardFromDeck,
    getEnchantmentOffers,
    enchantCardInDeck,
    transformCardInDeck,
    buyWeaponInShop,
    leaveRestOrShop
  } = useGame();

  const [activeTab, setActiveTab] = useState<ForgeTab>('BUY');

  // Enchant flow: pick a card, then one of its (persisted) offers.
  const [enchantTargetId, setEnchantTargetId] = useState<string | null>(null);
  const [offers, setOffers] = useState<EnchantmentDefinition[]>([]);

  // Transform flow: confirm, then show what came out of the fabricator.
  const [transformTargetId, setTransformTargetId] = useState<string | null>(null);
  const [pendingTransform, setPendingTransform] = useState<
    { index: number; baseId: string; ids: string[] } | null
  >(null);
  const [transformResult, setTransformResult] = useState<Card | null>(null);

  const inflation = corruptionLevel >= 3 ? 1.3 : 1.0;
  const upgradeCost = Math.round(35 * inflation);
  const purgeCost = Math.round(45 * inflation);
  const enchantCost = Math.round(ENCHANT_BASE_COST * inflation);
  const transformCost = Math.round(TRANSFORM_BASE_COST * inflation);

  // Inventory is generated once per merchant visit and persisted by GameContext.
  const shopCards: Card[] = shopInventory?.cards || [];
  const shopImplants: CyberwareImplant[] = shopInventory?.implants || [];
  const offeredWeapon: Weapon | null = shopInventory?.weapon ?? null;
  const currentWeapon = selectedClass?.weapon || null;
  const weaponCost = offeredWeapon
    ? Math.round((offeredWeapon.costInShop ?? WEAPON_BASE_COST) * inflation)
    : 0;

  const enchantTarget = deck.find((c) => c.id === enchantTargetId) || null;
  const transformTarget = deck.find((c) => c.id === transformTargetId) || null;

  // Offers are rolled once per card per visit and persisted in the shop
  // inventory, so this only reads them (never during render).
  useEffect(() => {
    if (!enchantTargetId) {
      setOffers((prev) => (prev.length === 0 ? prev : []));
      return;
    }
    const next = getEnchantmentOffers(enchantTargetId) || [];
    // Keep the previous array when the offers are the same: the context
    // rebuilds them on every call, and a fresh reference would re-render.
    setOffers((prev) =>
      prev.length === next.length && prev.every((offer, idx) => offer.id === next[idx].id)
        ? prev
        : next
    );
  }, [enchantTargetId, getEnchantmentOffers]);

  // The transformed card is a brand new instance: find it by its slot (the
  // deck keeps the position) or by the id that was not there before.
  useEffect(() => {
    if (!pendingTransform) return;
    const bySlot = deck[pendingTransform.index];
    const previous = new Set(pendingTransform.ids);
    const created =
      bySlot && bySlot.baseId !== pendingTransform.baseId && !previous.has(bySlot.id)
        ? bySlot
        : deck.find((c) => !previous.has(c.id)) ||
          (bySlot && bySlot.baseId !== pendingTransform.baseId ? bySlot : null);

    setTransformResult(created || null);
    setPendingTransform(null);
    setTransformTargetId(null);
  }, [deck, pendingTransform]);

  const handleEnchant = (enchantmentId: EnchantmentDefinition['id']) => {
    if (!enchantTargetId) return;
    if (enchantCardInDeck(enchantTargetId, enchantmentId)) {
      setEnchantTargetId(null);
    }
  };

  const handleTransform = () => {
    if (!transformTargetId) return;
    const index = deck.findIndex((c) => c.id === transformTargetId);
    if (index < 0) return;
    const snapshot = { index, baseId: deck[index].baseId, ids: deck.map((c) => c.id) };
    if (transformCardInDeck(transformTargetId)) {
      setTransformResult(null);
      setPendingTransform(snapshot);
    }
  };

  const tabs: Array<{ id: ForgeTab; label: string; Icon: typeof ShoppingCart; theme: string }> = [
    { id: 'BUY', label: 'Comprar', Icon: ShoppingCart, theme: 'amber' },
    { id: 'UPGRADE', label: `Mejorar (${upgradeCost} C)`, Icon: Sparkles, theme: 'cyan' },
    { id: 'PURGE', label: `Purgar (${purgeCost} C)`, Icon: Trash2, theme: 'rose' },
    { id: 'ENCHANT', label: `Encantar (${enchantCost} C)`, Icon: Wand2, theme: 'violet' },
    { id: 'TRANSFORM', label: `Transformar (${transformCost} C)`, Icon: Repeat, theme: 'emerald' },
    { id: 'ARMORY', label: 'Armería', Icon: Crosshair, theme: 'sky' }
  ];

  const TAB_ACTIVE: Record<string, string> = {
    amber: 'bg-amber-950/80 border-amber-500 text-amber-200 shadow-[0_0_15px_rgba(245,158,11,0.3)]',
    cyan: 'bg-cyan-950/80 border-cyan-500 text-cyan-200 shadow-[0_0_15px_rgba(0,240,255,0.3)]',
    rose: 'bg-rose-950/80 border-rose-500 text-rose-200 shadow-[0_0_15px_rgba(244,63,94,0.3)]',
    violet: 'bg-violet-950/80 border-violet-500 text-violet-200 shadow-[0_0_15px_rgba(168,85,247,0.3)]',
    emerald: 'bg-emerald-950/80 border-emerald-500 text-emerald-200 shadow-[0_0_15px_rgba(16,185,129,0.3)]',
    sky: 'bg-sky-950/80 border-sky-500 text-sky-200 shadow-[0_0_15px_rgba(56,189,248,0.3)]'
  };

  /** Weapon stat line shared by the current weapon and the offer. */
  const WeaponPanel: React.FC<{ weapon: Weapon; tone: 'current' | 'offer' }> = ({ weapon, tone }) => {
    const statusVisual = weapon.statusType ? STATUS_VISUALS[weapon.statusType] : undefined;
    return (
      <div
        className={`flex-1 min-w-0 p-3.5 rounded-xl border shadow flex flex-col gap-2 ${
          tone === 'current'
            ? 'bg-slate-900/80 border-slate-700/80'
            : 'bg-sky-950/30 border-sky-500/50'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div className="relative flex items-center justify-center w-11 h-11 rounded-lg bg-slate-950 border border-slate-700 text-cyan-300 shrink-0 overflow-hidden">
            <ArtImage
              sources={weaponArt(weapon.id)}
              alt={weapon.name}
              className="absolute inset-0 w-full h-full object-cover"
              fallback={<LucideIcon name={weapon.icon} fallback={Crosshair} className="w-5 h-5" />}
            />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold font-cyber text-slate-100 truncate">{weapon.name}</div>
            <div className="text-[10px] font-mono text-slate-400">
              {tone === 'current' ? 'Equipada ahora' : 'En stock esta visita'}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
          {!!weapon.damage && (
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-red-500/50 bg-red-950/70 text-red-200 font-bold tabular-nums">
              <Crosshair className="w-2.5 h-2.5" />
              {weapon.damage} daño{weapon.pierce ? ' (perforante)' : ''}
            </span>
          )}
          {!!weapon.shield && (
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-cyan-500/50 bg-cyan-950/70 text-cyan-200 font-bold tabular-nums">
              <Shield className="w-2.5 h-2.5" />
              {weapon.shield} escudo
            </span>
          )}
          {statusVisual && (
            <span
              className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border font-bold tabular-nums ${statusVisual.classes}`}
            >
              <statusVisual.Icon className="w-2.5 h-2.5" />
              {statusVisual.label} {weapon.statusValue ?? 0}
            </span>
          )}
          {!!weapon.heal && (
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-emerald-500/50 bg-emerald-950/70 text-emerald-200 font-bold tabular-nums">
              +{weapon.heal} HP
            </span>
          )}
          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-slate-600 bg-slate-950 text-slate-300 font-bold tabular-nums">
            <Timer className="w-2.5 h-2.5" />
            Recarga {weapon.cooldown}
          </span>
          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-amber-500/50 bg-amber-950/70 text-amber-300 font-bold tabular-nums">
            {weapon.energyCost} E
          </span>
        </div>

        <p className="text-[11px] font-mono text-slate-400 leading-snug">{weapon.description}</p>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#06080e] flex flex-col justify-between py-4 px-4 relative overflow-hidden">
      {/* Background styling */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-amber-950/20 via-slate-950 to-black pointer-events-none" />

      {/* Header Bar */}
      <header className="relative z-10 w-full max-w-4xl mx-auto flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-amber-950 border border-amber-500/60 text-amber-400 shrink-0">
            <ShoppingCart className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold font-cyber text-slate-100 truncate">
              Bahía de Fabricación Clandestina
            </h1>
            <p className="text-[11px] font-mono text-slate-400">
              Mejoras de firmware, armamento de contrabando y purga de memoria {corruptionLevel >= 3 && <span className="text-rose-400 font-bold">(+30% Inflación por Corrupción)</span>}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 px-2 sm:px-3 py-1 rounded bg-amber-950/60 border border-amber-500/50 text-amber-300 font-mono text-xs font-bold shadow whitespace-nowrap">
            <Coins className="w-4 h-4 text-amber-400" />
            <span>{credits} C</span>
          </div>

          <button
            onClick={leaveRestOrShop}
            className="px-3 py-1 rounded-lg bg-slate-900 border border-slate-700 hover:border-slate-500 text-xs font-mono text-slate-300 transition flex items-center gap-1 cursor-pointer"
          >
            <span>Salir</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Mode Navigation Tabs — wraps at 390 px instead of overflowing */}
      <div className="relative z-10 w-full max-w-4xl mx-auto flex flex-wrap items-center justify-center gap-1.5 my-3">
        {tabs.map(({ id, label, Icon, theme }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`px-2.5 sm:px-4 py-2 rounded-xl font-mono text-[11px] sm:text-xs font-bold transition flex items-center gap-1.5 border cursor-pointer whitespace-nowrap ${
              activeTab === id
                ? TAB_ACTIVE[theme]
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Tab Contents */}
      <main className="relative z-10 flex-1 w-full max-w-4xl mx-auto overflow-y-auto px-2">
        {activeTab === 'BUY' && !shopInventory && (
          <div className="py-16 text-center text-sm font-mono text-slate-500">
            El inventario del contrabandista aún se está sincronizando. Vuelve a entrar a la bahía.
          </div>
        )}

        {activeTab === 'BUY' && !!shopInventory && (
          <div className="flex flex-col gap-6">
            {/* Cyberware Implants Section */}
            {shopImplants.length > 0 && (
              <div>
                <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 mb-2 flex items-center gap-1.5">
                  <Cpu className="w-4 h-4 text-cyan-400" />
                  <span>Implantes Cibernéticos Disponibles</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {shopImplants.map((imp) => {
                    const price = Math.round((imp.costInShop || 75) * inflation);
                    const canAfford = credits >= price;
                    const alreadyOwned = implants.some(i => i.id === imp.id);

                    return (
                      <div
                        key={imp.id}
                        className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-700/80 flex items-center justify-between gap-3 shadow"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="relative flex items-center justify-center w-10 h-10 rounded-lg bg-slate-950 border border-cyan-500/40 text-cyan-400 shrink-0 overflow-hidden">
                            <ArtImage
                              sources={implantArt(imp.id)}
                              alt={imp.name}
                              className="absolute inset-0 w-full h-full object-cover"
                              fallback={<LucideIcon name={imp.icon} fallback={Cpu} className="w-5 h-5" />}
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold font-cyber text-slate-100 flex items-center gap-1.5">
                              <span className="truncate">{imp.name}</span>
                              <span className="px-1.5 py-0.5 rounded border border-slate-600 bg-slate-950 text-[9px] font-mono text-slate-400 shrink-0">
                                {imp.rarity}
                              </span>
                            </div>
                            <div className="text-[11px] font-mono text-slate-400 line-clamp-2 max-w-xs">{imp.description}</div>
                          </div>
                        </div>

                        <button
                          onClick={() => buyImplantInShop(imp)}
                          disabled={!canAfford || alreadyOwned}
                          className={`px-3 py-1.5 rounded-lg border font-mono text-xs font-bold transition whitespace-nowrap ${
                            alreadyOwned
                              ? 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed'
                              : canAfford
                                ? 'bg-amber-600 hover:bg-amber-500 text-slate-950 border-amber-400 shadow cursor-pointer active:scale-95'
                                : 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed'
                          }`}
                        >
                          {alreadyOwned ? 'Adquirido' : `${price} C`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Cards Catalog */}
            <div>
              <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 mb-2 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-amber-400" />
                <span>Protocolos & Armamento a la Venta</span>
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {shopCards.map((card) => {
                  const price = Math.round((card.costInShop || 40) * inflation);
                  const canAfford = credits >= price;

                  return (
                    <div key={card.id} className="flex flex-col items-center gap-2">
                      <CardView card={card} compact />
                      <button
                        onClick={() => buyCardInShop(card)}
                        disabled={!canAfford}
                        className={`w-full py-1.5 rounded-lg border font-mono text-xs font-bold transition ${
                          canAfford
                            ? 'bg-amber-600 hover:bg-amber-500 text-slate-950 border-amber-400 shadow cursor-pointer active:scale-95'
                            : 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed'
                        }`}
                      >
                        Comprar ({price} C)
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'UPGRADE' && (
          <div>
            <p className="text-xs font-mono text-slate-400 mb-3 text-center">
              Selecciona una carta de tu mazo para aumentar permanentemente su efectividad (máximo +2).
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {deck.map((card) => {
                const isMaxLevel = (card.level || 0) >= 2;
                const canUpgrade = credits >= upgradeCost && !isMaxLevel;

                return (
                  <div key={card.id} className="flex flex-col items-center gap-2">
                    <CardView card={card} compact />
                    <button
                      onClick={() => upgradeCardInDeck(card.id)}
                      disabled={!canUpgrade}
                      className={`w-full py-1.5 rounded-lg border font-mono text-xs font-bold transition ${
                        isMaxLevel
                          ? 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed'
                          : canUpgrade
                            ? 'bg-cyan-600 hover:bg-cyan-500 text-slate-950 border-cyan-400 shadow cursor-pointer active:scale-95'
                            : 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      {isMaxLevel ? 'Nivel Máx (+2)' : `Mejorar (${upgradeCost} C)`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'PURGE' && (
          <div>
            <p className="text-xs font-mono text-slate-400 mb-3 text-center">
              Elimina permanentemente una carta obsoleta o malware infeccioso de tu mazo neural.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {deck.map((card) => {
                const canPurge = credits >= purgeCost && deck.length > 4;

                return (
                  <div key={card.id} className="flex flex-col items-center gap-2">
                    <CardView card={card} compact />
                    <button
                      onClick={() => removeCardFromDeck(card.id)}
                      disabled={!canPurge}
                      className={`w-full py-1.5 rounded-lg border font-mono text-xs font-bold transition ${
                        canPurge
                          ? 'bg-rose-600 hover:bg-rose-500 text-white border-rose-400 shadow cursor-pointer active:scale-95'
                          : 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      Purgar ({purgeCost} C)
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ---------------------------------------------------------------- */}
        {/* ENCANTAR (SPEC-v4 §1)                                            */}
        {/* ---------------------------------------------------------------- */}
        {activeTab === 'ENCHANT' && (
          <div>
            <p className="text-xs font-mono text-slate-400 mb-3 text-center">
              Graba un encantamiento permanente en una carta ({enchantCost} C). Cada carta admite
              solo uno y el malware no puede encantarse.
            </p>

            {enchantTarget ? (
              <div className="flex flex-col sm:flex-row items-start gap-4">
                <div className="flex flex-col items-center gap-2 mx-auto sm:mx-0 shrink-0">
                  <CardView card={enchantTarget} compact />
                  <button
                    onClick={() => setEnchantTargetId(null)}
                    className="w-full py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:border-slate-500 text-slate-300 font-mono text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Elegir otra carta</span>
                  </button>
                </div>

                <div className="flex-1 w-full flex flex-col gap-2.5">
                  <h3 className="text-xs font-mono uppercase tracking-widest text-violet-300 flex items-center gap-1.5">
                    <Wand2 className="w-4 h-4" />
                    <span>Encantamientos ofrecidos para {enchantTarget.name}</span>
                  </h3>

                  {offers.length === 0 ? (
                    <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 text-xs font-mono text-slate-400 text-center">
                      Ningún encantamiento del taller es compatible con esta carta.
                    </div>
                  ) : (
                    offers.map((offer) => {
                      const canAfford = credits >= enchantCost;
                      return (
                        <button
                          key={offer.id}
                          type="button"
                          onClick={() => canAfford && handleEnchant(offer.id)}
                          disabled={!canAfford}
                          aria-label={`Encantar con ${offer.name} por ${enchantCost} créditos`}
                          className={`w-full text-left p-3 rounded-xl bg-slate-900/80 border flex items-center justify-between gap-3 shadow transition ${
                            canAfford
                              ? "border-violet-700/50 hover:border-violet-400 hover:bg-violet-950/40 cursor-pointer active:scale-[0.99]"
                              : "border-slate-800 opacity-60 cursor-not-allowed"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-violet-950 border border-violet-500/50 text-violet-300 shrink-0">
                              <LucideIcon name={offer.icon} fallback={Sparkles} className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold font-cyber text-slate-100 truncate">
                                {offer.name}
                              </div>
                              <p className="text-[11px] font-mono text-slate-400 leading-snug">
                                {offer.description}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`px-3 py-1.5 rounded-lg border font-mono text-xs font-bold whitespace-nowrap ${
                              canAfford
                                ? 'bg-violet-600 text-white border-violet-300 shadow'
                                : 'bg-slate-950 border-slate-800 text-slate-600'
                            }`}
                          >
                            {enchantCost} C
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {deck.map((card) => {
                  const existing = card.enchantment ? ENCHANTMENTS[card.enchantment] : undefined;
                  const isMalware = card.type === 'MALWARE';
                  const canSelect = !existing && !isMalware && credits >= enchantCost;

                  return (
                    <div key={card.id} className="flex flex-col items-center gap-2">
                      <CardView card={card} compact />
                      <button
                        onClick={() => setEnchantTargetId(card.id)}
                        disabled={!canSelect}
                        title={existing ? `${existing.name}: ${existing.description}` : undefined}
                        className={`w-full py-1.5 rounded-lg border font-mono text-xs font-bold transition flex items-center justify-center gap-1 ${
                          canSelect
                            ? 'bg-violet-600 hover:bg-violet-500 text-white border-violet-300 shadow cursor-pointer active:scale-95'
                            : 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed'
                        }`}
                      >
                        {existing ? (
                          <>
                            <LucideIcon name={existing.icon} fallback={Sparkles} className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">Ya encantada</span>
                          </>
                        ) : isMalware ? (
                          <span>No encantable</span>
                        ) : (
                          <span>Encantar ({enchantCost} C)</span>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ---------------------------------------------------------------- */}
        {/* TRANSFORMAR (SPEC-v4 §1)                                         */}
        {/* ---------------------------------------------------------------- */}
        {activeTab === 'TRANSFORM' && (
          <div>
            <p className="text-xs font-mono text-slate-400 mb-3 text-center">
              Refunde una carta en otra distinta de la misma rareza ({transformCost} C). Se pierden
              el nivel y el encantamiento; el resultado es aleatorio.
            </p>

            {transformResult && (
              <div className="mb-4 p-3.5 rounded-2xl bg-emerald-950/30 border border-emerald-500/50 flex flex-col sm:flex-row items-center gap-4">
                <div className="flex items-center gap-2 text-emerald-300 font-mono text-xs font-bold">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Refundición completada</span>
                </div>
                <div className="flex items-center gap-3">
                  <CardView card={transformResult} compact />
                </div>
                <button
                  onClick={() => setTransformResult(null)}
                  className="sm:ml-auto px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:border-slate-500 text-slate-300 font-mono text-xs font-bold transition cursor-pointer"
                >
                  Entendido
                </button>
              </div>
            )}

            {transformTarget ? (
              <div className="max-w-md mx-auto p-4 rounded-2xl bg-slate-900/80 border border-emerald-500/50 flex flex-col items-center gap-3 shadow">
                <h3 className="text-xs font-mono uppercase tracking-widest text-emerald-300 flex items-center gap-1.5">
                  <Repeat className="w-4 h-4" />
                  <span>Confirmar refundición</span>
                </h3>

                <div className="flex items-center gap-3">
                  <CardView card={transformTarget} compact />
                  <ArrowRight className="w-5 h-5 text-emerald-400 shrink-0" />
                  <div className="w-40 h-56 rounded-xl border-2 border-dashed border-emerald-500/40 bg-slate-950/60 flex flex-col items-center justify-center gap-1 text-emerald-300/70 font-mono text-[11px] text-center px-2">
                    <Sparkles className="w-6 h-6 animate-pulse" />
                    <span>Carta desconocida de rareza {transformTarget.rarity}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 w-full">
                  <button
                    onClick={() => setTransformTargetId(null)}
                    className="flex-1 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:border-slate-500 text-slate-300 font-mono text-xs font-bold transition cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleTransform}
                    disabled={credits < transformCost}
                    className={`flex-1 py-2 rounded-lg border font-mono text-xs font-bold transition ${
                      credits >= transformCost
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-slate-950 border-emerald-300 shadow cursor-pointer active:scale-95'
                        : 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed'
                    }`}
                  >
                    Refundir ({transformCost} C)
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {deck.map((card) => {
                  const canSelect = credits >= transformCost;

                  return (
                    <div key={card.id} className="flex flex-col items-center gap-2">
                      <CardView card={card} compact />
                      <button
                        onClick={() => setTransformTargetId(card.id)}
                        disabled={!canSelect}
                        className={`w-full py-1.5 rounded-lg border font-mono text-xs font-bold transition ${
                          canSelect
                            ? 'bg-emerald-600 hover:bg-emerald-500 text-slate-950 border-emerald-300 shadow cursor-pointer active:scale-95'
                            : 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed'
                        }`}
                      >
                        Transformar ({transformCost} C)
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ---------------------------------------------------------------- */}
        {/* ARMERÍA (SPEC-v4 §5)                                             */}
        {/* ---------------------------------------------------------------- */}
        {activeTab === 'ARMORY' && (
          <div className="max-w-3xl mx-auto">
            <p className="text-xs font-mono text-slate-400 mb-3 text-center">
              El contrabandista solo trae un arma por visita. Cambiarla sustituye tu arma activa
              de forma permanente.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch gap-3">
              {currentWeapon && <WeaponPanel weapon={currentWeapon} tone="current" />}

              {offeredWeapon ? (
                <div className="flex-1 min-w-0 flex flex-col gap-2">
                  <WeaponPanel weapon={offeredWeapon} tone="offer" />
                  <button
                    onClick={() => buyWeaponInShop(offeredWeapon.id)}
                    disabled={credits < weaponCost}
                    className={`w-full py-2.5 rounded-xl border font-mono text-xs font-bold tracking-wider transition ${
                      credits >= weaponCost
                        ? 'bg-sky-600 hover:bg-sky-500 text-slate-950 border-sky-300 shadow cursor-pointer active:scale-95'
                        : 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed'
                    }`}
                  >
                    Equipar ({weaponCost} C)
                  </button>
                </div>
              ) : (
                <div className="flex-1 min-w-0 p-6 rounded-xl bg-slate-900/50 border border-slate-800 flex items-center justify-center text-center text-xs font-mono text-slate-500">
                  Sin armas en stock esta visita
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Footer Return Button */}
      <footer className="relative z-10 w-full max-w-4xl mx-auto pt-4 flex justify-center">
        <button
          onClick={leaveRestOrShop}
          className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950 font-mono font-bold text-xs tracking-wider shadow-[0_0_20px_rgba(245,158,11,0.3)] transition cursor-pointer active:scale-95 flex items-center gap-2 text-center"
        >
          <span>CONTINUAR EXPLORACIÓN DEL SECTOR</span>
          <ChevronRight className="w-4 h-4 shrink-0" />
        </button>
      </footer>
    </div>
  );
};
