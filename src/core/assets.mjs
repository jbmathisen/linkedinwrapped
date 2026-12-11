// Background and texture registry. Every image lives in assets/backgrounds and is described
// in assets/manifest.json (kind, palette, model and prompt), so new ones can be generated the same way.
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const manifest = JSON.parse(readFileSync(resolve(root, 'assets/manifest.json'), 'utf8'));
const byId = Object.fromEntries(manifest.assets.map((a) => [a.id, a]));

// Path as seen from output/<deck>/deck.html
export function bg(id) {
  const a = byId[id];
  if (!a) throw new Error(`Unknown asset "${id}". Add it to assets/manifest.json.`);
  return `../../assets/backgrounds/${a.file}`;
}

export const assets = manifest.assets;
