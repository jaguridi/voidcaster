// ============================================================================
// VOIDCASTER v4 — art asset inventory (SPEC-v4 §6, owner: UI).
// Run with:  node scripts/run-ts.cjs scripts/validate-art.ts
//
// Reads `docs/art-bible/art-manifest.json`, checks every declared `file` under
// the project root and reports what is missing, grouped by category. This is
// INFORMATIONAL: the game renders icon fallbacks for every missing asset, so
// the script always exits 0 and never blocks a build.
//
// Flags:  --list   print every missing file (default: the first 5 per category)
// ============================================================================

import * as fs from 'node:fs';
import * as path from 'node:path';

interface ManifestAsset {
  category: string;
  id: string;
  name?: string;
  file: string;
  size?: string;
  priority?: number;
}

interface ArtManifest {
  generated?: string;
  assets: ManifestAsset[];
}

const projectRoot = path.resolve(__dirname, '..');
const manifestPath = path.join(projectRoot, 'docs', 'art-bible', 'art-manifest.json');
const listAll = process.argv.slice(2).includes('--list');
const SAMPLE = 5;

if (!fs.existsSync(manifestPath)) {
  console.error(`No se encontró el manifiesto de arte en ${manifestPath}`);
  process.exit(0);
}

const manifest: ArtManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const assets = Array.isArray(manifest.assets) ? manifest.assets : [];

console.log('VOIDCASTER — inventario de arte');
console.log(`  manifiesto: docs/art-bible/art-manifest.json (generado ${manifest.generated || '?'})`);
console.log(`  raíz:       ${projectRoot}`);
console.log('');

type CategoryReport = { total: number; present: number; missing: string[] };
const byCategory = new Map<string, CategoryReport>();
const duplicates: string[] = [];
const seenFiles = new Set<string>();

for (const asset of assets) {
  const category = asset.category || 'sin-categoría';
  const report = byCategory.get(category) || { total: 0, present: 0, missing: [] };
  report.total += 1;

  const relative = String(asset.file || '').replace(/\\/g, '/');
  if (seenFiles.has(relative)) duplicates.push(relative);
  seenFiles.add(relative);

  const absolute = path.join(projectRoot, relative);
  if (relative && fs.existsSync(absolute)) {
    report.present += 1;
  } else {
    report.missing.push(`${asset.id} → ${relative || '(sin ruta)'}`);
  }

  byCategory.set(category, report);
}

const categories = [...byCategory.keys()].sort();
let total = 0;
let present = 0;

for (const category of categories) {
  const report = byCategory.get(category)!;
  total += report.total;
  present += report.present;

  const missing = report.missing.length;
  const label = missing === 0 ? 'completo' : `faltan ${missing}`;
  console.log(`  ${category.padEnd(12)} ${String(report.present).padStart(3)}/${String(report.total).padEnd(3)}  ${label}`);

  const shown = listAll ? report.missing : report.missing.slice(0, SAMPLE);
  for (const entry of shown) console.log(`      · ${entry}`);
  if (!listAll && report.missing.length > SAMPLE) {
    console.log(`      · … y ${report.missing.length - SAMPLE} más (usa --list)`);
  }
}

// Extra files sitting in public/images that the manifest does not declare.
const publicImages = path.join(projectRoot, 'public', 'images');
const walk = (dir: string, acc: string[] = []): string[] => {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else acc.push(path.relative(projectRoot, full).replace(/\\/g, '/'));
  }
  return acc;
};
const onDisk = walk(publicImages);
const undeclared = onDisk.filter((file) => !seenFiles.has(file));

console.log('');
console.log(`  total:      ${present}/${total} presentes, ${total - present} faltantes`);
console.log(`  en disco:   ${onDisk.length} archivo(s) bajo public/images`);
if (duplicates.length > 0) {
  console.log(`  duplicados: ${[...new Set(duplicates)].join(', ')}`);
}
if (undeclared.length > 0) {
  console.log(`  sin declarar en el manifiesto (${undeclared.length}): ${undeclared.join(', ')}`);
}
console.log('');
console.log(
  present === total
    ? '  Todo el arte declarado está en disco.'
    : '  Informativo: cada asset ausente usa el icono de reserva en la UI (ArtImage).'
);

process.exit(0);
