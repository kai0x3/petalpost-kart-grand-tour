// PETALPOST KART GRAND TOUR — 20 circuits x 2 directions = 40 layouts,
// 16 racers, 12 items, 9 surfaces, 8 weathers, 4 cups, 144 medals
// (make.fun Best Kart Racer Game entry, Node 22).
//
// The playable game lives in game/ as plain static files: an original
// kart racer set in Bramblewick Vale, a postal garden valley. Sixteen
// couriers race spline-built circuits in both directions; drifting
// through petal gates grows a Bloom Chain (x1-x5) and crossing the
// finish line banks carried petals into score and boost, so the fast
// line is the drifting line. Four cups of five circuits, single races,
// time trials, three engine classes, unlockable circuits and racers,
// synthesized WebAudio, and a 144-medal progression saved locally.
// This program hands the entry in: it copies game/ and screenshots/
// beside this file into the output directory and writes dossier.json
// with the vendored make.fun library, so the judge reads the same
// summary the screenshots promise.
//
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play it:    node serve.ts   then open http://localhost:8080

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError,
  GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Caps mirror the scorer's: the dossier text budget shapes the bytes, the
// rest refuse locally what the grader would refuse (screenshot count/size,
// game file count/bytes/path length) so a bad entry fails here, not there.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('Petalpost Kart Grand Tour dossier written to', join(out, 'dossier.json'));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('Dossier refused:', err.message);
  console.error('Caps in force:', JSON.stringify(caps));
  console.error('Byte budgets: dossier', DOSSIER_MAX_BYTES, 'images', DOSSIER_MAX_IMAGES,
    'index.html', INDEX_HTML_MAX_BYTES, 'game path', GAME_PATH_MAX_BYTES);
  process.exitCode = 1;
}
