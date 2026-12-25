export interface RunRecord { date: string; seed: number; className: string; corruption: number; exposure: number; sector: number; floor: number; victory: boolean; turns: number; implants: string[]; cause: string; story?: string; shards?: number }
const KEY = 'voidcaster_history_v1';
export function readRunHistory(): RunRecord[] {
  try { const rows = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(rows) ? rows.filter(r => r && Number.isFinite(r.seed) && typeof r.className === 'string').slice(0, 12) : []; }
  catch { return []; }
}
export function recordRun(record: RunRecord) {
  try { localStorage.setItem(KEY, JSON.stringify([record, ...readRunHistory()].slice(0, 12))); } catch { /* no storage does not prevent play */ }
}
