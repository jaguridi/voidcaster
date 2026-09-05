// Reproducible matched-seed experiment. Full transient traces live in .cache;
// compact evidence and the readable report are the committed deliverables.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const variants = [
  ['control', 'Sin pactos / bot anterior', []],
  ['legacy', 'Ofertas anteriores / bot anterior', ['--pacts', '--pact-mode', 'legacy']],
  ['adaptive', 'Ofertas adaptadas / bot anterior', ['--pacts']],
  ['build', 'Ofertas adaptadas / bot de builds', ['--pacts', '--build-aware']],
  ['build_control', 'Sin pactos / bot de builds', ['--build-aware']]
];
const results = [];
for (const [id, label, flags] of variants) {
  const target = path.join(root, '.cache', `pact-experiment-${id}.json`);
  const run = spawnSync(process.execPath, ['scripts/run-ts.cjs', 'scripts/simulate.ts', '--runs', '25', '--seed', '20260905', '--corruption', '0,2,5', '--policy', 'prudent,sweep', '--json', target, ...flags], { cwd: root, encoding: 'utf8' });
  if (run.status !== 0) throw new Error(run.stderr || run.stdout);
  const data = JSON.parse(fs.readFileSync(target, 'utf8'));
  const runs = data.runs;
  const decisions = runs.flatMap(r => r.pactDecisions);
  const devices = {};
  for (const r of runs) {
    for (const d of r.pactDecisions.filter(d => d.chosen)) {
      const v = devices[d.chosen] ?? (devices[d.chosen] = { acquired: 0, wins: 0, activations: 0, damage: 0, shield: 0, energy: 0, cardsDrawn: 0, droneTurns: 0 });
      v.acquired++; if (r.outcome === 'WIN') v.wins++;
      for (const [key, value] of Object.entries(r.resonanceStats[d.chosen] ?? {})) v[key] += value;
    }
  }
  const sum = field => runs.reduce((n, r) => n + r[field], 0);
  results.push({ id, label, options: data.options, n: runs.length, wins: runs.filter(r => r.outcome === 'WIN').length,
    censored: runs.filter(r => r.outcome === 'CENSORED').length,
    offers: decisions.length, firstOffers: decisions.filter(d => d.sector === 1).length,
    firstWithoutReady: decisions.filter(d => d.sector === 1 && !d.ready).length,
    withoutReady: decisions.filter(d => !d.ready).length,
    accepted: decisions.filter(d => d.chosen).length,
    refusedLowHp: decisions.filter(d => d.reason === 'low_hp').length,
    refusedMissing: decisions.filter(d => d.reason === 'missing_prerequisite').length,
    creditsSpent: sum('creditsSpent'), creditsLeft: sum('credits'), cardsRemoved: sum('cardsRemoved'),
    unplayedCards: sum('unplayedCards'), totalTurns: sum('totalTurns'), devices, cells: data.cells });
  console.log(`${id}: ${results.at(-1).wins}/${runs.length} wins, ${results.at(-1).firstWithoutReady} first offers without prerequisites.`);
}
fs.writeFileSync(path.join(root, 'docs', 'PACT-EXPERIMENT-2.1.json'), JSON.stringify({ seed: 20260905, results }, null, 2));
const pct = (n, d) => d ? `${(100 * n / d).toFixed(1)}%` : '—';
const lines = ['# Voidcaster 2.1 — ofertas y decisiones de build', '',
  'Comparación reproducible: 5 condiciones × 600 partidas = 3.000 simulaciones; mismas clases, hostilidades, rutas y semillas de partida. Cada condición incluye cuatro clases × hostilidad 0/2/5 × ruta prudent/sweep × 25 intentos. Sin mejoras de metaprogresión.', '',
  '| Condición | Victorias | Censuradas | Primeras ofertas sin piezas | Pactos aceptados / vistos | Créditos gastados en tienda por partida |', '|---|---:|---:|---:|---:|---:|'];
for (const r of results) lines.push(`| ${r.label} | ${r.wins}/${r.n} · ${pct(r.wins,r.n)} | ${r.censored} | ${r.firstWithoutReady}/${r.firstOffers} | ${r.accepted}/${r.offers} | ${(r.creditsSpent/r.n).toFixed(1)} |`);
lines.push('', '## Qué compara cada condición', '',
  'El control anterior y las ofertas anteriores conservan la heurística previa. La tercera condición cambia solo las ofertas. La cuarta añade selección por requisitos, rechazo con menos de 40% de HP o sin piezas, prioridades de cartas/armas compatibles, preparación de estados y eliminación de cartas débiles en tienda. La quinta aplica esa misma política sin pactos para separar el beneficio de la economía general.', '',
  'No es un jugador óptimo: utiliza heurísticas, un controlador de ruta aproximado y una previsión parcial. La definición de «piezas presentes» comprueba activadores y fuentes del estado en cartas, drones y arma; no garantiza energía, orden de robo ni supervivencia del objetivo. Los amplificadores no cuentan como fuentes iniciales.', '',
  '## Dispositivos con el bot de builds', '',
  '| Dispositivo | Adquisiciones | Activaciones | Daño directo registrado | Escudo generado | Energía generada | Cartas robadas | Turnos de dron añadidos |', '|---|---:|---:|---:|---:|---:|---:|---:|');
for (const [id, d] of Object.entries(results.find(r=>r.id==='build').devices)) lines.push(`| ${id} | ${d.acquired} | ${d.activations} | ${d.damage} | ${d.shield} | ${d.energy} | ${d.cardsDrawn} | ${d.droneTurns} |`);
lines.push('', 'Las activaciones no equivalen a efectos útiles: aplicar estados puede no llegar a causar daño y el escudo generado puede no absorber golpes. El daño de Quemadura/Corrosión posterior y el de drones no se atribuye causalmente al dispositivo. Comparar recuentos entre dispositivos sin corregir por momento de adquisición y composición del mazo sería engañoso.', '',
  '## Evidencia y límites', '',
  'El archivo JSON contiene las 24 celdas por condición, rechazos, gasto, cartas eliminadas y manos remanentes al terminar turno. Las manos remanentes son una medida de utilización, no un recuento de cartas inútiles: conservar una carta puede ser correcto. Las trazas completas quedan en `.cache/pact-experiment-*.json` para inspección local.', '',
  'Las tasas agregadas describen esta batería de bots. No prueban diversión, equilibrio humano ni superioridad estadística de un dispositivo. No se modificaron los valores de poder ni las penalizaciones de contacto para forzar una tasa mayor.', '',
  'Reproducir: `node scripts/pact-experiment.cjs`. Límite: 60 rondas por combate. Los resultados previos de 2.0 se conservan y se reproducen con `--pact-mode legacy`.', '');
fs.writeFileSync(path.join(root, 'docs', 'PACT-EXPERIMENT-2.1.md'), lines.join('\n'));
