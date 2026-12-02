import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: {
    max: 4,
    max_bytes: 262144,
  },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

function copyDirectoryClean(sourceDir: string, targetDir: string): void {
  rmSync(targetDir, { recursive: true, force: true });
  cpSync(sourceDir, targetDir, { recursive: true });
}

function buildEntryOutput(): void {
  mkdirSync(OUT_DIR, { recursive: true });

  const gameOut = join(OUT_DIR, 'game');
  const shotsOut = join(OUT_DIR, 'screenshots');

  copyDirectoryClean(join(REPO_ROOT, 'game'), gameOut);
  copyDirectoryClean(join(REPO_ROOT, 'screenshots'), shotsOut);

  const dossierBytes = buildDossier(OUT_DIR, DOSSIER_CAPS);
  writeFileSync(join(OUT_DIR, 'dossier.json'), dossierBytes);
}

buildEntryOutput();
