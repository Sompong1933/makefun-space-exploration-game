// STARFALL SURVEY — the hand-in program (Node 22, standard library only).
// It copies game/ and screenshots/ from this repository into the output
// directory and writes output/dossier.json with buildDossier from the
// kit's vendor copy. Outside the grader, MAKEFUN_OUTPUT_DIR stands in
// for /output, e.g. `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.
// Run it twice and the dossier bytes are identical.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function treeSize(dir) {
  let files = 0;
  let bytes = 0;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) {
      const sub = treeSize(p);
      files += sub.files;
      bytes += sub.bytes;
    } else {
      files += 1;
      bytes += st.size;
    }
  }
  return { files, bytes };
}

function main() {
  const gameDir = join(REPO_ROOT, 'game');
  const shotsDir = join(REPO_ROOT, 'screenshots');
  if (!existsSync(join(gameDir, 'index.html'))) {
    throw new Error('main.ts: game/index.html is missing');
  }
  if (!existsSync(shotsDir)) {
    throw new Error('main.ts: screenshots/ is missing');
  }
  const shotFiles = readdirSync(shotsDir).filter((n) => !n.startsWith('.'));
  if (shotFiles.length < 3 || shotFiles.length > 4) {
    throw new Error(`main.ts: expected 3-4 screenshots, found ${shotFiles.length}`);
  }
  mkdirSync(OUT_DIR, { recursive: true });
  cpSync(gameDir, join(OUT_DIR, 'game'), { recursive: true });
  cpSync(shotsDir, join(OUT_DIR, 'screenshots'), { recursive: true });

  const dossier = buildDossier(OUT_DIR, CAPS);
  writeFileSync(join(OUT_DIR, 'dossier.json'), dossier);

  const game = treeSize(join(OUT_DIR, 'game'));
  const shots = readdirSync(join(OUT_DIR, 'screenshots')).filter((n) => !n.startsWith('.'));
  console.log(`STARFALL SURVEY hand-in complete: ${game.files} game files (${game.bytes} bytes), ${shots.length} screenshots, dossier.json ${dossier.length} bytes -> ${OUT_DIR}`);
}

main();
