import React from 'react';
import { GameProvider, useGame } from './engine/GameContext';
import { TitleScreen } from './components/meta/TitleScreen';
import { SectorMapView } from './components/exploration/SectorMapView';
import { RestStationModal } from './components/exploration/RestStationModal';
import { RewardModal } from './components/exploration/RewardModal';
import { LevelUpModal } from './components/meta/LevelUpModal';
import { GameOverModal } from './components/meta/GameOverModal';
import { DeckInspectorModal } from './components/meta/DeckInspectorModal';
import { ImplantsModal } from './components/meta/ImplantsModal';
import { QuantumTerminalModal } from './components/meta/QuantumTerminalModal';
import { CardInspectorModal } from './components/meta/CardInspectorModal';
import { Settings } from './components/common/Settings';
import { Music, type Mood } from './audio/Music';
import { getExposure } from './data/resonances';
import { TipLayer } from './components/common/TipLayer';

const StoryEventModal = React.lazy(() => import('./components/exploration/StoryEventModal').then(m => ({ default: m.StoryEventModal })));
const CombatScreen = React.lazy(() => import('./components/combat/CombatScreen').then(m => ({ default: m.CombatScreen })));
const CyberForgeModal = React.lazy(() => import('./components/exploration/CyberForgeModal').then(m => ({ default: m.CyberForgeModal })));
const VictoryModal = React.lazy(() => import('./components/meta/VictoryModal').then(m => ({ default: m.VictoryModal })));

class SignalBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return <main className="screen crash"><h1>Algo ha fallado</h1><p>Tu incursión sigue guardada en este navegador. Recarga para continuarla.</p><button className="btn" onClick={() => window.location.reload()}>Recargar</button></main>;
  }
}

/** Picks the score from what is on screen. It only listens: nothing here feeds the rules. */
function useScore() {
  const { screen, currentSectorId, currentEncounter, combatState, storyFlags } = useGame();
  const exposure = getExposure(storyFlags);
  const tier = currentEncounter?.tier;
  const mood: Mood = screen === 'CLASS_SELECT' ? 'title' : screen === 'COMBAT' ? (tier === 'BOSS' ? 'boss' : tier === 'ELITE' ? 'elite' : 'combat')
    : screen === 'REST' || screen === 'MERCHANT' ? 'rest' : screen === 'GAME_OVER' ? 'defeat' : screen === 'VICTORY' ? 'victory' : 'explore';
  const sector = screen === 'CLASS_SELECT' ? 1 : currentSectorId;
  const fight = screen === 'COMBAT' ? combatState : null;
  const desperate = !!fight && fight.playerHp > 0 && fight.playerHp <= fight.playerMaxHp * .3;
  React.useEffect(() => { Music.play(mood, sector, mood === 'title' ? 0 : exposure); }, [mood, sector, exposure]);
  React.useEffect(() => { Music.setTension(desperate ? .3 : 0); }, [desperate, mood]);
}

const MainView: React.FC = () => {
  const { screen, saveWarning } = useGame();
  useScore();
  return (
    <>
      {screen === 'CLASS_SELECT' && <TitleScreen />}
      {screen === 'SECTOR_MAP' && <SectorMapView />}
      {screen === 'COMBAT' && <CombatScreen />}
      {screen === 'EVENT' && <StoryEventModal />}
      {screen === 'MERCHANT' && <CyberForgeModal />}
      {screen === 'REST' && <RestStationModal />}
      {screen === 'REWARD' && <RewardModal />}
      {screen === 'LEVEL_UP' && <LevelUpModal />}
      {screen === 'GAME_OVER' && <GameOverModal />}
      {screen === 'VICTORY' && <VictoryModal />}
      <DeckInspectorModal />
      <ImplantsModal />
      <QuantumTerminalModal />
      <CardInspectorModal />
      <Settings />
      <TipLayer />
      {saveWarning && <p role="alert" className="save-warning">{saveWarning}</p>}
    </>
  );
};

export const App: React.FC = () => (
  <SignalBoundary><GameProvider>
    <React.Suspense fallback={<main className="screen crash" aria-busy="true" />}><MainView /></React.Suspense>
  </GameProvider></SignalBoundary>
);

export default App;
