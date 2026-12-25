import React from 'react';
import { BatteryCharging, Check, ChevronRight, Flame, Hammer, Lock, Orbit, Radio, Skull, Swords, TriangleAlert } from 'lucide-react';
import { useGame } from '../../engine/GameContext';
import type { NodeType, SectorNode } from '../../types/game';
import { canLeaveFloor, generateFloorChoices, sectorById, sectorPlace } from '../../data/sectors';
import { sectorPosition, storyOfSector } from '../../data/stories';
import { DESCENT_HINT, PROLOGUE_STOPS, dockLine, isPrologue } from '../../data/prologue';
import { getEncounter } from '../../data/encounters';
import { ENEMY_DATABASE } from '../../data/enemies';
import { ALERT_PERCENT_PER_LEVEL } from '../../data/encounters';
import { createRng, hashSeed } from '../../engine/rng';
import { enemyArt, enemyCutout, scene, sectorBackdrop } from '../../art/artPaths';
import { ArtImage } from '../common/ArtImage';
import { Scene } from '../common/Scene';
import type { IconComponent } from '../common/LucideIcon';
import { RunBar } from './RunBar';
import { PactPanel } from './PactPanel';
import { DockVoice } from './DockVoice';

const NODE: Record<NodeType, { Icon: IconComponent; label: string }> = {
  COMBAT: { Icon: Swords, label: 'Combate' }, ELITE: { Icon: Flame, label: 'Élite' }, BOSS: { Icon: Skull, label: 'Jefe' },
  EVENT: { Icon: Radio, label: 'Señal' }, MERCHANT: { Icon: Hammer, label: 'Forja' }, REST: { Icon: BatteryCharging, label: 'Descanso' }
};
const raisesAlert = (t: NodeType) => t === 'COMBAT' || t === 'ELITE' || t === 'EVENT';

const NodeArt: React.FC<{ node: SectorNode; sector: number }> = ({ node, sector }) => {
  if (node.encounterId) {
    const ids = getEncounter(node.encounterId).enemyIds;
    return (
      <div className={`node-art foes-${ids.length}`}>
        <ArtImage sources={sectorBackdrop(sector)} alt="" lazy={false} className="node-bg" />
        <div className="node-foes">{ids.map((id, i) => { const cut = enemyCutout(id); return cut ? <img key={i} src={cut} alt="" /> : <ArtImage key={i} sources={enemyArt(id)} alt="" lazy={false} />; })}</div>
      </div>
    );
  }
  const painted = scene(node.type === 'REST' ? 'rest' : node.type === 'MERCHANT' ? 'forge' : `map_${sector}`);
  return <div className={`node-art ${node.type === 'EVENT' ? 'unknown' : ''}`}><ArtImage sources={[...(painted ? [painted] : []), ...sectorBackdrop(sector)]} alt="" lazy={false} className="node-bg" />{node.type === 'EVENT' && <Radio className="node-signal" />}</div>;
};

