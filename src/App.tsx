import React from 'react';
import { GameProvider, useGame } from './engine/GameContext';
import { ClassSelectModal } from './components/meta/ClassSelectModal';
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

const StoryEventModal = React.lazy(() => import('./components/exploration/StoryEventModal').then(m => ({ default: m.StoryEventModal })));
const CombatScreen = React.lazy(() => import('./components/combat/CombatScreen').then(m => ({ default: m.CombatScreen })));
const CyberForgeModal = React.lazy(() => import('./components/exploration/CyberForgeModal').then(m => ({ default: m.CyberForgeModal })));
const VictoryModal = React.lazy(() => import('./components/meta/VictoryModal').then(m => ({ default: m.VictoryModal })));

class SignalBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) return <main className="bridge-shell"><div className="signal-label">Interrupción de señal</div><h1 className="text-3xl my-5">La interfaz necesita reconectarse.</h1><p className="muted-copy">El último guardado permanece en este navegador. Recarga para intentar continuar la incursión.</p><button className="signal-button mt-5" onClick={() => window.location.reload()}>Reconectar</button></main>;
    return this.props.children;
  }
}

const MainView: React.FC = () => {
  const { screen, saveWarning } = useGame();

  return (
    <div className="min-h-screen bg-[#04060a] text-slate-100 font-cyber selection:bg-cyan-500 selection:text-black">
      {/* Active Screen */}
      {saveWarning && <p role="alert" className="save-warning">{saveWarning}</p>}
      {screen === 'CLASS_SELECT' && <ClassSelectModal />}
      {screen === 'SECTOR_MAP' && <SectorMapView />}
      {screen === 'COMBAT' && <CombatScreen />}
      {screen === 'EVENT' && <StoryEventModal />}
      {screen === 'MERCHANT' && <CyberForgeModal />}
      {screen === 'REST' && <RestStationModal />}
      {screen === 'REWARD' && <RewardModal />}
      {screen === 'LEVEL_UP' && <LevelUpModal />}
      {screen === 'GAME_OVER' && <GameOverModal />}
      {screen === 'VICTORY' && <VictoryModal />}

      {/* Global Inspector Modals */}
      <Settings hideTrigger={screen === 'COMBAT' || screen === 'CLASS_SELECT' || screen === 'SECTOR_MAP'} />
      <DeckInspectorModal />
      <ImplantsModal />
      <QuantumTerminalModal />
      <CardInspectorModal />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <SignalBoundary><GameProvider>
      <React.Suspense fallback={<main className="bridge-shell"><p className="signal-label">Restableciendo enlace…</p></main>}><MainView /></React.Suspense>
    </GameProvider></SignalBoundary>
  );
};

export default App;
