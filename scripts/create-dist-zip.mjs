import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const AdmZip = require('../backend/node_modules/adm-zip');

const rootDir = path.resolve(process.cwd());
const outZip = path.join(rootDir, 'framekit-release.zip');
const zip = new AdmZip();

const IGNORE = new Set(['node_modules', '.git', 'data', '.firebase', 'framekit-release.zip']);

function addFolder(dirPath, zipPrefix = '') {
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    if (IGNORE.has(entry.name)) continue;
    const full = path.join(dirPath, entry.name);
    const rel = zipPrefix ? `${zipPrefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      addFolder(full, rel);
    } else {
      zip.addLocalFile(full, zipPrefix);
    }
  }
}

addFolder(rootDir);
zip.writeZip(outZip);
console.log(`Created complete downloadable source archive: ${outZip}`);