export const SectorMapView: React.FC = () => {
  const { currentSectorId, currentFloor, floorChoices, selectNode, advanceToNextFloor, seed, corruptionLevel, storyFlags, pactChoices, skipPrologue } = useGame();
  const [pactOpen, setPactOpen] = React.useState(false);
  const sector = sectorById(currentSectorId);
  const dock = isPrologue(currentSectorId);
  const done = floorChoices.some(n => n.isCompleted);
  const mayLeave = canLeaveFloor(currentSectorId, floorChoices);
  const firstDescent = currentSectorId === 1 && currentFloor === 1 && !done && storyFlags.dockVoice !== undefined;
  const place = sectorPosition(currentSectorId), story = storyOfSector(currentSectorId);
  const briefing = !dock && story.dynamics.length > 0 && place.index === 1 && currentFloor === 1 && !done;
  const left = floorChoices.filter(n => !n.isCompleted && !n.isLocked);
  const groups = floorChoices.map(n => n.exclusiveGroup).filter(Boolean);
  const exclusive = groups.length > new Set(groups).size;

  // Future floors come from the same seeded generator that will build them, so
  // the route never lies. Only the kind of stop is shown: names stay a surprise,
  // and story choices may still change which signal waits at a stop.
  const route = React.useMemo(() => Array.from({ length: sector.totalFloors }, (_, i) => {
    const floor = i + 1;
    const nodes = floor === currentFloor ? floorChoices : generateFloorChoices(currentSectorId, floor, createRng(hashSeed(seed, currentSectorId, floor)), corruptionLevel, storyFlags);
    return { floor, types: nodes.map(n => n.type) };
  }), [currentSectorId, currentFloor, floorChoices, seed, corruptionLevel, storyFlags, sector.totalFloors]);
  const boss = dock ? undefined : ENEMY_DATABASE[getEncounter(generateFloorChoices(currentSectorId, 6, createRng(hashSeed(seed, currentSectorId, 6)), corruptionLevel, storyFlags)[0].encounterId!).enemyIds[0]];

  return (
    <main className="screen map">
      <Scene name={`map_${currentSectorId}`} sector={currentSectorId} shade="center" />
      <RunBar title={sectorPlace(currentSectorId)} subtitle={dock ? `Prólogo, etapa ${currentFloor} de ${sector.totalFloors}` : `Sector ${place.index} de ${place.total}, planta ${currentFloor} de 6`} />

      <ol className="route" aria-label="Ruta del sector">
        {route.map(({ floor, types }, i) => (
          <li key={floor} className={floor < currentFloor ? 'past' : floor === currentFloor ? 'here' : 'ahead'} aria-current={floor === currentFloor ? 'step' : undefined}>
            {floor === 6 && boss ? <span className="route-boss" data-tip={`Jefe del sector|${boss.name}. ${boss.title}`}><ArtImage sources={enemyArt(boss.id)} alt="" lazy={false} /></span>
              : <span className="route-stop">{floor < currentFloor ? <Check /> : types.map((t, k) => { const N = NODE[t]; return <span key={k} data-tip={N.label}><N.Icon /></span>; })}</span>}
            <small>{dock ? PROLOGUE_STOPS[i] : floor === 6 ? 'Jefe' : `Planta ${floor}`}</small>
          </li>
        ))}
      </ol>

      {dock && <DockVoice key={`${currentFloor}-${mayLeave}`} {...dockLine(currentFloor, mayLeave)} />}
      {firstDescent && <DockVoice hint={DESCENT_HINT} />}
      {briefing && <aside className="brief" style={{ '--s': story.color } as React.CSSProperties} aria-label={`Reglas de ${story.name}`}>{story.dynamics.map(d => <p key={d.name}><b>{d.name}.</b> {d.text}</p>)}</aside>}

      <section className={`nodes n-${floorChoices.length + (pactChoices.length ? 1 : 0)}`} aria-label={`Destinos de la planta ${currentFloor}`}>
        {floorChoices.map((node, i) => {
          const kind = NODE[node.type];
          const locked = node.isLocked && !node.isCompleted;
          const open = !node.isCompleted && !locked;
          return (
            <button key={node.id} className={`node k-${node.type.toLowerCase()} ${node.isCompleted ? 'done' : ''} ${locked ? 'locked' : ''} rise`} style={{ '--i': i } as React.CSSProperties} disabled={!open} onClick={() => selectNode(node)}>
              <NodeArt node={node} sector={currentSectorId} />
              <span className="node-kind"><kind.Icon />{kind.label}</span>
              {done && open && raisesAlert(node.type) && <span className="node-alert" data-tip={`Sube la alerta|Ya completaste un nodo en esta planta. Los enemigos del sector ganarán otro ${ALERT_PERCENT_PER_LEVEL}% de vida y daño.`}><TriangleAlert />+1 alerta</span>}
              <span className="node-text"><strong>{node.name}</strong><span>{locked ? 'Cerrado al elegir la otra ruta.' : node.isCompleted ? 'Completado.' : node.description}</span></span>
              {(node.isCompleted || locked) && <span className="node-mark">{locked ? <Lock /> : <Check />}</span>}
            </button>
          );
        })}
        {pactChoices.length > 0 && (
          <button className="node k-pact rise" style={{ '--i': floorChoices.length } as React.CSSProperties} onClick={() => setPactOpen(true)}>
            <div className="node-art"><ArtImage sources={[...(scene('pact') ? [scene('pact')!] : []), ...sectorBackdrop(currentSectorId)]} alt="" lazy={false} className="node-bg" /></div>
            <span className="node-kind"><Orbit />Opcional</span>
            <span className="node-text"><strong>Transmisión sin origen</strong><span>Algo ofrece tecnología prohibida. Tiene un coste permanente.</span></span>
          </button>
        )}
      </section>

      <footer className="map-foot">
        {done && mayLeave ? <>
          <p>{dock ? 'Puedes parar en el camastro o subir ya.' : left.length ? 'Puedes seguir explorando esta planta o bajar a la siguiente.' : 'No queda nada más en esta planta.'}</p>
          <button className="btn big" onClick={advanceToNextFloor}>{dock ? 'Subir a la cabina' : `Bajar a la planta ${Math.min(6, currentFloor + 1)}`}<ChevronRight /></button>
        </> : <p>{exclusive ? 'Elige bien: al entrar en uno, el otro se cierra.' : currentFloor === 6 ? 'No hay más rutas. Solo queda el jefe.' : 'Elige tu próximo destino.'}</p>}
        {dock && <button className="link-btn" onClick={skipPrologue}>Saltar el prólogo</button>}
      </footer>
      {pactOpen && pactChoices.length > 0 && <PactPanel onClose={() => setPactOpen(false)} />}
    </main>
  );
};
