import { cp, lstat, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const hosting = path.join(root, 'hosting');
// The existing dist folder is source-controlled legacy content. Never build over it.
for (const relative of ['dist/platform.html', 'dist/platform.js', 'dist/platform-workspace.js', 'platform/api.mjs', 'platform/agent.mjs']) {
  if (!(await stat(path.join(root, relative))).isFile()) throw new Error(`Missing source: ${relative}`);
}
for (const folder of ['public', 'runtime']) {
  await rm(path.join(hosting, folder), { recursive: true, force: true });
  await mkdir(path.join(hosting, folder), { recursive: true });
}
// Publish the platform and the assets it actually uses. v11 stays in Git for rollback.
for (const file of (await readdir(path.join(root,'dist'))).filter(name=>/^platform(?:-[a-z0-9-]+)?\.(?:html|js|css)$/.test(name))) {
  await cp(path.join(root,'dist',file),path.join(hosting,'public',file));
}
const sceneAssets=(await readdir(path.join(root,'dist/assets/narrative'))).filter(name=>/^[a-z0-9-]+\.webp$/.test(name)).map(name=>`narrative/${name}`);
for (const asset of ['Manrope.ttf','Manrope-OFL.txt',...sceneAssets]) {
  const destination=path.join(hosting,'public/assets',asset);
  await mkdir(path.dirname(destination),{recursive:true});
  await cp(path.join(root,'dist/assets',asset),destination);
}
// New visual packages may contain nested scenes. Publish only reviewed asset roots
// and passive asset formats; ignore hidden files and never follow symlinks.
async function copyVisualAssets(source, destination) {
  const info = await lstat(source).catch(error => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (!info?.isDirectory()) return;
  for (const entry of await readdir(source, {withFileTypes:true})) {
    if (entry.name.startsWith('.') || entry.isSymbolicLink()) continue;
    const from = path.join(source, entry.name);
    const to = path.join(destination, entry.name);
    if (entry.isDirectory()) await copyVisualAssets(from, to);
    else if (entry.isFile() && /\.(?:png|jpe?g|webp|avif|gif|woff2?|ttf)$/i.test(entry.name)) {
      await mkdir(destination, {recursive:true});
      await cp(from, to);
    }
  }
}
for (const folder of ['v16-welcome','v16-news']) {
  await copyVisualAssets(path.join(root,'dist/assets',folder),path.join(hosting,'public/assets',folder));
}
await mkdir(path.join(hosting, 'runtime/platform'), { recursive: true });
for (const file of (await readdir(path.join(root,'platform'))).filter(name=>/^[a-z0-9-]+\.mjs$/.test(name)&&name!=='local-db.mjs')) {
  const source = path.join(root, 'platform', file);
  const destination = path.join(hosting, 'runtime/platform', file);
  const content = await readFile(source, 'utf8');
  if (file==='api.mjs'&&!content.includes('../dist/platform-catalog.js')) throw new Error('Platform API catalog import changed; review the hosting path rewrite.');
  await writeFile(destination,content.replace(/(['"])\.\.\/dist\/(platform(?:-[a-z0-9-]+)?\.js)\1/g,(_match,quote,name)=>`${quote}../../public/${name}${quote}`));
}
const manifest = JSON.parse(await readFile(path.join(hosting, '.openai/hosting.json'), 'utf8'));
if (manifest.static || manifest.d1 !== 'DB') throw new Error('Hosting must be Worker + D1');
await writeFile(path.join(hosting, 'public/platform-release.json'), JSON.stringify({version:'v16', builtAt:new Date().toISOString()})+'\n');
console.log('Prepared hosting/public and hosting/runtime from platform source; credentials excluded.');
