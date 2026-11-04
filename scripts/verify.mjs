import {readdir, mkdir, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const mode=process.argv[2]||'--all';
if(!['--all','--syntax','--legacy','--v09'].includes(mode))throw new Error('Expected --all, --syntax, --legacy or --v09');
const legacy=['test-engine.mjs','test-story.mjs','test-v6.mjs','test-audit-v7.mjs','test-apprentice.mjs','test-apprentice-narrative.mjs'];
async function files(dir){
  const found=[];
  for(const e of await readdir(path.join(root,dir),{withFileTypes:true})){
    const p=path.join(dir,e.name);
    if(e.isDirectory())found.push(...await files(p));
    else found.push(p);
  }
  return found;
}
const results=[];
function run(label,args){
  const r=spawnSync(process.execPath,args,{cwd:root,encoding:'utf8',timeout:180000});
  const passed=r.status===0&&!r.error;
  results.push({label,passed,exitCode:r.status,error:r.error?.message,stdout:r.stdout,stderr:r.stderr});
  console.log(`${passed?'PASS':'FAIL'} ${label}`);
  if(!passed)console.log(r.stdout,r.stderr,r.error?.message||'');
}
if(mode==='--syntax'||mode==='--all'){
  const source=[...(await files('dist')).filter(f=>/\.(?:m?js)$/.test(f)),...(await readdir(root)).filter(f=>f.endsWith('.mjs'))];
  for(const f of source)run(`syntax: ${f}`,['--check',f]);
}
const rootTests=(await readdir(root)).filter(f=>/^test.*\.mjs$/.test(f));
const nestedTests=(await files('tests')).filter(f=>/\.test\.mjs$/.test(f));
if(mode==='--legacy'||mode==='--all')for(const f of legacy)run(f,[f]);
if(mode==='--v09'||mode==='--all')for(const f of [...rootTests.filter(f=>!legacy.includes(f)),...nestedTests].sort())run(f,[f]);
const report={at:new Date().toISOString(),mode,node:process.version,passed:results.every(x=>x.passed),results};
await mkdir(path.join(root,'.tmp/verification'),{recursive:true});
await writeFile(path.join(root,`.tmp/verification/${mode.slice(2)}.json`),JSON.stringify(report,null,2));
console.log(`${results.filter(x=>x.passed).length}/${results.length} command groups passed`);
if(!report.passed)process.exitCode=1;
