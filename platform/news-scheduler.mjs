import {NewsError,uid,iso,clock,nextDaily,fail} from './news-core.mjs';
import {NewsStore} from './news-store.mjs';
import {runNewsAgent} from './news-agent.mjs';
const LEASE_MS=120000;
export function newsSchedulerSettings(env={}) {
 const graceMinutes=Number(env.NEWS_SCHEDULER_GRACE_MINUTES??15);
 if(!Number.isInteger(graceMinutes)||graceMinutes<15||graceMinutes>180)fail('INVALID_SCHEDULER_CONFIG',503,'调度宽限须为15至180分钟的整数。');
 const scanIntervalMinutes=env.NEWS_SCHEDULER_SCAN_MINUTES!==undefined?Number(env.NEWS_SCHEDULER_SCAN_MINUTES):Number(env.NEWS_SCHEDULER_INTERVAL_MS??15000)/60000;
 const capacityPerTick=Number(env.NEWS_SCHEDULER_BATCH_LIMIT??5);
 if(!Number.isFinite(scanIntervalMinutes)||scanIntervalMinutes<=0||scanIntervalMinutes>180||!Number.isInteger(capacityPerTick)||capacityPerTick<1||capacityPerTick>20)fail('INVALID_SCHEDULER_CONFIG',503,'调度扫描间隔或单轮容量配置无效。');
 const intervalLabel=scanIntervalMinutes<1?`${Math.max(1,Math.round(scanIntervalMinutes*60))}秒`:`${Number(scanIntervalMinutes.toFixed(1))}分钟`;
 const uncongestedEstimateMinutes=Number((scanIntervalMinutes+2).toFixed(1));
 return {configured:env.NEWS_SCHEDULER_ENABLED==='true',kind:env.NEWS_SCHEDULER_ENABLED==='true'?(env.NEWS_SCHEDULER_KIND??'local-polling'):'unconfigured',scanIntervalMinutes,graceMinutes,capacityPerTick,expectedDelayMinutes:uncongestedEstimateMinutes,maxDelayMinutes:uncongestedEstimateMinutes,maxDelayIsEstimate:true,uncongestedEstimateMinutes,expectedDelay:`扫描约每${intervalLabel}一次，执行可能再需约2分钟；这是无积压估计，积压会增加等待时间。`};
}
async function finishRun(store,run,{status,error=null,trace=[],briefId=null,at}) {
 await store.db.batch([
  store.db.prepare("UPDATE news_runs SET status=?,finished_at=?,error_json=?,trace_json=?,brief_id=? WHERE id=? AND status='running'").bind(status,at,error?JSON.stringify(error):null,JSON.stringify(trace),briefId,run.id),
  store.db.prepare('UPDATE news_tasks SET claim_id=NULL,claim_until=NULL,last_run_at=?,last_error_json=? WHERE id=? AND claim_id=?').bind(at,error?JSON.stringify(error):null,run.task_id,run.id),
 ]);
}
export async function executeClaimedRun({env,task,run,now=new Date()}) {
 const store=new NewsStore(env.DB),trace=[];
 const checkCancelled=async()=>{
  const current=await store.one('SELECT status,revision,claim_id FROM news_tasks WHERE id=? AND user_id=?',task.id,task.user_id);
  if(!current||current.status!==task.status||current.status==='deleted'||current.revision!==run.task_revision||current.claim_id!==run.id)throw new NewsError('TASK_CANCELLED',409,'任务已暂停、修改或删除，本次运行已取消。',trace);
 };
 try{
  await checkCancelled();
  const prior=run.trigger==='scheduled'?await store.all('SELECT item_id FROM news_deliveries WHERE task_id=?',task.id):[];
  const brief=await runNewsAgent({env,userId:task.user_id,config:JSON.parse(task.config_json),now,excludeItemIds:prior.map(i=>i.item_id),trace,checkCancelled});
  const saved=await store.saveBrief({brief,userId:task.user_id,taskId:task.id,runId:run.id,trigger:run.trigger,guard:{revision:run.task_revision,status:task.status}});
  await finishRun(store,run,{status:'succeeded',trace,briefId:saved.id,at:clock(env)});
  return {brief:saved,run:store.runView(await store.one('SELECT * FROM news_runs WHERE id=?',run.id))};
 }catch(problem){
  const error=problem instanceof NewsError?problem:new NewsError('NEWS_EXECUTION_FAILED',500,'资讯简报运行失败。');
  await finishRun(store,run,{status:error.code==='TASK_CANCELLED'?'cancelled':'failed',error:{code:error.code,message:error.message},trace:error.trace?.length?error.trace:trace,at:clock(env)});
  error.trace=error.trace?.length?error.trace:trace;error.run=store.runView(await store.one('SELECT * FROM news_runs WHERE id=?',run.id));throw error;
 }
}
export async function runManualNewsTask({env,userId,taskId,now=new Date()}) {
 const store=new NewsStore(env.DB),task=await store.ownedTask(taskId,userId),at=iso(now),id=uid('run');
 // A task has one lease shared by both manual and scheduled execution.
 await store.db.batch([
  store.db.prepare("UPDATE news_tasks SET claim_id=?,claim_until=? WHERE id=? AND user_id=? AND status!='deleted' AND revision=? AND (claim_id IS NULL OR claim_until<=?)").bind(id,iso(new Date(at).getTime()+LEASE_MS),taskId,userId,task.revision,at),
  store.db.prepare("INSERT INTO news_runs(id,task_id,user_id,trigger,occurrence_at,status,task_revision,started_at) SELECT ?,?,?,'manual',?,'running',?,? WHERE EXISTS(SELECT 1 FROM news_tasks WHERE id=? AND claim_id=?)").bind(id,taskId,userId,at,task.revision,at,taskId,id),
 ]);
 const run=await store.one('SELECT * FROM news_runs WHERE id=?',id);if(!run)throw new NewsError('TASK_BUSY',409,'该任务正在执行，请等待当前结果。');
 return executeClaimedRun({env,task,run,now});
}
/** Deterministic persisted due polling. One occurrence is claimed once by DB CAS.
 * Crashed leases fail after 120s; they are never rerun or silently caught up.
 */
