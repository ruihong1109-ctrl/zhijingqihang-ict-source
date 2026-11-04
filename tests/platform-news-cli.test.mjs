import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdir,mkdtemp,rm,readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {openLocalDatabase} from '../platform/local-db.mjs';
test('one-off real scheduler CLI requires an existing migrated local DB and never invents a database',async()=>{
 const base=fileURLToPath(new URL('../.tmp/news-cli-tests/',import.meta.url));await mkdir(base,{recursive:true});const dir=await mkdtemp(base+'case-');
 try{
  const missing=spawnSync(process.execPath,['scripts/news-scheduler.mjs','--db',dir+'/missing.sqlite','--once'],{encoding:'utf8'});assert.equal(missing.status,1);assert.equal(JSON.parse(missing.stdout).error.code,'LOCAL_DATABASE_REQUIRED');
  const db=await openLocalDatabase(dir+'/test.sqlite',{migrate:false});await db.exec('CREATE TABLE users(id TEXT PRIMARY KEY);');await db.exec(await readFile(new URL('../platform/news-schema.sql',import.meta.url),'utf8'));db.close();
  const result=spawnSync(process.execPath,['scripts/news-scheduler.mjs','--db',dir+'/test.sqlite','--once'],{encoding:'utf8'});assert.equal(result.status,0);const data=JSON.parse(result.stdout);assert.equal(data.trigger,'scheduled');assert.equal(data.claimed,0);assert.equal(data.failed,0);
 }finally{await rm(dir,{recursive:true,force:true});}
});
