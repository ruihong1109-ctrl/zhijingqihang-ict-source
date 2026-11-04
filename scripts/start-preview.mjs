import {open, mkdir, writeFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const port=Number(process.env.PORT||4318);
if(!Number.isInteger(port)||port<1024||port>65535)throw new Error('PORT must be an integer from 1024 to 65535');
const url=`http://127.0.0.1:${port}/apprentice.html`;
async function probe(){
  try{const response=await fetch(url,{signal:AbortSignal.timeout(1000)});return response.ok&&(await response.text()).includes('职场前传');}catch{return false;}
}
if(await probe()){
  console.log(`Preview is already responding: ${url}`);
}else{
  await mkdir(path.join(root,'.tmp'),{recursive:true});
  const log=await open(path.join(root,'.tmp/local-server.log'),'a');
  const child=spawn(process.execPath,['server.mjs'],{cwd:root,detached:true,stdio:['ignore',log.fd,log.fd],env:{...process.env,PORT:String(port),HOST:'127.0.0.1'}});
  child.unref();await log.close();
  let ready=false;
  for(let i=0;i<16;i++){await new Promise(resolve=>setTimeout(resolve,250));if(await probe()){ready=true;break;}}
  if(!ready)throw new Error('Preview did not become ready; inspect .tmp/local-server.log. No existing process was stopped.');
  await writeFile(path.join(root,'.tmp/local-server.pid'),String(child.pid));
  await writeFile(path.join(root,'.tmp/local-server.json'),JSON.stringify({pid:child.pid,cwd:root,url,startedAt:new Date().toISOString()},null,2));
  console.log(`Preview ready: ${url}`);
}
