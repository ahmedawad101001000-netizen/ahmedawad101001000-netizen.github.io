// Downloads the already-published files of the site into the repo, once.
// Runs inside GitHub Actions; skips everything that already exists.
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.SITE_BASE || 'https://ahmedawad.art/';
const listPath = 'scripts/assets.txt';

if (!fs.existsSync(listPath)) {
  console.log('no scripts/assets.txt, nothing to import');
  process.exit(0);
}
if (fs.existsSync('des') && !process.env.FORCE_IMPORT) {
  console.log('assets already in the repo, skipping import');
  process.exit(0);
}

const files = fs.readFileSync(listPath, 'utf8').split('\n').map((s) => s.trim()).filter(Boolean);
let ok = 0, failed = [];
for (const rel of files) {
  const out = path.join('.', rel);
  if (fs.existsSync(out)) { ok++; continue; }
  try {
    const res = await fetch(BASE + encodeURI(rel), { redirect: 'follow' });
    if (!res.ok) { failed.push(rel + ' ' + res.status); continue; }
    const buf = Buffer.from(await res.arrayBuffer());
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, buf);
    ok++;
  } catch (e) {
    failed.push(rel + ' ' + e.message);
  }
}
console.log('imported ' + ok + ' files, failed ' + failed.length);
if (failed.length) console.log(failed.join('\n'));
