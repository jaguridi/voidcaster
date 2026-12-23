/**
 * Stacks that Burn, Corrosion and Regeneration lose after each tick: half, rounded down, at least one.
 * Losing a flat 1 let a small deck pile them up without limit (39 Corrosion per turn on a boss).
 * Up to 3 stacks behave exactly as before; above that a pile deals about twice its size in total.
 */
export function stackDecay(stacks: number): number {
  return stacks <= 0 ? 0 : Math.max(1, Math.floor(stacks / 2));
}

/** Total damage or healing a pile of stacks will still do if nothing is added. */
export function stackTotal(stacks: number): number {
  let total = 0;
  for (let n = Math.max(0, Math.round(stacks)); n > 0; n -= stackDecay(n)) total += n;
  return total;
}
