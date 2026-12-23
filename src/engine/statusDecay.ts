export const stackDecay = (n: number) => (n > 0 ? 1 : 0);
export const stackTotal = (n: number) => (Math.max(0, n) * (Math.max(0, n) + 1)) / 2;
