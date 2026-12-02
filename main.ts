// main.ts — hands Sunnypatch in: copies game/ and screenshots/ into the
// output directory and writes dossier.json with the kit's buildDossier.
// Node 22, standard library only. Runs twice; both runs write identical bytes.

import { buildDossier } from './vendor/makefun-game.ts';
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function entryRoot(): string {
  return dirname(fileURLToPath(import.meta.url));
}

function outputDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv && fromEnv.length > 0) return resolve(fromEnv);
  return '/output';
}

function copyTree(src: string, dest: string): void {
  cpSync(src, dest, { recursive: true, dereference: false });
}

function main(): void {
  const root = entryRoot();
  const out = outputDir();
  mkdirSync(out, { recursive: true });

  const gameSrc = join(root, 'game');
  const shotsSrc = join(root, 'screenshots');
  if (!existsSync(gameSrc)) throw new Error('main.ts: no game/ directory beside main.ts');
  if (!existsSync(shotsSrc)) throw new Error('main.ts: no screenshots/ directory beside main.ts');

  // Clear any previous run's output so the two grader runs agree byte for byte.
  for (const name of ['game', 'screenshots', 'dossier.json']) {
    const target = join(out, name);
    if (existsSync(target)) rmSync(target, { recursive: true, force: true });
  }

  copyTree(gameSrc, join(out, 'game'));
  copyTree(shotsSrc, join(out, 'screenshots'));

  const dossier = buildDossier(out, DOSSIER_CAPS);
  writeFileSync(join(out, 'dossier.json'), dossier);

  // Sanity check before the grader sees it: 3 or 4 screenshots, dossier written.
  const shotCount = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.')).length;
  if (shotCount < 3 || shotCount > 4) throw new Error(`main.ts: expected 3 or 4 screenshots, found ${shotCount}`);
  console.log(`Sunnypatch handed in: game/ + ${shotCount} screenshots + dossier.json (${dossier.length} bytes)`);
}

main();
