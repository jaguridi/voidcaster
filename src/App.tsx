import React from 'react';
import { GameProvider, useGame } from './engine/GameContext';
import { ClassSelectModal } from './components/meta/ClassSelectModal';
import { SectorMapView } from './components/exploration/SectorMapView';
import { CombatScreen } from './components/combat/CombatScreen';
import { StoryEventModal } from './components/exploration/StoryEventModal';
import { CyberForgeModal } from './components/exploration/CyberForgeModal';
import { RestStationModal } from './components/exploration/RestStationModal';
import { RewardModal } from './components/exploration/RewardModal';
import { LevelUpModal } from './components/meta/LevelUpModal';
import { GameOverModal } from './components/meta/GameOverModal';
import { VictoryModal } from './components/meta/VictoryModal';
import { DeckInspectorModal } from './components/meta/DeckInspectorModal';
import { ImplantsModal } from './components/meta/ImplantsModal';
import { QuantumTerminalModal } from './components/meta/QuantumTerminalModal';
import { CardInspectorModal } from './components/meta/CardInspectorModal';

const MainView: React.FC = () => {
  const { screen } = useGame();

  return (
    <div className="min-h-screen bg-[#04060a] text-slate-100 font-cyber selection:bg-cyan-500 selection:text-black">
      {/* Active Screen */}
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
      <DeckInspectorModal />
      <ImplantsModal />
      <QuantumTerminalModal />
      <CardInspectorModal />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <GameProvider>
      <MainView />
    </GameProvider>
  );
};

export default App;
