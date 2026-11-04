import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, readFile, writeFile, cp, rm, symlink} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

test('hosting preparation includes new platform modules, scene assets and rewritten shared data imports',async()=>{
 const tempRoot=fileURLToPath(new URL('../.tmp/hosting-v14-tests/',import.meta.url));
 await mkdir(tempRoot,{recursive:true});
 const root=await mkdtemp(join(tempRoot,'publish-'));
 try {
  for(const dir of ['scripts','dist/assets/narrative','dist/assets/v16-welcome/scenes','dist/assets/v16-news','dist/assets/v16-news/.private','platform','hosting/.openai']) await mkdir(join(root,dir),{recursive:true});
  await cp(new URL('../scripts/prepare-platform-hosting.mjs',import.meta.url),join(root,'scripts/prepare-platform-hosting.mjs'));
  for(const file of ['platform.html','platform.js','platform.css','platform-catalog.js','platform-workspace.js','platform-workspace.css','platform-exams.js','platform-exams.css','platform-journey.js','platform-new-flow.js']) await writeFile(join(root,'dist',file),'// publishing fixture');
  for(const asset of ['bg-office-morning.webp','bg-desk-day.webp','bg-lounge-day.webp','bg-meeting-day.webp','linlan-neutral.webp','chenyu-neutral.webp']) await writeFile(join(root,'dist/assets/narrative',asset),'scene');
  await writeFile(join(root,'dist/assets/Manrope.ttf'),'font');
  const fontLicense=await readFile(new URL('../dist/assets/Manrope-OFL.txt',import.meta.url),'utf8');
  await writeFile(join(root,'dist/assets/Manrope-OFL.txt'),fontLicense);
  await writeFile(join(root,'dist/assets/v16-welcome/scenes/intro.webp'),'welcome scene');
  await writeFile(join(root,'dist/assets/v16-news/brief.png'),'news illustration');
  await writeFile(join(root,'dist/assets/v16-news/.private/portrait.png'),'private image');
  await writeFile(join(root,'dist/assets/v16-news/.env'),'not public');
  await writeFile(join(root,'dist/assets/v16-news/notes.json'),'internal notes');
  await symlink(join(root,'dist/assets/v16-news/.env'),join(root,'dist/assets/v16-news/linked.png'));
  await symlink(join(root,'dist/assets/v16-news/.private'),join(root,'dist/assets/v16-news/linked-folder'));
  for(const file of ['api.mjs','storage.mjs','agent.mjs','tools.mjs','auth-v13.mjs','exams.mjs','question-seeds.mjs','transfer.mjs']) await writeFile(join(root,'platform',file),file==='api.mjs'?"import '../dist/platform-catalog.js'; import '../dist/platform-journey.js';":'// runtime');
  await writeFile(join(root,'platform/new-learning.mjs'),"import '../dist/platform-journey.js';");
  await writeFile(join(root,'platform/private.env'),'not public');
  await writeFile(join(root,'hosting/.openai/hosting.json'),JSON.stringify({project_id:'fixture',d1:'DB'}));
  const result=spawnSync(process.execPath,[join(root,'scripts/prepare-platform-hosting.mjs')],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr);
  assert.equal(await readFile(join(root,'hosting/public/platform-journey.js'),'utf8'),'// publishing fixture');
  assert.equal(await readFile(join(root,'hosting/public/platform-new-flow.js'),'utf8'),'// publishing fixture');
  assert.equal(await readFile(join(root,'hosting/public/assets/narrative/chenyu-neutral.webp'),'utf8'),'scene');
  assert.equal(await readFile(join(root,'hosting/public/assets/Manrope-OFL.txt'),'utf8'),fontLicense);
  assert.equal(await readFile(join(root,'hosting/public/assets/v16-welcome/scenes/intro.webp'),'utf8'),'welcome scene');
  assert.equal(await readFile(join(root,'hosting/public/assets/v16-news/brief.png'),'utf8'),'news illustration');
  for(const file of ['.env','notes.json','linked.png','linked-folder/portrait.png','.private/portrait.png']) {
   await assert.rejects(readFile(join(root,'hosting/public/assets/v16-news',file)),{code:'ENOENT'});
  }
  assert.match(await readFile(join(root,'hosting/runtime/platform/api.mjs'),'utf8'),/\.\.\/\.\.\/public\/platform-journey\.js/);
  assert.match(await readFile(join(root,'hosting/runtime/platform/new-learning.mjs'),'utf8'),/\.\.\/\.\.\/public\/platform-journey\.js/);
  await assert.rejects(readFile(join(root,'hosting/runtime/platform/private.env')),{code:'ENOENT'});
  assert.equal(JSON.parse(await readFile(join(root,'hosting/public/platform-release.json'),'utf8')).version,'v16');
 } finally {await rm(root,{recursive:true,force:true});}
});
