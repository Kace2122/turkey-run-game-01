// Gobble Run — entrypoint (Node 22, standard library only).
// Copies game/ and screenshots/ from this repository to the output directory
// and writes /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import { buildDossier } from './vendor/makefun-game.ts';
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(fileURLToPath(new URL('.', import.meta.url)));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const gameDir = join(repoRoot, 'game');
const shotsDir = join(repoRoot, 'screenshots');

if (!existsSync(gameDir)) throw new Error('game/: no such directory in this repository');
if (!existsSync(shotsDir)) throw new Error('screenshots/: no such directory in this repository');

// Start from a clean output directory so a second run writes the same bytes.
// Clear the output dir's contents, not the dir itself: the grader runs as uid 65534
// and cannot rmdir the output dir (its parent is not writable by that user), so
// rmSync(outputDir, { recursive: true }) fails with EPERM and the run exits 1.
if (existsSync(outputDir)) for (const entry of readdirSync(outputDir)) rmSync(join(outputDir, entry), { recursive: true, force: true });
mkdirSync(outputDir, { recursive: true });

cpSync(gameDir, join(outputDir, 'game'), { recursive: true });
cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);

// Sanity check the hand-in before reporting success: the page must be there
// and the screenshots must be the 3 or 4 the game ships.
if (!existsSync(join(outputDir, 'game', 'index.html'))) throw new Error('output: game/index.html missing after copy');
const shotCount = readdirSync(join(outputDir, 'screenshots')).filter((f) => !f.startsWith('.')).length;
if (shotCount < 3 || shotCount > 4) throw new Error(`output: ${shotCount} screenshots, expected 3 or 4`);

console.log(`gobble-run: wrote ${outputDir} (game/ + screenshots/ + dossier.json, ${dossier.length} bytes)`);
