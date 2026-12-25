// How a player spends shards: the cheapest level on offer first, which is also the order most
// people would follow. Shared by the simulator and the campaign.
import { LabLevels, LAB_TOTAL_COST, nextPurchase } from '../src/data/metaUpgrades';


/** Buys while there is money; returns what is left. */
export function spend(levels: LabLevels, shards: number): number {
  for (let next = nextPurchase(levels); next && next.cost <= shards; next = nextPurchase(levels)) {
    levels[next.id] = (levels[next.id] ?? 0) + 1;
    shards -= next.cost;
  }
  return shards;
}

/** The laboratory of someone who has invested this share (0–1) of what everything costs. */
export function labAtShare(share: number): LabLevels {
  const levels: LabLevels = {};
  spend(levels, Math.round(LAB_TOTAL_COST * share));
  return levels;
}
