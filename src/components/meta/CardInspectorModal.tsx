import React from 'react';
import { useGame } from '../../engine/GameContext';
import { CardView } from '../combat/CardView';
import { GLOSSARY, GlossaryEntry } from '../../data/glossary';
import { upgradeCard } from '../../data/cards';
import { ENCHANTMENTS } from '../../data/enchantments';
import { StatusEffectType, ConditionType, DeployableSpec } from '../../types/game';
import { X, Sparkles, BookOpen, ArrowUpCircle, Users, Swords, Bot } from 'lucide-react';
import { STATUS_VISUALS } from '../common/statusVisuals';
import { LucideIcon } from '../common/LucideIcon';

const TARGET_LABELS: Record<string, string> = {
  ENEMY: 'Objetivo seleccionado',
  ALL_ENEMIES: 'Todos los enemigos (ÁREA)',
  SELF: 'Uno mismo'
};

const CONDITION_LABELS: Record<ConditionType, string> = {
  TARGET_SHIELDED: 'si el objetivo tiene escudo',
  TARGET_BURNING: 'si el objetivo está en llamas',
  TARGET_CORRODED: 'si el objetivo está corroído',
  TARGET_SHOCKED: 'si el objetivo está electrificado',
  TARGET_LOW_HP: 'si el objetivo está herido',
  SELF_LOW_HP: 'si tú estás herido'
};

const statusName = (type: StatusEffectType) => STATUS_VISUALS[type]?.label || type;

/** Human-readable summary of what a deployed unit does on each of its turns. */
const describeDeployable = (spec: DeployableSpec): string => {
  const parts: string[] = [];
  if (spec.shieldPerTurn) parts.push(`${spec.shieldPerTurn} de Escudo`);
  if (spec.healPerTurn) parts.push(`${spec.healPerTurn} de curación`);
  if (spec.damagePerTurn) parts.push(`${spec.damagePerTurn} de daño al objetivo`);
  if (spec.targetStatusPerTurn) {
    parts.push(`${statusName(spec.targetStatusPerTurn.type)} ${spec.targetStatusPerTurn.value} al objetivo`);
  }
  if (spec.selfStatusPerTurn) {
    parts.push(`${statusName(spec.selfStatusPerTurn.type)} ${spec.selfStatusPerTurn.value} a ti`);
  }
  return parts.length > 0 ? parts.join(', ') : 'sin efecto por turno';
};

