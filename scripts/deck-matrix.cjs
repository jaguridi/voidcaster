#!/usr/bin/env node
// Win rate per deck archetype, difficulty and player skill, using several processes.
// node scripts/deck-matrix.cjs [--bot casual|expert] [--runs 100] [--corruption 0,1,2,3,4,5] [--decks all] [--policy adaptive] [--meta 0] [--story CORE|FOSA|BUCLE] [--subclass base|both|all|ID] [--draft score|trial] [--seed 1000] [--workers 14] [--out file.json]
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
  const bot = arg('bot', 'casual'), runs = Number(arg('runs', 100)), corr = arg('corruption', '0,1,2,3,4,5').split(','), policy = arg('policy', 'adaptive');
  const classes = arg('classes', 'CYBER_OPERATIVE,EXO_DREADNOUGHT,NANO_MANCER,VOID_STALKER').split(','), seed = Number(arg('seed', 1000));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'voidcaster-')), bundle = path.join(tmp, 'sim.cjs');
  require('esbuild').buildSync({ entryPoints: [path.join(__dirname, 'simulate.ts')], bundle: true, platform: 'node', format: 'cjs', target: 'node18', outfile: bundle, jsx: 'automatic', logLevel: 'warning',
    define: { 'import.meta.env.DEV': 'false', 'import.meta.env.PROD': 'true', 'import.meta.env.BASE_URL': '"/"' } });
  // Small chunks keep every worker busy until the end; each chunk has its own base seed.
  const draft = arg('draft', bot === 'expert' ? 'trial' : 'score'), chunk = bot === 'expert' ? 2 : draft === 'trial' ? 4 : 50, jobs = [];
  for (let from = 0; from < runs; from += chunk) for (const c of classes) for (const k of corr)
    jobs.push({ c, k, n: Math.min(chunk, runs - from), seed: seed + from, file: path.join(tmp, `${jobs.length}.json`) });
  const all = []; let failed = 0;
  const work = async () => {
    for (let j; (j = jobs.shift());) await new Promise(done => {
      const p = spawn(process.execPath, [__filename, '--child', bundle, '--runs', j.n, '--classes', j.c, '--corruption', j.k, '--policy', policy, '--seed', j.seed, '--bot', bot,
        '--meta', arg('meta', '0'), '--story', arg('story', 'CORE'), '--subclass', arg('subclass', 'base'), '--hostility', arg('hostility', ''), '--draft', draft, '--decks', arg('decks', 'all'), '--no-selfcheck', '--json', j.file].map(String), { cwd: root, stdio: ['ignore', 'ignore', 'pipe'] });
      let err = ''; p.stderr.on('data', d => (err += d));
      p.on('close', code => { if (code) { failed++; console.error(err.slice(0, 600)); } else all.push(...JSON.parse(fs.readFileSync(j.file, 'utf8')).runs); done(); });
    });
  };
  const workers = Number(arg('workers', Math.max(2, Math.min(14, os.cpus().length - 4))));
  const started = Date.now();
  Promise.all(Array.from({ length: workers }, work)).then(() => {
    fs.rmSync(tmp, { recursive: true, force: true });
    if (failed) { console.error(`${failed} procesos fallaron`); process.exit(1); }
    const rate = f => { const a = all.filter(f); return a.length ? `${(100 * a.filter(r => r.outcome === 'WIN').length / a.length).toFixed(0)}`.padStart(5) : '    -'; };
    console.log(`Jugador ${bot}, cartas por ${draft === 'trial' ? 'prueba' : 'fórmula'}, ruta ${policy}, historia ${arg('story', 'CORE')}, laboratorio ${arg('meta', '0')}: ${all.length} partidas. % de victorias`);
    console.log(''.padEnd(30) + corr.map(k => `  d${k}`.padStart(5)).join('') + '  todo  plan  mazo');
    const row = (label, f) => { const a = all.filter(f), avg = g => a.reduce((n, r) => n + g(r), 0) / a.length;
      console.log(label.padEnd(30) + corr.map(k => rate(r => f(r) && r.corruption === Number(k))).join('') + rate(f).padStart(6) + `${(100 * avg(r => r.planShare ?? 0)).toFixed(0)}%`.padStart(6) + avg(r => r.deckSize).toFixed(1).padStart(6)); };
    for (const c of classes) for (const d of [...new Set(all.filter(r => r.classId === c).map(r => r.deckPlan))]) row(`${c.slice(0, 15)} ${d}`, r => r.classId === c && r.deckPlan === d);
    const subs = [...new Set(all.map(r => r.subclass).filter(Boolean))];
    for (const x of subs) row(`~ ${x}`, r => r.subclass === x && !['random', 'none'].includes(r.deckPlan));
    for (const c of classes) row(`= ${c}`, r => r.classId === c && !['random', 'none'].includes(r.deckPlan));
    for (const d of ['random', 'none']) if (all.some(r => r.deckPlan === d)) row(`= control ${d}`, r => r.deckPlan === d);
    row('= MAZOS CON CRITERIO', r => !['random', 'none'].includes(r.deckPlan));
    const deaths = {}; for (const r of all) if (r.outcome !== 'WIN') deaths[`s${r.sector} p${r.floor}`] = (deaths[`s${r.sector} p${r.floor}`] ?? 0) + 1;
    console.log('caídas: ' + Object.entries(deaths).sort((a, b) => a[0].localeCompare(b[0], 'es', { numeric: true })).map(([k, n]) => `${k} ${(100 * n / all.length).toFixed(0)}%`).join('  ') + `   (${Math.round((Date.now() - started) / 1000)} s)`);
    if (arg('out')) fs.writeFileSync(arg('out'), JSON.stringify({ runs: all }));
  });
}
