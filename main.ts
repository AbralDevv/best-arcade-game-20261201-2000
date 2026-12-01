// Entry hand-in program for GLASS-STRING (Node 22 standard library only).
// Copies game/ and screenshots/ from beside this file into MAKEFUN_OUTPUT_DIR (or /output),
// normalizes permissions (0755 dirs, 0644 files), and writes dossier.json via vendor/makefun-game.ts.
import { chmodSync, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT_ROOT = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const GATE_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function tryChmod(targetPath: string, mode: number): void {
  try {
    chmodSync(targetPath, mode);
  } catch {
    // Best-effort: output directory may be owned by another user (e.g. root in grader, EPERM).
  }
}

function setReadablePermissions(targetPath: string): void {
  const st = lstatSync(targetPath);
  if (st.isDirectory()) {
    tryChmod(targetPath, 0o755);
    for (const entry of readdirSync(targetPath)) {
      setReadablePermissions(join(targetPath, entry));
    }
  } else if (st.isFile()) {
    tryChmod(targetPath, 0o644);
  }
}

function copyDeliverableTrees(srcRoot: string, destRoot: string): void {
  const srcGame = join(srcRoot, 'game');
  const srcShots = join(srcRoot, 'screenshots');
  const destGame = join(destRoot, 'game');
  const destShots = join(destRoot, 'screenshots');

  if (!existsSync(join(srcGame, 'index.html'))) {
    throw new Error(`Missing game/index.html under ${srcRoot}`);
  }

  mkdirSync(destRoot, { recursive: true, mode: 0o755 });
  tryChmod(destRoot, 0o755);
  cpSync(srcGame, destGame, { recursive: true, force: true });
  setReadablePermissions(destGame);

  mkdirSync(destShots, { recursive: true, mode: 0o755 });
  tryChmod(destShots, 0o755);
  if (existsSync(srcShots)) {
    cpSync(srcShots, destShots, { recursive: true, force: true });
    setReadablePermissions(destShots);
  }
}

function handIn(): void {
  copyDeliverableTrees(REPO_ROOT, OUTPUT_ROOT);
  const shots = readdirSync(join(OUTPUT_ROOT, 'screenshots')).filter((name) => !name.startsWith('.'));
  if (shots.length < 3 || shots.length > 4) {
    console.error(`GLASS-STRING hand-in refused: screenshots/ must contain 3 to 4 images (found ${shots.length}).`);
    process.exitCode = 1;
    return;
  }

  try {
    const dossierBytes = buildDossier(OUTPUT_ROOT, GATE_CAPS);
    const dossierPath = join(OUTPUT_ROOT, 'dossier.json');
    writeFileSync(dossierPath, dossierBytes, { mode: 0o644 });
    tryChmod(dossierPath, 0o644);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`GLASS-STRING hand-in refused (${err.limit ?? 'input'}): ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

handIn();
