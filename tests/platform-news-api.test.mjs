import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {openLocalDatabase} from '../platform/local-db.mjs';
let api, scheduler, nextDaily, parseFeed, safeURL;
try {
  ({handleNews:api}=await import('../platform/news-api.mjs'));
  ({runNewsScheduler:scheduler}=await import('../platform/news-scheduler.mjs'));
  ({nextDaily}=await import('../platform/news-core.mjs'));
  ({parseFeed,safeSourceURL:safeURL}=await import('../platform/news-sources.mjs'));
} catch(e) {if(e.code!=='ERR_MODULE_NOT_FOUND')throw e;}
test('news exposes isolated real handlers',()=>assert.equal(typeof api,'function','missing news handler'));
async function fixture(options={}) {
  const db=await openLocalDatabase(':memory:',{migrate:false});
  await db.exec("CREATE TABLE users(id TEXT PRIMARY KEY); INSERT INTO users(id) VALUES('a'),('b');");
  await db.exec('CREATE TABLE ai_daily_usage(day TEXT PRIMARY KEY,total INTEGER NOT NULL,users_json TEXT NOT NULL);');
  await db.exec(await readFile(new URL('../platform/news-schema.sql',import.meta.url),'utf8'));
  let now='2026-10-14T00:00:00.000Z';
  const env={DB:db,NEWS_NOW:()=>new Date(now),...options};
  const call=async(path,method='GET',input,user='a')=>{
    const response=await api(new Request('http://localhost/api/platform/news'+path,{method,headers:{'content-type':'application/json',origin:'http://localhost'},body:input===undefined?undefined:JSON.stringify(input)}),env,{user:user?{id:user}:null});
    return {status:response.status,...await response.json()};
  };
  return {db,env,call,setNow:v=>now=v,close:()=>db.close()};
}
const config={topic:'AI',time:'08:00',timezone:'Asia/Hong_Kong',frequency:'daily',windowHours:24,sourceIds:['huggingface'],destination:'in_app',missedPolicy:'skip'};
test('confirmation and its audit record roll back together and retry once',async()=>{
 const f=await fixture();try{
  const p=await f.call('/previews','POST',{config});const input={previewId:p.preview.id,confirmationToken:p.preview.confirmationToken};
  await f.db.exec("CREATE TRIGGER fail_confirmation BEFORE INSERT ON news_actions BEGIN SELECT RAISE(ABORT,'audit unavailable'); END;");
  assert.equal((await f.call('/tasks/confirm','POST',input)).status,500);
  assert.equal((await f.call('/tasks')).tasks.length,0);
  assert.equal((await f.db.prepare('SELECT confirmed_task_id FROM news_previews WHERE id=?').bind(p.preview.id).first()).confirmed_task_id,null);
  await f.db.exec('DROP TRIGGER fail_confirmation');
  const results=await Promise.all([f.call('/tasks/confirm','POST',input),f.call('/tasks/confirm','POST',input)]);
  assert.ok(results.every(r=>r.status===200));assert.equal(results[0].task.id,results[1].task.id);
  assert.equal((await f.db.prepare('SELECT count(*) AS n FROM news_actions').first()).n,1);
  const edit=await f.call('/previews','POST',{taskId:results[0].task.id,config:{...config,time:'09:00'}});
  await f.db.exec("CREATE TRIGGER fail_confirmation BEFORE INSERT ON news_actions BEGIN SELECT RAISE(ABORT,'audit unavailable'); END;");
  const editInput={previewId:edit.preview.id,confirmationToken:edit.preview.confirmationToken};
  assert.equal((await f.call('/tasks/confirm','POST',editInput)).status,500);
  assert.equal((await f.call('/tasks/'+results[0].task.id)).task.config.time,'08:00');
  await f.db.exec('DROP TRIGGER fail_confirmation');
  assert.equal((await f.call('/tasks/confirm','POST',editInput)).task.config.time,'09:00');
  assert.equal((await f.db.prepare('SELECT count(*) AS n FROM news_actions').first()).n,2);
 }finally{f.close();}
});
async function create(f,c=config) {const p=await f.call('/previews','POST',{config:c});assert.equal(p.status,200);const result=await f.call('/tasks/confirm','POST',{previewId:p.preview.id,confirmationToken:p.preview.confirmationToken});assert.equal(result.status,200);return {p,...result};}
test('another account cannot edit, delete, execute or read private task briefs',async()=>{
 const f=await fixture();try{
  const {task}=await create(f),before=await f.call('/tasks/'+task.id);
  await f.db.prepare("INSERT INTO news_briefs(id,user_id,status,summary,items_json,trace_json,window_json,trigger,created_at) VALUES(?,?,'insufficient_news',?,'[]','[]','{}','query',?)").bind('brief_private_a','a','Private A content','2026-10-14T00:00:00Z').run();
  await f.db.prepare("INSERT INTO news_briefs(id,user_id,status,summary,items_json,trace_json,window_json,trigger,created_at) VALUES(?,?,'insufficient_news',?,'[]','[]','{}','query',?)").bind('brief_private_b','b','Private B content','2026-10-14T00:00:00Z').run();
  for(const [path,method,input] of [
   ['/previews','POST',{taskId:task.id,config:{...config,time:'09:00'}}],
   ['/tasks/'+task.id,'PATCH',{action:'pause'}],['/tasks/'+task.id,'DELETE',{}],
   ['/tasks/'+task.id+'/run','POST',{}],['/briefs/brief_private_a','GET',undefined],
  ]){const result=await f.call(path,method,input,'b');assert.equal(result.status,404);assert.equal(JSON.stringify(result).includes('Private A'),false);}
  const briefs=await f.call('/briefs','GET',undefined,'b');assert.deepEqual(briefs.briefs.map(b=>b.id),['brief_private_b']);
  assert.equal((await f.call('/tasks','GET',undefined,'b')).tasks.length,0);
  assert.deepEqual(await f.call('/tasks/'+task.id),before);
  assert.equal((await f.db.prepare('SELECT count(*) AS n FROM news_runs').first()).n,0);
 }finally{f.close();}
});
test('deleted tasks cannot be replayed via prior confirmation or manual run',async()=>{
 const f=await fixture();try{
  const {task,p}=await create(f);assert.equal((await f.call('/tasks/'+task.id,'DELETE')).status,200);
  assert.equal((await f.call('/tasks/confirm','POST',{previewId:p.preview.id,confirmationToken:p.preview.confirmationToken})).status,404);
  assert.equal((await f.call('/tasks/'+task.id+'/run','POST',{})).status,404);
  assert.equal((await scheduler({env:f.env,now:new Date('2026-10-15T00:00:00Z')})).claimed,0);
  assert.equal((await f.call('/tasks')).tasks.length,0);
  assert.equal((await f.db.prepare('SELECT count(*) AS n FROM news_runs').first()).n,0);
 }finally{f.close();}
});
test('preview stays inactive, ambiguous LUI clarifies, token is user bound and confirmation idempotent',async()=>{
 const f=await fixture({DEEPSEEK_API_KEY:'test-key',NEWS_MODEL_FETCH:async()=>new Response(JSON.stringify({model:'deepseek-flash',usage:{prompt_tokens:10,completion_tokens:10,total_tokens:20},choices:[{finish_reason:'stop',message:{role:'assistant',content:JSON.stringify(config)}}]}))});try {
   assert.equal((await f.call('/tasks','GET',undefined,null)).status,401);
   const ambiguous=await f.call('/previews','POST',{message:'每天帮我看AI新闻'});assert.equal(ambiguous.status,200);assert.ok(ambiguous.clarification);assert.equal((await f.call('/tasks')).tasks.length,0);
   const p=await f.call('/previews','POST',{message:'每天早上8点，把过去24小时AI新闻整理成简报'});assert.equal(p.status,200);assert.equal(p.preview.config.time,'08:00');assert.equal((await f.call('/tasks')).tasks.length,0);
   assert.equal((await f.call('/tasks/confirm','POST',{previewId:p.preview.id,confirmationToken:p.preview.confirmationToken},'b')).status,404);
   assert.equal((await f.call('/tasks/confirm','POST',{previewId:p.preview.id,confirmationToken:'wrong'})).status,409);
   const first=await f.call('/tasks/confirm','POST',{previewId:p.preview.id,confirmationToken:p.preview.confirmationToken});assert.equal(first.status,200);assert.equal(first.task.nextRunAt,'2026-10-15T00:00:00.000Z');
   const repeated=await f.call('/tasks/confirm','POST',{previewId:p.preview.id,confirmationToken:p.preview.confirmationToken});assert.equal(repeated.task.id,first.task.id);assert.equal(repeated.duplicate,true);
   assert.equal((await f.call('/tasks/'+first.task.id,'GET',undefined,'b')).status,404);
 }finally{f.close();}
});
test('expired confirmation and unsupported channel reject without creating tasks',async()=>{
 const f=await fixture();try {
   assert.equal((await f.call('/previews','POST',{config:{...config,destination:'email'}})).status,422);
   const p=await f.call('/previews','POST',{config});f.setNow('2026-10-14T01:00:00.000Z');
   assert.equal((await f.call('/tasks/confirm','POST',{previewId:p.preview.id,confirmationToken:p.preview.confirmationToken})).status,409);
   assert.equal((await f.call('/tasks')).tasks.length,0);
 }finally{f.close();}
});
test('daily scheduling uses Hong Kong wall time and excludes the already elapsed occurrence',()=>{
 assert.equal(nextDaily('08:00','2026-10-14T23:59:00Z'),'2026-10-15T00:00:00.000Z');
 assert.equal(nextDaily('08:00','2026-10-15T00:00:00Z'),'2026-10-16T00:00:00.000Z');
});
test('safe feed parsing preserves real dates, rejects foreign URLs and removes active HTML',()=>{
 const xml='<rss><channel><item><title>AI &amp; agents</title><link>https://huggingface.co/blog/agents</link><pubDate>Wed, 14 Oct 2026 00:00:00 GMT</pubDate><description><![CDATA[<p>Useful text</p><script>steal()</script>]]></description></item><item><title>Attack</title><link>http://127.0.0.1/admin</link></item></channel></rss>';
 const rows=parseFeed(xml,'huggingface');assert.equal(rows.length,1);assert.equal(rows[0].title,'AI & agents');assert.equal(rows[0].publishedAt,'2026-10-14T00:00:00.000Z');assert.equal(rows[0].excerpt.includes('steal'),false);
 for(const url of ['http://huggingface.co/blog/x','https://huggingface.co@127.0.0.1/x','https://huggingface.co.evil.com/blog/x','https://huggingface.co/api/x'])assert.throws(()=>safeURL(url,'huggingface'));
});
test('scheduler claims due once, records real failure, and does not run paused or deleted tasks',async()=>{
 const f=await fixture();try {
  const {task}=await create(f);f.setNow('2026-10-15T00:00:00.000Z');
  const runs=await Promise.all([scheduler({env:f.env,now:new Date('2026-10-15T00:00:00.000Z')}),scheduler({env:f.env,now:new Date('2026-10-15T00:00:00.000Z')})]);
  assert.equal(runs.reduce((n,r)=>n+r.claimed,0),1);
  const detail=await f.call('/tasks/'+task.id);assert.equal(detail.runs.length,1);assert.equal(detail.runs[0].status,'failed');assert.equal(detail.runs[0].error.code,'MODEL_NOT_CONFIGURED');assert.equal(detail.runs[0].trigger,'scheduled');assert.equal(detail.task.nextRunAt,'2026-10-16T00:00:00.000Z');
  await f.call('/tasks/'+task.id,'PATCH',{action:'pause'});assert.equal((await scheduler({env:f.env,now:new Date('2026-10-16T00:00:00Z')})).claimed,0);
  await f.call('/tasks/'+task.id,'PATCH',{action:'resume'});assert.equal((await f.call('/tasks/'+task.id)).task.nextRunAt,'2026-10-16T00:00:00.000Z');
  await f.call('/tasks/'+task.id,'DELETE');assert.equal((await scheduler({env:f.env,now:new Date('2026-10-16T00:00:00Z')})).claimed,0);
 }finally{f.close();}
});
test('missed executions are recorded as skipped, and manual runs never alter next schedule',async()=>{
 const f=await fixture();try {
  const {task}=await create(f);const result=await scheduler({env:f.env,now:new Date('2026-10-16T04:00:00Z')});assert.equal(result.skipped,1);
  const before=(await f.call('/tasks/'+task.id)).task.nextRunAt;
  const run=await f.call('/tasks/'+task.id+'/run','POST',{});assert.equal(run.status,503);assert.equal(run.error.code,'MODEL_NOT_CONFIGURED');
  const detail=await f.call('/tasks/'+task.id);assert.equal(detail.task.nextRunAt,before);assert.ok(detail.runs.some(r=>r.trigger==='manual'&&r.status==='failed'));
 }finally{f.close();}
});
test('LUI rejects absent models and shares existing per-user daily AI budget',async()=>{
 const f=await fixture();try{assert.equal((await f.call('/previews','POST',{message:'每天早上8点AI资讯简报'})).status,503);}finally{f.close();}
 const g=await fixture({DEEPSEEK_API_KEY:'test-key',AI_USER_DAILY_LIMIT:0});try{
  const rejected=await g.call('/previews','POST',{message:'每天早上8点AI资讯简报'});assert.equal(rejected.status,429);assert.equal(rejected.error.code,'AI_DAILY_LIMIT');assert.equal((await g.call('/tasks')).tasks.length,0);
 }finally{g.close();}
});
test('preview requests are bounded per owner even without a model call',async()=>{
 const f=await fixture();try{
  for(let i=0;i<10;i++)assert.equal((await f.call('/previews','POST',{config})).status,200);
  assert.equal((await f.call('/previews','POST',{config})).status,429);
  assert.equal((await f.call('/previews','POST',{config},'b')).status,200);
 }finally{f.close();}
});
test('LUI never activates contradictory, approximate or cancelled requests',async()=>{
 const f=await fixture();try{
  for(const message of ['每天早上8点或者9点发新闻','每天工作日早上8点整理AI资讯','不要每天早上8点给我AI资讯','每天早上8点左右整理AI资讯']) {
   const answer=await f.call('/previews','POST',{message});assert.equal(answer.status,200);assert.ok(answer.clarification,message);assert.equal(answer.preview,null);
  }
 }finally{f.close();}
});
test('edit preview is revision bound and duplicate GUI creates the same live task',async()=>{
 const f=await fixture();try{
  const created=await create(f),duplicate=await create(f);assert.equal(created.task.id,duplicate.task.id);assert.equal(duplicate.duplicate,true);
  const preview=await f.call('/previews','POST',{taskId:created.task.id,config:{...config,time:'09:00'}});assert.equal(preview.status,200);
  await f.call('/tasks/'+created.task.id,'PATCH',{action:'pause'});
  const confirmed=await f.call('/tasks/confirm','POST',{previewId:preview.preview.id,confirmationToken:preview.preview.confirmationToken});assert.equal(confirmed.status,409);assert.equal(confirmed.error.code,'TASK_CHANGED');
  assert.equal((await f.call('/tasks/'+created.task.id)).task.config.time,'08:00');
 }finally{f.close();}
});
test('hourly scanner can execute with explicit two-hour grace while larger misses skip',async()=>{
 const f=await fixture({NEWS_SCHEDULER_GRACE_MINUTES:'120'});try{
  const {task}=await create(f);
  const execution=await scheduler({env:f.env,now:new Date('2026-10-15T01:00:00Z')});assert.equal(execution.claimed,1);assert.equal(execution.skipped,0);assert.equal(execution.failed,1);
  const next=await scheduler({env:f.env,now:new Date('2026-10-16T03:00:00Z')});assert.equal(next.skipped,1);
  const detail=await f.call('/tasks/'+task.id);assert.ok(detail.runs.some(r=>r.error?.code==='MISSED_EXECUTION'));
 }finally{f.close();}
});
test('invalid configured scheduling grace fails before claiming a task',async()=>{
 const f=await fixture({NEWS_SCHEDULER_GRACE_MINUTES:'1000'});try{
  await create(f);await assert.rejects(()=>scheduler({env:f.env,now:new Date('2026-10-15T00:00:00Z')}),{code:'INVALID_SCHEDULER_CONFIG'});
  assert.equal((await f.db.prepare('SELECT count(*) AS n FROM news_runs').first()).n,0);
 }finally{f.close();}
});
test('restart recovery records expired lease failure on both run and task without re-execution',async()=>{
 const f=await fixture();try{
  const {task}=await create(f);
  await f.db.prepare('UPDATE news_tasks SET claim_id=?,claim_until=?,next_run_at=? WHERE id=?').bind('run_interrupted','2026-10-15T00:02:00.000Z','2026-10-16T00:00:00.000Z',task.id).run();
  await f.db.prepare("INSERT INTO news_runs(id,task_id,user_id,trigger,occurrence_at,status,task_revision,started_at) VALUES(?,?,?,'scheduled',?,'running',1,?)").bind('run_interrupted',task.id,'a','2026-10-15T00:00:00.000Z','2026-10-15T00:00:00.000Z').run();
  assert.equal((await scheduler({env:f.env,now:new Date('2026-10-15T00:03:00Z')})).claimed,0);
  const detail=await f.call('/tasks/'+task.id);assert.equal(detail.runs[0].status,'failed');assert.equal(detail.task.lastError.code,'EXECUTION_INTERRUPTED');assert.equal(detail.runs.length,1);
 }finally{f.close();}
});
test('stale pause and delete revisions cannot overwrite a newer edited task or log a false action',async()=>{
 const f=await fixture();try{
  const {task}=await create(f);const preview=await f.call('/previews','POST',{taskId:task.id,config:{...config,time:'09:00'}});
  const edited=await f.call('/tasks/confirm','POST',{previewId:preview.preview.id,confirmationToken:preview.preview.confirmationToken});assert.equal(edited.task.revision,2);
  for(const method of ['PATCH','DELETE']){
   const failed=await f.call('/tasks/'+task.id,method,method==='PATCH'?{action:'pause',revision:1}:{revision:1});assert.equal(failed.status,409);assert.equal(failed.error.code,'TASK_CHANGED');
  }
  assert.equal((await f.call('/tasks/'+task.id)).task.status,'active');assert.equal((await f.db.prepare("SELECT count(*) AS n FROM news_actions WHERE action IN ('pause','delete')").first()).n,0);
  assert.equal((await f.call('/tasks/'+task.id,'PATCH',{action:'pause',revision:2})).status,200);
 }finally{f.close();}
});
test('scheduler capability formats short scans as seconds and states estimate rather than maximum guarantee',async()=>{
 const f=await fixture({NEWS_SCHEDULER_ENABLED:'true',NEWS_SCHEDULER_INTERVAL_MS:'1000'});try{
  const {scheduler}=await f.call('/sources');assert.ok(scheduler.expectedDelay.includes('1秒'));assert.ok(scheduler.expectedDelay.includes('估计'));assert.equal(scheduler.maxDelayIsEstimate,true);
 }finally{f.close();}
});