export const CardInspectorModal: React.FC = () => {
  const { inspectedCard, closeCardInspector } = useGame();

  if (!inspectedCard) return null;

  // Extract relevant keywords and statuses from the card
  const relevantEntries: GlossaryEntry[] = [];

  // Energy Affinity entry
  if (GLOSSARY[inspectedCard.energyType]) {
    relevantEntries.push(GLOSSARY[inspectedCard.energyType]);
  }

  // Area-of-effect mechanic
  if (inspectedCard.target === 'ALL_ENEMIES' && GLOSSARY.AREA) {
    relevantEntries.push(GLOSSARY.AREA);
  }

  // Keywords entries
  inspectedCard.keywords?.forEach(kw => {
    if (GLOSSARY[kw] && !relevantEntries.some(e => e.id === kw)) {
      relevantEntries.push(GLOSSARY[kw]);
    }
  });

  // Statuses applied entries
  inspectedCard.statusesApplied?.forEach(st => {
    if (GLOSSARY[st.type] && !relevantEntries.some(e => e.id === st.type)) {
      relevantEntries.push(GLOSSARY[st.type]);
    }
  });

  // Self statuses entries
  inspectedCard.selfStatusesApplied?.forEach(st => {
    if (GLOSSARY[st.type] && !relevantEntries.some(e => e.id === st.type)) {
      relevantEntries.push(GLOSSARY[st.type]);
    }
  });

  // Upgrade preview: never assume multiplicative scaling — ask the data layer.
  const nextLevelPreview = upgradeCard({ ...inspectedCard });
  const isMaxLevel = (inspectedCard.level || 0) >= 2;

  const hits = Math.max(1, inspectedCard.hits || 1);
  const isArea = inspectedCard.target === 'ALL_ENEMIES';
  // v4: the enchantment baked into this instance and the unit it deploys.
  const enchantment = inspectedCard.enchantment ? ENCHANTMENTS[inspectedCard.enchantment] : undefined;
  const deployable = inspectedCard.deployable;
  const executeThreshold = inspectedCard.keywords?.includes('EXECUTE')
    ? Math.round((inspectedCard.executeThreshold ?? 0.3) * 100)
    : null;
  const cb = inspectedCard.conditionalBonus;
  const conditionThreshold = cb?.threshold !== undefined ? Math.round(cb.threshold * 100) : 50;

  const statLines: Array<{ label: string; value: string; delta?: string }> = [];
  const fmtDelta = (current?: number, next?: number, suffix = '') => {
    if (isMaxLevel) return undefined;
    const c = current || 0;
    const n = next || 0;
    return n !== c ? `+${n - c}${suffix}` : undefined;
  };

  if (inspectedCard.damage) {
    statLines.push({
      label: hits > 1 ? `Daño por impacto (×${hits} impactos)` : 'Daño',
      value: hits > 1 ? `${inspectedCard.damage} × ${hits} = ${inspectedCard.damage * hits}` : `${inspectedCard.damage}`,
      delta: fmtDelta(inspectedCard.damage, nextLevelPreview.damage)
    });
  }
  if (inspectedCard.shield) {
    statLines.push({
      label: 'Escudo',
      value: `${inspectedCard.shield}`,
      delta: fmtDelta(inspectedCard.shield, nextLevelPreview.shield)
    });
  }
  if (inspectedCard.heal) {
    statLines.push({
      label: inspectedCard.heal > 0 ? 'Curación' : 'Sacrificio de vida',
      value: `${Math.abs(inspectedCard.heal)}${inspectedCard.healOnlyWhenLowHp ? ' (solo con vida baja)' : ''}`,
      delta: fmtDelta(Math.abs(inspectedCard.heal), Math.abs(nextLevelPreview.heal || 0))
    });
  }
  if (inspectedCard.healOnKill) {
    statLines.push({ label: 'Curación al matar', value: `${inspectedCard.healOnKill}` });
  }
  if (inspectedCard.drawCards) {
    statLines.push({
      label: 'Cartas robadas',
      value: `${inspectedCard.drawCards}`,
      delta: fmtDelta(inspectedCard.drawCards, nextLevelPreview.drawCards)
    });
  }
  if (inspectedCard.energyGain) {
    statLines.push({ label: 'Energía obtenida', value: `${inspectedCard.energyGain}` });
  }
  if (inspectedCard.statusesApplied?.length) {
    statLines.push({
      label: 'Estados al objetivo',
      value: inspectedCard.statusesApplied.map(s => `${statusName(s.type)} ${s.value}`).join(', ')
    });
  }
  if (inspectedCard.selfStatusesApplied?.length) {
    statLines.push({
      label: 'Estados propios',
      value: inspectedCard.selfStatusesApplied.map(s => `${statusName(s.type)} ${s.value}`).join(', ')
    });
  }
  if (inspectedCard.comboBonus) {
    const parts: string[] = [];
    if (inspectedCard.comboBonus.damage) parts.push(`+${inspectedCard.comboBonus.damage} daño por impacto`);
    if (inspectedCard.comboBonus.shield) parts.push(`+${inspectedCard.comboBonus.shield} escudo`);
    if (inspectedCard.comboBonus.draw) parts.push(`+${inspectedCard.comboBonus.draw} carta(s)`);
    statLines.push({
      label: 'COMBO (si ya jugaste otra carta este turno)',
      value: parts.join(', ') || '—'
    });
  }
  if (cb) {
    const parts: string[] = [];
    if (cb.bonusDamage) parts.push(`+${cb.bonusDamage} daño`);
    if (cb.multiplier) parts.push(`×${cb.multiplier} daño`);
    const conditionText = CONDITION_LABELS[cb.condition] || cb.condition;
    const withThreshold =
      cb.condition === 'TARGET_LOW_HP' || cb.condition === 'SELF_LOW_HP'
        ? `${conditionText} (por debajo del ${conditionThreshold}% de vida)`
        : conditionText;
    statLines.push({ label: 'Bono condicional', value: `${parts.join(' y ') || '—'} ${withThreshold}` });
  }
  if (executeThreshold !== null) {
    statLines.push({
      label: 'EXECUTE',
      value: `Daño ×2 si el objetivo está por debajo del ${executeThreshold}% de vida`
    });
  }
  if (deployable) {
    statLines.push({
      label: `Unidad desplegada (${deployable.turns} turnos)`,
      value: `${deployable.name}: ${describeDeployable(deployable)}`
    });
  }
  if (enchantment) {
    statLines.push({
      label: 'Encantamiento',
      value: `${enchantment.name}: ${enchantment.description}`
    });
  }

  return (
    <div 
      onClick={closeCardInspector}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-in fade-in duration-200"
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[90vh] bg-gradient-to-b from-[#0e1424] via-slate-950 to-black border-2 border-cyan-500/70 rounded-2xl shadow-[0_0_50px_rgba(0,240,255,0.3)] flex flex-col overflow-hidden"
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-cyan-500/30 bg-slate-900/80">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-cyan-950 border border-cyan-400 text-cyan-300">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold font-cyber text-slate-100 tracking-wider">
                ANÁLISIS TÁCTICO DE HABILIDAD
              </h3>
              <p className="text-[11px] font-mono text-cyan-400">
                Desglose detallado de mecánicas, efectos y escalado (Estilo Dawncaster)
              </p>
            </div>
          </div>

          <button
            onClick={closeCardInspector}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body: Left Card Showcase, Right Glossary Breakdown */}
        <div className="flex-1 p-6 overflow-y-auto flex flex-col md:flex-row items-center md:items-start gap-6">
          {/* Left: Holographic Card Preview & Upgrade Status */}
          <div className="flex flex-col items-center gap-3 shrink-0">
            <span className="text-[10px] font-mono tracking-widest text-slate-400 uppercase">
              Estado Actual (Nivel {inspectedCard.level})
            </span>
            <CardView card={inspectedCard} isPlayable={false} />

            {/* Next Upgrade Stats Diff Preview */}
            <div className="w-48 p-3 rounded-xl bg-slate-950/80 border border-amber-500/40 text-xs font-mono">
              <div className="flex items-center gap-1 text-amber-400 font-bold mb-1">
                <ArrowUpCircle className="w-3.5 h-3.5" />
                <span>{isMaxLevel ? 'Mejora en Forja:' : 'Mejora en Forja (+1):'}</span>
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">
                {isMaxLevel ? inspectedCard.description : nextLevelPreview.description}
              </p>
              {isMaxLevel && (
                <span className="mt-1 text-[9px] text-cyan-400 block font-bold">
                  ★ Carta al Nivel Máximo
                </span>
              )}
            </div>
          </div>

          {/* Right: Technical sheet + Glossary Definition Cards */}
          <div className="flex-1 w-full space-y-3">
            {/* Technical breakdown */}
            <div className="p-3.5 rounded-xl bg-slate-900/90 border border-cyan-500/30 shadow">
              <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-300 mb-2 flex items-center gap-1.5">
                <Swords className="w-3.5 h-3.5" />
                <span>Ficha Técnica</span>
              </h4>

              <div className="flex flex-wrap items-center gap-1.5 mb-2">
                <span className="px-2 py-0.5 rounded border border-slate-700 bg-slate-950 text-[10px] font-mono text-slate-300">
                  {inspectedCard.type}
                </span>
                <span className="px-2 py-0.5 rounded border border-slate-700 bg-slate-950 text-[10px] font-mono text-slate-300">
                  {inspectedCard.rarity}
                </span>
                <span className="px-2 py-0.5 rounded border border-slate-700 bg-slate-950 text-[10px] font-mono text-slate-300">
                  Coste {inspectedCard.energyCost}
                </span>
                <span
                  className={`px-2 py-0.5 rounded border text-[10px] font-mono flex items-center gap-1 ${
                    isArea
                      ? 'border-amber-500/60 bg-amber-950/70 text-amber-300 font-bold'
                      : 'border-slate-700 bg-slate-950 text-slate-300'
                  }`}
                >
                  {isArea && <Users className="w-2.5 h-2.5" />}
                  {TARGET_LABELS[inspectedCard.target] || inspectedCard.target}
                </span>
                {hits > 1 && (
                  <span className="px-2 py-0.5 rounded border border-red-500/60 bg-red-950/70 text-red-300 text-[10px] font-mono font-bold">
                    {hits} impactos
                  </span>
                )}
                {deployable && (
                  <span
                    className="px-2 py-0.5 rounded border border-emerald-500/60 bg-emerald-950/70 text-emerald-300 text-[10px] font-mono font-bold flex items-center gap-1"
                    title={`Despliega ${deployable.name} durante ${deployable.turns} turno(s)`}
                  >
                    <LucideIcon name={deployable.icon} fallback={Bot} className="w-2.5 h-2.5" />
                    {deployable.name}
                  </span>
                )}
                {enchantment && (
                  <span
                    className="px-2 py-0.5 rounded border border-violet-500/60 bg-violet-950/70 text-violet-300 text-[10px] font-mono font-bold flex items-center gap-1"
                    title={enchantment.description}
                  >
                    <LucideIcon name={enchantment.icon} fallback={Sparkles} className="w-2.5 h-2.5" />
                    {enchantment.name}
                  </span>
                )}
              </div>

              {statLines.length === 0 ? (
                <p className="text-[11px] font-mono text-slate-400">
                  Esta carta no tiene valores numéricos: consulta su descripción.
                </p>
              ) : (
                <div className="space-y-1">
                  {statLines.map((line) => (
                    <div
                      key={line.label}
                      className="flex items-start justify-between gap-3 text-[11px] font-mono border-b border-slate-800/70 pb-1 last:border-0"
                    >
                      <span className="text-slate-400">{line.label}</span>
                      <span className="text-right text-slate-100 font-bold">
                        {line.value}
                        {line.delta && (
                          <span className="ml-1.5 text-amber-400">({line.delta} al mejorar)</span>
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>Glosario de Mecánicas y Efectos Asociados:</span>
            </h4>

            {relevantEntries.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 text-xs font-mono text-slate-400 text-center">
                Esta carta no contiene palabras clave complejas. Aplica directamente sus valores de daño o defensa.
              </div>
            ) : (
              relevantEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 shadow transition hover:border-cyan-500/50"
                  style={{ borderLeftWidth: '4px', borderLeftColor: entry.color }}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span 
                      className="text-xs font-bold font-cyber"
                      style={{ color: entry.color }}
                    >
                      {entry.name}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold bg-slate-950 border border-slate-700 text-slate-400">
                      {entry.tag}
                    </span>
                  </div>
                  <p className="text-xs font-mono text-slate-300 leading-relaxed">
                    {entry.description}
                  </p>
                </div>
              ))
            )}

            {/* Quick Tip */}
            <div className="p-3 rounded-xl bg-cyan-950/30 border border-cyan-500/20 text-[11px] font-mono text-cyan-300/90 leading-relaxed mt-4">
              💡 <strong>Consejo Táctico:</strong> Puedes mantener presionado cualquier naipe o hacer clic derecho en cualquier momento para abrir este panel de información técnica.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
