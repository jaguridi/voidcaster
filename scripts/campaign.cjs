#!/usr/bin/env node
// What the roguelite feels like over many attempts: win rate, laboratory and shards per attempt.
// node scripts/campaign.cjs [--players 16] [--attempts 30] [--story CORE|FOSA|BUCLE] [--corruption 0] [--bot casual|expert] [--workers 14] [--out file.json]
const path = require('node:path'), fs = require('node:fs'), os = require('node:os'), { spawn } = require('node:child_process');
const root = path.resolve(__dirname, '..');
if (process.argv[2] === '--child') {
  const store = new Map();
  global.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k), clear: () => store.clear() };
  global.requestAnimationFrame = () => 0; global.cancelAnimationFrame = () => {};
  const bundle = process.argv[3];
  process.argv = [process.argv[0], bundle, ...process.argv.slice(4)];
  require(bundle);
} else {
  const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : fallback; };
  const players = Number(arg('players', 16)), attempts = Number(arg('attempts', 30)), story = arg('story', 'CORE'), corruption = arg('corruption', '0'), bot = arg('bot', 'casual');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'voidcaster-')), bundle = path.join(tmp, 'campaign.cjs');
  require('esbuild').buildSync({ entryPoints: [path.join(__dirname, 'campaign.ts')], bundle: true, platform: 'node', format: 'cjs', target: 'node18', outfile: bundle, jsx: 'automatic', logLevel: 'warning',
    define: { 'import.meta.env.DEV': 'false', 'import.meta.env.PROD': 'true', 'import.meta.env.BASE_URL': '"/"', 'process.env.VOIDCASTER_CAMPAIGN': '"1"' } });
  const jobs = Array.from({ length: players }, (_, i) => i), all = [], started = Date.now(); let failed = 0;
  const work = async () => {
    for (let p; (p = jobs.shift()) !== undefined;) await new Promise(done => {
      const file = path.join(tmp, `${p}.json`);
      const child = spawn(process.execPath, [__filename, '--child', bundle, String(p), String(attempts), story, corruption, bot, file], { cwd: root, stdio: ['ignore', 'ignore', 'pipe'] });
      let err = ''; child.stderr.on('data', d => (err += d));
      child.on('close', code => { if (code) { failed++; console.error(err.slice(0, 600)); } else all.push(...JSON.parse(fs.readFileSync(file, 'utf8'))); done(); });
    });
  };
  Promise.all(Array.from({ length: Number(arg('workers', Math.max(2, Math.min(14, os.cpus().length - 4)))) }, work)).then(() => {
    fs.rmSync(tmp, { recursive: true, force: true });
    if (failed) { console.error(`${failed} procesos fallaron`); process.exit(1); }
    const mean = (list, f) => list.reduce((n, x) => n + f(x), 0) / Math.max(1, list.length);
    console.log(`Campaña ${story}, dificultad ${corruption}, jugador ${bot}: ${players} jugadores × ${attempts} intentos (${Math.round((Date.now() - started) / 1000)} s)`);
    console.log('Intentos   victorias   laboratorio   esquirlas');
    for (let from = 1; from <= attempts; from += 5) {
      const block = all.filter(r => r.attempt >= from && r.attempt < from + 5);
      console.log(`${String(from).padStart(3)}-${String(Math.min(attempts, from + 4)).padEnd(3)}${(100 * mean(block, r => Number(r.victory))).toFixed(0).padStart(9)} %${(100 * mean(block, r => r.share)).toFixed(0).padStart(11)} %${mean(block, r => r.shards).toFixed(0).padStart(12)}`);
    }
    const first = Array.from({ length: players }, (_, p) => all.filter(r => r.player === p && r.victory).sort((a, b) => a.attempt - b.attempt)[0]?.attempt ?? Infinity).sort((a, b) => a - b);
    const at = q => { const v = first[Math.min(first.length - 1, Math.floor(first.length * q))]; return v === Infinity ? `más de ${attempts}` : v; };
    console.log(`Primera victoria: la mitad en el intento ${at(.5)}; el 25 % más rápido, ${at(.25)}; el 25 % más lento, ${at(.75)}; en los tres primeros intentos, ${first.filter(x => x <= 3).length} de ${players}`);
    if (arg('out')) fs.writeFileSync(arg('out'), JSON.stringify(all));
  });
}
