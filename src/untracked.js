// Folders of the scanned roots that have no project.yaml yet, and creating their project.yaml from the dashboard.

import os from 'node:os';
import path from 'node:path';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { idOf, SKIP_DIRS } from './discovery.js';
import { formatManifest, manifestFields } from './manifest-write.js';
import { docTitle } from './docs.js';
import { detectStart } from './start-detect.js';

const TEXT_MAX = 300;

async function subfolders(root) {
  try {
    const entries = await readdir(root, { withFileTypes: true });
    return entries.filter(e => e.isDirectory() && !e.name.startsWith('.') && !SKIP_DIRS.has(e.name)).map(e => path.join(root, e.name));
  } catch { return []; }
}

// A folder is tracked when a known project lives in it or below it (a "client/" folder holding projects counts).
const isTracked = (dir, projects) => projects.some(p => p.dir && (p.dir === dir || p.dir.startsWith(dir + path.sep)));

// Direct subfolders of the roots that are not projects yet: [{ id, folder, dir, shown }] (shown: dir with ~).
export async function findUntracked(cfg, projects) {
  const dirs = (await Promise.all(cfg.roots.map(subfolders))).flat();
  return dirs
    .filter(dir => !isTracked(dir, projects))
    .map(dir => ({ id: idOf(dir), folder: path.basename(dir), dir, shown: dir.replace(os.homedir(), '~') }))
    .sort((a, b) => a.folder.localeCompare(b.folder, 'fr'));
}

const readText = file => readFile(file, 'utf8').catch(() => null);

// First prose paragraph after the title: neither a heading, a list, a quote, a table nor code.
function firstParagraph(md) {
  const blocks = md.replace(/^(```|~~~)[\s\S]*?^\1/gm, '').split(/\n\s*\n/).map(b => b.trim());
  const prose = blocks.find(b => b && !/^(#|[-*+>|]|\d+\.|---|<)/.test(b));
  return prose ? prose.replace(/\s+/g, ' ').replace(/[*_`]/g, '').slice(0, TEXT_MAX) : '';
}

// Pre-filled form: README title and first paragraph, else package.json; start command and port guessed
// from the files. pickPort(port) swaps a port already taken for a free one; a note then says so.
export async function suggestFields(dir, pickPort = async port => port) {
  const readme = await readText(path.join(dir, 'README.md'));
  let pkg = {};
  try { pkg = JSON.parse(await readText(path.join(dir, 'package.json')) ?? '{}'); } catch { /* invalid package.json */ }
  const title = readme && /^#\s/m.test(readme) ? docTitle('README.md', readme) : null;
  const { start, port: found } = await detectStart(dir, pkg);
  const port = await pickPort(found);
  return {
    name: title ?? pkg.name ?? path.basename(dir),
    description: (readme && firstParagraph(readme)) || pkg.description || '',
    stage: 'idée',
    start,
    port: port ? String(port) : '',
    notes: port !== found ? { port: `Le port ${found} trouvé dans le code est déjà pris : ${port} proposé. Passez-le aussi à la commande de lancement.` } : {},
  };
}

// Writes project.yaml; the 'wx' flag refuses to overwrite one created in the meantime.
export async function createManifest(dir, body) {
  const file = path.join(dir, 'project.yaml');
  try {
    await writeFile(file, formatManifest(manifestFields(body)), { encoding: 'utf8', flag: 'wx' });
  } catch (e) {
    if (e.code === 'EEXIST') throw new Error('Ce dossier a déjà un project.yaml.');
    throw e;
  }
  return file;
}
