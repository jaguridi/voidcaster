#!/usr/bin/env node
// Headless runner for TypeScript scripts that import the game engine/data.
// Usage: node scripts/run-ts.cjs <script.ts> [args...]
// Bundles with esbuild (no network, no tsx needed) and executes with minimal
// browser stubs so SoundFX / ParticleFX / localStorage do not explode.

const path = require('node:path');
const fs = require('node:fs');
const esbuild = require('esbuild');

const entry = process.argv[2];
if (!entry) {
  console.error('Usage: node scripts/run-ts.cjs <script.ts> [args...]');
  process.exit(2);
}

const projectRoot = path.resolve(__dirname, '..');
const entryPath = path.resolve(process.cwd(), entry);
const cacheDir = path.join(projectRoot, '.cache');
fs.mkdirSync(cacheDir, { recursive: true });
const outfile = path.join(cacheDir, path.basename(entryPath).replace(/\.tsx?$/, '') + '.bundle.cjs');

esbuild.buildSync({
  entryPoints: [entryPath],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node18',
  outfile,
  logLevel: 'warning',
  jsx: 'automatic',
  define: { 'import.meta.env.DEV': 'false', 'import.meta.env.PROD': 'true', 'import.meta.env.BASE_URL': '"/"' }
});

// ---- headless stubs -------------------------------------------------------
const storage = new Map();
global.localStorage = {
  getItem: (k) => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => storage.set(k, String(v)),
  removeItem: (k) => storage.delete(k),
  clear: () => storage.clear()
};
global.requestAnimationFrame = () => 0;
global.cancelAnimationFrame = () => {};
// Keep `window` undefined so SoundFX stays silent; scripts may define their own.

// Strip the runner + script path so scripts see their own args at argv[2..].
process.argv = [process.argv[0], entryPath, ...process.argv.slice(3)];

require(outfile);
