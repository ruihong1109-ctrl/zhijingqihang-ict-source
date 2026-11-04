import { execFileSync } from 'node:child_process';
import { copyFile, lstat, mkdir, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const adapterRoot = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(adapterRoot, '..');
const distRoot = resolve(projectRoot, 'dist');
const publishRoot = resolve(adapterRoot, 'publish');
const publicExtensions = new Set([
  '.css', '.gif', '.html', '.ico', '.jpeg', '.jpg', '.js', '.json',
  '.otf', '.png', '.svg', '.ttf', '.txt', '.webp', '.woff', '.woff2',
]);

const tracked = execFileSync('git', ['--no-optional-locks', 'ls-files', '-z', '--', 'dist'], {
  cwd: projectRoot,
  encoding: 'utf8',
}).split('\0').filter(Boolean);

if (tracked.length === 0) throw new Error('No Git-tracked dist assets were found.');

await rm(publishRoot, { recursive: true, force: true });
await mkdir(publishRoot, { recursive: true });

let copied = 0;
for (const repositoryPath of tracked) {
  if (!repositoryPath.startsWith('dist/')) continue;
  const relativePath = repositoryPath.slice('dist/'.length);
  const segments = relativePath.split('/');
  const fileName = basename(relativePath);

  if (!relativePath || relativePath === 'index.html') continue;
  if (segments.some(segment => segment.startsWith('.'))) continue;
  if (/(?:^|[._-])(?:secret|secrets|credential|credentials|private-key)(?:[._-]|$)/i.test(fileName)) {
    throw new Error('Refusing to publish a file with a credential-like name: ' + repositoryPath);
  }
  if (!publicExtensions.has(extname(fileName).toLowerCase()) && fileName !== 'LUCIDE-LICENSE') continue;

  const source = resolve(projectRoot, ...repositoryPath.split('/'));
  if (!source.startsWith(distRoot + sep)) throw new Error('Tracked path escaped dist/: ' + repositoryPath);
  const info = await lstat(source);
  if (info.isSymbolicLink() || !info.isFile()) {
    throw new Error('Only regular tracked public assets can be published: ' + repositoryPath);
  }

  const destination = resolve(publishRoot, ...segments);
  if (!destination.startsWith(publishRoot + sep)) throw new Error('Asset path escaped publish/: ' + relativePath);
  await mkdir(dirname(destination), { recursive: true });
  await copyFile(source, destination);
  copied += 1;
}

if (copied === 0) throw new Error('No public tracked dist assets were copied.');

await writeFile(resolve(publishRoot, 'index.html'), `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="robots" content="noindex">
  <meta http-equiv="refresh" content="0;url=/platform.html#/welcome">
  <title>正在进入职场前传</title>
  <script>location.replace('/platform.html#/welcome');</script>
</head>
<body>
  <p>正在进入平台……<a href="/platform.html#/welcome">如果没有自动跳转，请点击这里</a></p>
</body>
</html>
`);

console.log('Published ' + copied + ' tracked public assets from dist/ and wrote the welcome redirect.');
