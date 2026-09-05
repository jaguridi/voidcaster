// Rebuild the report from the two committed simulator outputs; no dependencies.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = name => JSON.parse(fs.readFileSync(path.join(root, 'docs', name), 'utf8'));
const base = read('sim-without-pacts.json');
const pact = read('sim-with-pacts.json');
const key = c => [c.classId, c.corruption, c.policy].join(':');
const paired = new Map(pact.cells.map(c => [key(c), c]));
const pct = x => `${(x * 100).toFixed(1)}%`;
const delta = x => `${x > 0 ? '+' : ''}${(x * 100).toFixed(1)}`;
const total = cells => cells.reduce((a, c) => ({ n: a.n + c.runs, w: a.w + c.wins, cut: a.cut + c.censored }), { n: 0, w: 0, cut: 0 });
function interval(w, n) {
  const z = 1.96, p = w / n, den = 1 + z * z / n;
  const center = (p + z * z / (2 * n)) / den;
  const half = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / den;
  return `${pct(center - half)}–${pct(center + half)}`;
}
const a = total(base.cells), b = total(pact.cells);
const names = { CYBER_OPERATIVE: 'Operativo', EXO_DREADNOUGHT: 'Acorazado', NANO_MANCER: 'Nanomante', VOID_STALKER: 'Acechador' };
const lines = [
  '# Voidcaster 2.0 — balance reproducible', '',
  'Fecha: 5 de septiembre de 2026. Resultados automáticos del motor real; no son tasas de victoria de jugadores humanos.', '',
  '## Diseño de la comparación', '',
  `Semilla base ${base.options.seed}; cuatro clases × hostilidad 0, 2 y 5 × políticas prudent/sweep × 25 intentos = ${a.n} partidas por condición. Se repiten las mismas celdas y semillas con y sin aceptación de pactos: ${a.n + b.n} partidas evaluadas. Máximo ${base.options.maxRounds} rondas por combate.`, '',
  'En la condición con pactos, el bot acepta uno por sector y prioriza el que conecta con más cartas presentes. La política no aprende a construir el mazo alrededor de cada resonancia ni decide rechazar un coste inadecuado. No se aplican mejoras de metaprogresión. El simulador comparte combate y contenido, pero aproxima navegación, recompensas y compras mediante su propio controlador.', '',
  '| Condición | Victorias | Tasa | Intervalo Wilson 95% | Partidas censuradas |',
  '|---|---:|---:|---:|---:|',
  `| Sin pactos | ${a.w}/${a.n} | ${pct(a.w/a.n)} | ${interval(a.w,a.n)} | ${a.cut} |`,
  `| Aceptar pactos | ${b.w}/${b.n} | ${pct(b.w/b.n)} | ${interval(b.w,b.n)} | ${b.cut} |`, '',
  `Diferencia observada: **${delta(b.w/b.n-a.w/a.n)} puntos porcentuales**. Los intervalos marginales son descriptivos; no equivalen a una prueba de significancia de la diferencia emparejada. La mezcla de clases y dificultades tampoco representa una población aleatoria de jugadores.`, '',
  '## Hostilidad inicial', '',
  '| Hostilidad | Sin pactos | Con pactos | Diferencia (pp) |', '|---|---:|---:|---:|'
];
for (const level of base.options.corruptions) {
  const x = total(base.cells.filter(c => c.corruption === level));
  const y = total(pact.cells.filter(c => c.corruption === level));
  lines.push(`| ${level} | ${x.w}/${x.n} · ${pct(x.w/x.n)} | ${y.w}/${y.n} · ${pct(y.w/y.n)} | ${delta(y.w/y.n-x.w/x.n)} |`);
}
lines.push('', '## Desglose por clase y política', '',
  'Cada porcentaje de esta tabla procede de 25 partidas: un solo resultado mueve la tasa cuatro puntos. Evitar ajustar una clase por una diferencia de una o dos victorias.', '',
  '| Clase | Hostilidad | Política | Sin pactos | Con pactos | Diferencia (pp) |', '|---|---:|---|---:|---:|---:|');
for (const c of base.cells) {
  const d = paired.get(key(c));
  if (!d || d.runs !== c.runs) throw new Error(`Unmatched cell ${key(c)}`);
  lines.push(`| ${names[c.classId]} | ${c.corruption} | ${c.policy} | ${c.wins}/${c.runs} · ${pct(c.winRate)} | ${d.wins}/${d.runs} · ${pct(d.winRate)} | ${delta(d.winRate-c.winRate)} |`);
}
lines.push('', '## Lectura de diseño y siguiente experimento', '',
  '1. Aceptar poder prohibido indiscriminadamente no garantiza ventaja. Esto permite una decisión real, pero hay que comprobar que cada dispositivo compense su amenaza cuando el jugador construye una sinergia deliberada.',
  '2. Comparar cada resonancia por separado contra una condición sin pacto en las mismas semillas, con mazos compatibles y una política capaz de ordenar sus disparadores. Medir supervivencia, turnos, recursos ganados y activaciones útiles; después decidir si se modifica el poder o el coste.',
  '3. Revisar muertes por encuentro y tramo de ruta. Hostilidad inicial y contacto voluntario son ejes distintos: no sumar estadísticas de ambos como si fueran una sola dificultad.',
  '4. Validar economía con humanos antes de tocar precios. El bot conserva muchos créditos y su política de tienda no representa a un jugador que planifica una build.',
  '5. Hacer sesiones observadas con jugadores nuevos y experimentados: primera decisión entendida, primera sinergia voluntaria, causa de muerte explicable, momentos de repetición y deseo de otra partida. Estas simulaciones no miden diversión.', '',
  '## Reproducir', '', '```sh',
  'npm run sim -- --runs 25 --seed 20260905 --corruption 0,2,5 --policy prudent,sweep --json docs/sim-without-pacts.json',
  'npm run sim -- --runs 25 --seed 20260905 --corruption 0,2,5 --policy prudent,sweep --pacts --pact-mode legacy --json docs/sim-with-pacts.json',
  'node scripts/balance-report.cjs', '```', '',
  'Datos completos: [sin pactos](sim-without-pacts.json), [con pactos](sim-with-pacts.json). Incluyen detalle por intento, profundidad, encuentros, economía y resúmenes por celda. Los archivos `.log` conservan la salida legible.', '');
fs.writeFileSync(path.join(root, 'docs', 'BALANCE-2.0.md'), lines.join('\n'));
console.log(`Balance report: ${a.n + b.n} runs, ${base.cells.length} paired cells.`);
