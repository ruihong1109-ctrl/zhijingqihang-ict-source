import {execFileSync} from 'node:child_process';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export function inspectSource(relative,text='') {
  const issues=[];
  const parts=relative.split('/'),name=parts.at(-1);
  if(parts.some(p=>['.tmp','.openai','.netlify','.wrangler','node_modules','__pycache__'].includes(p)))issues.push({file:relative,kind:'local-state'});
  if((name.startsWith('.env')&&!name.endsWith('.example'))||/\.(?:sqlite(?:-wal|-shm)?|db(?:-wal|-shm)?|pem|key|har|log)$/i.test(name))issues.push({file:relative,kind:'private-file'});
  if(name.startsWith('.env')&&name.endsWith('.example')) {
    for(const [index,line]of text.split('\n').entries()) {
      const field=line.match(/^\s*([A-Z][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
      if(field&&/(?:API_KEY|API_TOKEN|SECRET|PASSWORD|ACCESS_KEY|PRIVATE_KEY)$/.test(field[1])&&field[2].replace(/^["']|["']$/g,'').trim())issues.push({file:relative,line:index+1,kind:'nonempty-secret-template'});
    }
  }
  const checks=[
    ['provider-key',/(?<![\w-])(?:sk-|sk_)[A-Za-z0-9_-]{20,}/g],
    ['github-token',/\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})/g],
    ['private-key',/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g],
    ['credential-url',/https?:\/\/[^\s/:]+:[^\s/@]+@/g],
  ];
  for(const [kind,pattern]of checks)for(const match of text.matchAll(pattern)) {
    if(kind==='provider-key'&&/test|dummy|fake|fixture|example|placeholder|your[-_]/i.test(match[0]))continue;
    issues.push({file:relative,line:text.slice(0,match.index).split('\n').length,kind});
  }
  return issues;
}
export async function checkTrackedSource(directory=root) {
  const files=execFileSync('git',['ls-files','-z'],{cwd:directory,encoding:'utf8'}).split('\0').filter(Boolean);
  const issues=[];
  for(const file of files) {
    const full=path.join(directory,file),info=await stat(full).catch(()=>null);
    if(!info?.isFile()){issues.push({file,kind:'tracked-file-missing'});continue;}
    const buffer=await readFile(full);
    issues.push(...inspectSource(file,buffer.includes(0)?'':buffer.toString('utf8')));
  }
  return {checkedFiles:files.length,issues};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href) {
  const report=await checkTrackedSource();
  console.log(JSON.stringify(report,null,2));
  if(report.issues.length)process.exitCode=1;
}