export async function runNewsScheduler({env,now=new Date(),limit}={}) {
 const settings=newsSchedulerSettings(env);
 const store=new NewsStore(env.DB),at=iso(now),startedMs=Date.now(),result={claimed:0,completed:0,failed:0,skipped:0};
 // Restart recovery records a visible failure instead of retrying side effects.
 await store.db.batch([
  store.db.prepare("UPDATE news_runs SET status='failed',finished_at=?,error_json=? WHERE status='running' AND id IN(SELECT claim_id FROM news_tasks WHERE claim_until<=?)").bind(at,JSON.stringify({code:'EXECUTION_INTERRUPTED',message:'执行租约已过期，可能发生服务重启；本次不自动重试。'}),at),
  store.db.prepare('UPDATE news_tasks SET last_run_at=?,last_error_json=(SELECT error_json FROM news_runs WHERE id=news_tasks.claim_id),claim_id=NULL,claim_until=NULL WHERE claim_until<=?').bind(at,at),
 ]);
 const due=await store.all("SELECT * FROM news_tasks WHERE status='active' AND next_run_at<=? AND claim_id IS NULL ORDER BY next_run_at,id LIMIT ?",at,Math.max(1,Math.min(20,Number(limit)||settings.capacityPerTick)));
 for(const task of due){
  const claimedAt=iso(new Date(at).getTime()+Date.now()-startedMs);
  const id=uid('run'),config=JSON.parse(task.config_json),missed=new Date(claimedAt)-new Date(task.next_run_at)>settings.graceMinutes*60000;
  const error=missed?JSON.stringify({code:'MISSED_EXECUTION',message:`错过执行超过${settings.graceMinutes}分钟，本次跳过；下一次按每日香港时间执行。`}):null;
  await store.db.batch([
   store.db.prepare("UPDATE news_tasks SET next_run_at=?,claim_id=?,claim_until=? WHERE id=? AND status='active' AND revision=? AND next_run_at=? AND claim_id IS NULL").bind(nextDaily(config.time,claimedAt),id,iso(new Date(claimedAt).getTime()+LEASE_MS),task.id,task.revision,task.next_run_at),
   store.db.prepare('INSERT OR IGNORE INTO news_runs(id,task_id,user_id,trigger,occurrence_at,status,task_revision,started_at,finished_at,error_json) SELECT ?,?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM news_tasks WHERE id=? AND claim_id=?)').bind(id,task.id,task.user_id,'scheduled',task.next_run_at,missed?'skipped':'running',task.revision,claimedAt,missed?claimedAt:null,error,task.id,id),
  ]);
  const run=await store.one('SELECT * FROM news_runs WHERE id=?',id);if(!run)continue;result.claimed++;
  if(missed){result.skipped++;await store.run('UPDATE news_tasks SET claim_id=NULL,claim_until=NULL,last_run_at=?,last_error_json=? WHERE id=? AND claim_id=?',claimedAt,error,task.id,id);continue;}
  try{await executeClaimedRun({env,task,run,now:new Date(claimedAt)});result.completed++;}catch{result.failed++;}
 }
 return result;
}
/** Real wall-clock local ticker. No test clock progression or UI animations. */
export function startNewsScheduler({env,intervalMs=15000,onError=()=>{}}={}) {
 if(!Number.isInteger(intervalMs)||intervalMs<1000||intervalMs>60000)throw new Error('Invalid news scheduler interval');
 let stopped=false,running=false,inFlight=Promise.resolve();
 const tick=async()=>{if(stopped||running)return;running=true;try{await runNewsScheduler({env,now:new Date()});}catch(e){onError({code:e.code??'SCHEDULER_FAILED',message:'资讯调度器本轮失败。'});}finally{running=false;}};
 const launch=()=>{if(!running&&!stopped)inFlight=tick();};
 const timer=setInterval(launch,intervalMs);timer.unref?.();launch();
 return async()=>{stopped=true;clearInterval(timer);await inFlight;};
}
