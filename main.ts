// Entry hand-in program for GLASS-STRING v3 (Node 22 standard library only).
// Copies game/ and screenshots/ from beside this file into MAKEFUN_OUTPUT_DIR (or /output),
// normalizes permissions best-effort (0755 dirs, 0644 files), validates screenshot gate rules,
// and writes dossier.json via vendor/makefun-game.ts.
import { chmodSync, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT_ROOT = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const SHOT_NAME_PATTERN = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;
const DOSSIER_MAX_BYTES = 1572864;
const REQUIRED_GAME_FILES = [
  'index.html',
  'src/main.js',
  'src/constants.js',
  'src/renderer.js',
  'src/hud.js',
  'src/scenes.js',
  'src/storm-surge.js',
];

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

function cleanSubtree(targetPath: string): void {
  if (!existsSync(targetPath)) return;
  try {
    rmSync(targetPath, { recursive: true, force: true });
  } catch {
    // Ignore cleanup errors if subtree cannot be unlinked; cpSync force overwrites files.
  }
}

function setReadablePermissions(targetPath: string): void {
  const st = lstatSync(targetPath);
  if (st.isDirectory()) {
    tryChmod(targetPath, 0o755);
    const entries = readdirSync(targetPath).sort();
    for (const entry of entries) {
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

  for (const rel of REQUIRED_GAME_FILES) {
    if (!existsSync(join(srcGame, rel))) {
      throw new Error(`Missing required game/${rel} under ${srcRoot}`);
    }
  }

  mkdirSync(destRoot, { recursive: true, mode: 0o755 });
  tryChmod(destRoot, 0o755);

  cleanSubtree(destGame);
  cpSync(srcGame, destGame, { recursive: true, force: true, dereference: false });
  setReadablePermissions(destGame);

  cleanSubtree(destShots);
  mkdirSync(destShots, { recursive: true, mode: 0o755 });
  tryChmod(destShots, 0o755);
  if (existsSync(srcShots)) {
    cpSync(srcShots, destShots, { recursive: true, force: true, dereference: false });
    setReadablePermissions(destShots);
  }
}

function hasValidImageSignature(bytes: Buffer): boolean {
  if (bytes.length < 8) return false;
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng =
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a;
  return isJpeg || isPng;
}

function validateScreenshots(shotsDir: string): string[] {
  const names = readdirSync(shotsDir)
    .filter((name) => !name.startsWith('.'))
    .sort();
  if (names.length < 3 || names.length > 4) {
    throw new Error(`screenshots/ must contain 3 to 4 images (found ${names.length}).`);
  }
  for (const name of names) {
    if (!SHOT_NAME_PATTERN.test(name)) {
      throw new Error(`Invalid screenshot filename: ${name}`);
    }
    const fullPath = join(shotsDir, name);
    const st = lstatSync(fullPath);
    if (!st.isFile()) {
      throw new Error(`Screenshot entry is not a regular file: ${name}`);
    }
    if (st.size > GATE_CAPS.screenshots.max_bytes) {
      throw new Error(`Screenshot ${name} exceeds 256 KiB cap (${st.size} bytes).`);
    }
    const raw = readFileSync(fullPath);
    if (!hasValidImageSignature(raw)) {
      throw new Error(`Screenshot ${name} is neither PNG nor JPEG.`);
    }
  }
  return names;
}

function handIn(): void {
  copyDeliverableTrees(REPO_ROOT, OUTPUT_ROOT);
  try {
    validateScreenshots(join(OUTPUT_ROOT, 'screenshots'));
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`GLASS-STRING hand-in refused: ${msg}`);
    process.exitCode = 1;
    return;
  }

  try {
    const dossierBytes = buildDossier(OUTPUT_ROOT, GATE_CAPS);
    if (dossierBytes.byteLength > DOSSIER_MAX_BYTES) {
      console.error(`GLASS-STRING hand-in refused: dossier.json exceeds 1.5 MiB cap (${dossierBytes.byteLength} bytes).`);
      process.exitCode = 1;
      return;
    }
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
