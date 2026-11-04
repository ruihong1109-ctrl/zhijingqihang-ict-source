import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// Run only after the new canonical Site passes hosted verification.
// The old Site remains a stable resume entry; identity and learning data live once.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const input = process.argv[2];
if (!input) throw new Error('Pass the verified canonical HTTPS Site URL.');
const target = new URL(input);
if (target.protocol !== 'https:' || target.username || target.password || target.port || !target.hostname.endsWith('.chatgpt.site') || target.search || target.hash) {
  throw new Error('Expected a canonical HTTPS chatgpt.site origin with no credentials or query.');
}
const old = JSON.parse(await readFile(path.join(root, '.openai/hosting.json'), 'utf8'));
if (!old.project_id) throw new Error('Missing original Site identity.');
if (target.hostname === 'first-shift-pm-lab.ruihong1109.chatgpt.site') throw new Error('Redirect would loop to the original Site.');
const out = path.join(root, '.tmp/legacy-redirect');
await mkdir(path.join(out, '.openai'), {recursive:true});
await mkdir(path.join(out, 'worker'), {recursive:true});
await mkdir(path.join(out, 'scripts'), {recursive:true});
const manifest = {project_id:old.project_id, d1:null, r2:null};
const worker = `// Stable public resume URL. No account data, keys or storage live here.
const TARGET = ${JSON.stringify(target.origin + '/platform.html')};
export default { async fetch(request) {
  if (!['GET', 'HEAD'].includes(request.method)) return new Response('请在新版主站进行此操作。', {status:405, headers:{allow:'GET, HEAD'}});
  // An HTTP Location without a fragment preserves the visitor's hash route.
  return new Response(null, {status:302, headers:{location:TARGET, 'cache-control':'no-store', 'referrer-policy':'no-referrer'}});
}};
`;
await writeFile(path.join(out, '.openai/hosting.json'), JSON.stringify(manifest,null,2)+'\n');
await writeFile(path.join(out, 'worker/index.js'), worker);
await writeFile(path.join(out, 'package.json'), JSON.stringify({name:'first-shift-resume-entry',private:true,type:'module',scripts:{build:'node scripts/build.mjs'}},null,2)+'\n');
await writeFile(path.join(out, 'scripts/build.mjs'), `import {mkdir,copyFile} from 'node:fs/promises';
await mkdir('dist/server',{recursive:true});await mkdir('dist/.openai',{recursive:true});
await copyFile('worker/index.js','dist/server/index.js');await copyFile('.openai/hosting.json','dist/.openai/hosting.json');\n`);
console.log(`Prepared original-Site redirect source at ${out}; not published.`);
