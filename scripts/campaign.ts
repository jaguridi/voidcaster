// One imaginary player after another: attempt after attempt, spending every shard in the
// laboratory between them, with the same rules and prices as the game. Run by campaign.cjs.
import fs from 'node:fs';
import { CHARACTER_CLASSES } from '../src/data/classes';
import { LabLevels, labBonuses, labProgress } from '../src/data/metaUpgrades';
import { StoryId } from '../src/data/stories';
import { shardReport } from '../src/engine/runRules';
import { spend } from './lab-plan';
import { simulateRun } from './simulate';

const [player, attempts, story, corruption, bot, out] = process.argv.slice(2);
const levels: LabLevels = {}, log: object[] = [];
let purse = 0;
for (let attempt = 1; attempt <= Number(attempts); attempt++) {
  const share = labProgress(levels);
  const run = simulateRun({
    classId: CHARACTER_CLASSES[(attempt + Number(player)) % CHARACTER_CLASSES.length].id, corruption: Number(corruption), policy: 'adaptive', runIndex: attempt,
    baseSeed: 500000 + Number(player) * 1000, maxRounds: 60, deck: 'balanced', bot: bot as 'casual' | 'expert', draft: 'trial', lab: { ...levels }, story: story as StoryId
  });
  const victory = run.outcome === 'WIN';
  const { total } = shardReport({ sectorId: run.sector, floor: run.floor, enemiesDefeated: run.enemiesDefeated, corruption: run.corruption, victory, lab: labBonuses(levels) });
  purse = spend(levels, purse + total);
  log.push({ player: Number(player), attempt, share, victory, sector: run.sector, floor: run.floor, shards: total });
}
fs.writeFileSync(out, JSON.stringify(log));
