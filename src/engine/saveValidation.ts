import type { ActiveRunSaveData, Card } from '../types/game';
import { PROLOGUE_SECTOR_ID } from '../data/prologue';
import { STORIES } from '../data/stories';

const SECTOR_IDS = [PROLOGUE_SECTOR_ID, ...STORIES.flatMap(s => s.sectors)];

const finite = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const cards = (x: unknown): x is Card[] => Array.isArray(x) && x.length <= 1024 && x.every(c => c && typeof c.id === 'string' && typeof c.baseId === 'string' && typeof c.name === 'string' && finite(c.energyCost));
/** Validate at the storage boundary. Invalid saves remain on disk for recovery. */
export function parseRunSave(raw: string): ActiveRunSaveData {
  const s = JSON.parse(raw) as ActiveRunSaveData;
  if (!s || s.version !== 2 || !s.selectedClass?.weapon || s.selectedClass.id !== s.classId ||
      !['SECTOR_MAP', 'COMBAT', 'EVENT', 'MERCHANT', 'REST', 'REWARD', 'LEVEL_UP'].includes(s.screen) ||
      !finite(s.seed) || !finite(s.playerHp) || !finite(s.playerMaxHp) || s.playerMaxHp <= 0 ||
      !finite(s.credits) || !SECTOR_IDS.includes(s.sectorId) || !Number.isInteger(s.floor) || s.floor < 1 || s.floor > 6 ||
      !cards(s.deck) || !Array.isArray(s.implants) || !Array.isArray(s.talents) || !Array.isArray(s.floorChoices) || !s.stats) {
    throw new Error('El guardado está incompleto o utiliza un formato incompatible. Se conserva el archivo original.');
  }
  const snap = s.combatSnapshot;
  if (snap) {
    const st = snap.state;
    if (snap.version !== 1 || !st || !finite(snap.rngCursor) || !finite(snap.summonCounter) || !finite(snap.deployableCounter) ||
        !finite(st.playerHp) || !finite(st.energy) || !finite(st.turnNumber) || !st.playerStatuses || !st.weapon || !st.characterClass ||
        !cards(st.hand) || !cards(st.drawPile) || !cards(st.discardPile) || !cards(st.exhaustPile) ||
        !Array.isArray(st.enemies) || !Array.isArray(st.defeatedEnemies) || !Array.isArray(st.deployables) ||
        !st.enemies.every(e => e && finite(e.hp) && e.statuses && Array.isArray(e.intentSequence) && e.intentSequence.length > 0 && e.currentIntent)) {
      throw new Error('El estado de combate guardado está incompleto. Se conserva para recuperación.');
    }
    const ids = [...st.hand, ...st.drawPile, ...st.discardPile, ...st.exhaustPile].map(c => c.id);
    if (new Set(ids).size !== ids.length) throw new Error('El guardado contiene cartas duplicadas entre pilas.');
    const phase = snap.pendingPhase;
    if (phase && (!Array.isArray(phase.actorIds) || !Number.isInteger(phase.index) || phase.index < 0 || phase.index > phase.actorIds.length || !['ACTORS', 'NEXT_TURN'].includes(phase.stage))) throw new Error('La fase enemiga guardada es inválida.');
    if (!st.isPlayerTurn && !st.isCombatOver && !phase) throw new Error('Falta la fase enemiga pendiente.');
  }
  return s;
}
