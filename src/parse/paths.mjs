// Read an export from disk: a folder, a .zip, or single .csv/.xlsx files. Other file types are skipped.
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, resolve, relative, basename } from 'node:path';

const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
export function readExportPaths(paths) {
  const files = {};
  for (const given of paths) {
    const p = resolve(given);
    if (!existsSync(p)) { console.warn(`  Could not find ${given}`); continue; }
    const list = statSync(p).isDirectory() ? walk(p).map((f) => [f, relative(p, f)]) : [[p, basename(p)]];
    for (const [file, name] of list) if (/\.(zip|csv|xlsx)$/i.test(file)) files[name] = readFileSync(file);
  }
  return files;
}
