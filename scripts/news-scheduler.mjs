#!/usr/bin/env node
import {stat} from 'node:fs/promises';
import {resolve} from 'node:path';
import {openLocalDatabase} from '../platform/local-db.mjs';
import {runNewsScheduler,startNewsScheduler} from '../platform/news-scheduler.mjs';
/** Standalone local process: consumes an already migrated local SQLite DB.
 * Uses process.env/Node --env-file, never prints credentials or raw exceptions.
 */
const args=process.argv.slice(2),options={db:'.tmp/platform.sqlite',once:false,interval:15000};
let db,stop;
try {
 for(let i=0;i<args.length;i++){
  if(args[i]==='--once')options.once=true;
  else if(args[i]==='--db'&&args[i+1])options.db=args[++i];
  else if(args[i]==='--interval-ms'&&args[i+1])options.interval=Number(args[++i]);
  else throw Object.assign(new Error('参数无效。'),{code:'INVALID_ARGUMENTS'});
 }
 if(!Number.isInteger(options.interval)||options.interval<1000||options.interval>60000)throw Object.assign(new Error('轮询间隔须为1000至60000毫秒。'),{code:'INVALID_ARGUMENTS'});
 const filename=resolve(options.db);
 if(!(await stat(filename).catch(()=>null))?.isFile())throw Object.assign(new Error('请指定已迁移的本地SQLite数据库。'),{code:'LOCAL_DATABASE_REQUIRED'});
 db=await openLocalDatabase(filename,{migrate:false});
 if(!(await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='news_tasks'").first()))throw Object.assign(new Error('本地数据库尚未执行news-schema.sql迁移。'),{code:'LOCAL_SCHEMA_REQUIRED'});
 const env={...process.env,DB:db,NEWS_SCHEDULER_ENABLED:'true',NEWS_SCHEDULER_KIND:'local-polling',NEWS_SCHEDULER_INTERVAL_MS:String(options.interval)};
 if(options.once){console.log(JSON.stringify({at:new Date().toISOString(),trigger:'scheduled',...await runNewsScheduler({env})}));db.close();}
 else {
  stop=startNewsScheduler({env,intervalMs:options.interval,onError:error=>console.error(JSON.stringify({error}))});
  console.log(JSON.stringify({status:'running',trigger:'scheduled',kind:'local-polling',intervalMs:options.interval}));
  const keepAlive=setInterval(()=>{},3600000);
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,async()=>{clearInterval(keepAlive);await stop();db.close();});
 }
}catch(e){if(stop)await stop();db?.close();console.log(JSON.stringify({error:{code:e.code??'SCHEDULER_FAILED',message:e.code?e.message:'本地调度器运行失败。'}}));process.exitCode=1;}
