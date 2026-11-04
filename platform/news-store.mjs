import {NewsError,fail,uid,clock,iso,nextDaily,fingerprint} from './news-core.mjs';
export class NewsStore {
 constructor(db) {if(!db?.prepare||!db?.batch)fail('STORAGE_NOT_CONFIGURED',503,'资讯任务持久化存储尚未配置。');this.db=db;}
 one(sql,...values){return this.db.prepare(sql).bind(...values).first();}
 async all(sql,...values){return (await this.db.prepare(sql).bind(...values).all()).results??[];}
 run(sql,...values){return this.db.prepare(sql).bind(...values).run();}
 async rate(userId,action,now,limit=10) {
  const row=await this.one('INSERT INTO news_rate_windows(user_id,action,minute,count) VALUES(?,?,?,1) ON CONFLICT(user_id,action,minute) DO UPDATE SET count=count+1 WHERE count<? RETURNING count',userId,action,now.slice(0,16),limit);
  if(!row)fail('NEWS_RATE_LIMIT',429,'操作较频繁，请稍候再试。');
  await this.run('DELETE FROM news_rate_windows WHERE user_id=? AND minute<?',userId,iso(new Date(now).getTime()-86400000).slice(0,16));
 }
 task(row) {return row?{id:row.id,caseId:row.case_id,status:row.status,config:JSON.parse(row.config_json),revision:row.revision,nextRunAt:row.next_run_at,lastRunAt:row.last_run_at,lastError:row.last_error_json?JSON.parse(row.last_error_json):null,createdAt:row.created_at,updatedAt:row.updated_at}:null;}
 runView(row) {return {...row,taskId:row.task_id,startedAt:row.started_at,finishedAt:row.finished_at,occurrenceAt:row.occurrence_at,briefId:row.brief_id,error:row.error_json?JSON.parse(row.error_json):null,trace:JSON.parse(row.trace_json),user_id:undefined,error_json:undefined,trace_json:undefined};}
 brief(row) {return row?{id:row.id,taskId:row.task_id,runId:row.run_id,status:row.status,summary:row.summary,items:JSON.parse(row.items_json),trace:JSON.parse(row.trace_json),window:JSON.parse(row.window_json),trigger:row.trigger,model:row.model_json?JSON.parse(row.model_json):null,createdAt:row.created_at}:null;}
 async ownedTask(id,userId){const row=await this.one("SELECT * FROM news_tasks WHERE id=? AND user_id=? AND status!='deleted'",id,userId);if(!row)fail('NOT_FOUND',404,'任务不存在。');return row;}
 async preview(userId,config,{taskId,now}={}) {
  const task=taskId?await this.ownedTask(taskId,userId):null;
  const preview={id:uid('preview'),confirmationToken:crypto.randomUUID(),expiresAt:iso(new Date(now).getTime()+10*60000),config,kind:task?'edit':'create',...(task?{taskId:task.id}:{})};
  await this.run('INSERT INTO news_previews(id,user_id,token,config_json,kind,task_id,expected_revision,expires_at,created_at) VALUES(?,?,?,?,?,?,?,?,?)',preview.id,userId,preview.confirmationToken,JSON.stringify(config),preview.kind,task?.id??null,task?.revision??null,preview.expiresAt,now);return preview;
 }
 async confirm(userId,{previewId,confirmationToken},now) {
  const row=await this.one('SELECT * FROM news_previews WHERE id=? AND user_id=?',previewId,userId);if(!row)fail('NOT_FOUND',404,'待确认配置不存在。');
  if(row.token!==confirmationToken)fail('CONFIRMATION_INVALID',409,'确认凭证无效，请重新预览。');
  if(row.confirmed_task_id)return {task:this.task(await this.ownedTask(row.confirmed_task_id,userId)),duplicate:true};
  if(row.expires_at<=now)fail('CONFIRMATION_EXPIRED',409,'配置预览已过期，请重新预览后确认。');
  const config=JSON.parse(row.config_json),hash=await fingerprint(config),serialized=JSON.stringify(config),id=row.task_id??uid('task');
  const existing=await this.one("SELECT * FROM news_tasks WHERE user_id=? AND fingerprint=? AND status!='deleted'",userId,hash);
  if(row.kind==='create'&&!existing&&(await this.one("SELECT count(*) AS n FROM news_tasks WHERE user_id=? AND status!='deleted'",userId)).n>=20)fail('TASK_LIMIT',429,'最多保留20个任务，请先删除不需要的任务。');
  // Confirmed configuration and learning evidence must commit together.
  const audit=this.db.prepare('INSERT OR IGNORE INTO news_actions(id,user_id,task_id,action,config_json,created_at) SELECT id,user_id,confirmed_task_id,?,config_json,? FROM news_previews WHERE id=? AND user_id=? AND confirmed_task_id IS NOT NULL').bind(row.kind==='edit'?'edit':'confirm',now,row.id,userId);
  if(row.kind==='edit'){
   if(existing&&existing.id!==id)fail('DUPLICATE_TASK',409,'已存在相同任务，请管理现有任务。');
   await this.db.batch([
    this.db.prepare("UPDATE news_runs SET status='cancelled',finished_at=?,error_json=? WHERE task_id=? AND user_id=? AND status='running' AND EXISTS(SELECT 1 FROM news_tasks WHERE id=? AND revision=?)").bind(now,JSON.stringify({code:'TASK_CANCELLED',message:'任务配置已修改，本次运行已取消。'}),id,userId,id,row.expected_revision),
    this.db.prepare("UPDATE news_tasks SET config_json=?,fingerprint=?,next_run_at=?,revision=revision+1,claim_id=NULL,claim_until=NULL,updated_at=? WHERE id=? AND user_id=? AND status!='deleted' AND revision=? AND EXISTS(SELECT 1 FROM news_previews WHERE id=? AND confirmed_task_id IS NULL AND expires_at>?)").bind(serialized,hash,nextDaily(config.time,now),now,id,userId,row.expected_revision,row.id,now),
    this.db.prepare('UPDATE news_previews SET confirmed_task_id=? WHERE id=? AND EXISTS(SELECT 1 FROM news_tasks WHERE id=? AND user_id=? AND revision=? AND config_json=?)').bind(id,row.id,id,userId,row.expected_revision+1,serialized),
    audit,
   ]);
  }else{
   await this.db.batch([
    this.db.prepare("INSERT OR IGNORE INTO news_tasks(id,user_id,config_json,fingerprint,status,next_run_at,created_at,updated_at) SELECT ?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM news_previews WHERE id=? AND confirmed_task_id IS NULL AND expires_at>?) AND (SELECT count(*) FROM news_tasks WHERE user_id=? AND status!='deleted')<20").bind(id,userId,serialized,hash,'active',nextDaily(config.time,now),now,now,row.id,now,userId),
    this.db.prepare("UPDATE news_previews SET confirmed_task_id=(SELECT id FROM news_tasks WHERE user_id=? AND fingerprint=? AND status!='deleted') WHERE id=? AND confirmed_task_id IS NULL AND expires_at>?").bind(userId,hash,row.id,now),
    audit,
   ]);
  }
  const final=await this.one('SELECT * FROM news_previews WHERE id=? AND user_id=?',row.id,userId);
  if(!final.confirmed_task_id)fail('TASK_CHANGED',409,'任务已变化，请重新预览后确认。');
  return {task:this.task(await this.ownedTask(final.confirmed_task_id,userId)),duplicate:!!existing&&row.kind==='create'};
 }
 async setStatus(id,userId,status,now,expectedRevision) {
  const task=await this.ownedTask(id,userId),next=status==='active'?nextDaily(JSON.parse(task.config_json).time,now):task.next_run_at;
  if(expectedRevision!==undefined&&(!Number.isInteger(expectedRevision)||expectedRevision<1))fail('INVALID_REVISION',422,'任务版本格式无效。');
  if(expectedRevision!==undefined&&expectedRevision!==task.revision)fail('TASK_CHANGED',409,'任务已变化，请刷新后重试。');
  const results=await this.db.batch([
   this.db.prepare("UPDATE news_runs SET status='cancelled',finished_at=?,error_json=? WHERE task_id=? AND user_id=? AND status='running' AND EXISTS(SELECT 1 FROM news_tasks WHERE id=? AND user_id=? AND revision=? AND status!='deleted')").bind(now,JSON.stringify({code:'TASK_CANCELLED',message:'任务状态已改变，本次运行已取消。'}),id,userId,id,userId,task.revision),
   this.db.prepare("UPDATE news_tasks SET status=?,next_run_at=?,revision=revision+1,claim_id=NULL,claim_until=NULL,updated_at=? WHERE id=? AND user_id=? AND revision=? AND status!='deleted'").bind(status,next,now,id,userId,task.revision),
  ]);
  if(results[1].meta?.changes!==1)fail('TASK_CHANGED',409,'任务已变化，请刷新后重试。');
  await this.run('INSERT INTO news_actions(id,user_id,task_id,action,created_at) VALUES(?,?,?,?,?)',uid('action'),userId,id,status==='deleted'?'delete':status==='paused'?'pause':'resume',now);
  return this.task(await this.one('SELECT * FROM news_tasks WHERE id=? AND user_id=?',id,userId));
 }
 async saveBrief({brief,userId,taskId=null,runId=null,trigger='manual',guard}) {
  const args=[brief.id,userId,taskId,runId,brief.status,brief.summary,JSON.stringify(brief.items),JSON.stringify(brief.trace),JSON.stringify(brief.window),trigger,brief.model?JSON.stringify(brief.model):null,brief.createdAt];
  const sql='INSERT INTO news_briefs(id,user_id,task_id,run_id,status,summary,items_json,trace_json,window_json,trigger,model_json,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)';
  if(!guard){await this.run(sql,...args);return {...brief,userId:undefined,taskId,runId,trigger};}
  // Publication guard belongs inside the SQLite/D1 transaction: cancellation,
  // deletion or editing while a model is pending cannot publish stale results.
  const statement=this.db.prepare(sql.replace('VALUES(?,?,?,?,?,?,?,?,?,?,?,?)','SELECT ?,?,?,?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM news_tasks WHERE id=? AND user_id=? AND revision=? AND claim_id=? AND status=?)')).bind(...args,taskId,userId,guard.revision,runId,guard.status);
  const statements=[statement];
  if(trigger==='scheduled')for(const item of brief.items)statements.push(this.db.prepare('INSERT OR IGNORE INTO news_deliveries(task_id,item_id,brief_id,delivered_at) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM news_briefs WHERE id=?)').bind(taskId,item.id,brief.id,brief.createdAt,brief.id));
  const results=await this.db.batch(statements);
  if(!results[0].meta?.changes)throw new NewsError('TASK_CANCELLED',409,'任务已暂停、修改或删除，本次结果未发布。',brief.trace);
  return {...brief,taskId,runId,trigger};
 }
}
/** Server evidence only; callers must authenticate userId before invoking. */
export async function readNewsEvidence({env,userId,limit=30}) {
 const store=new NewsStore(env.DB);limit=Math.max(1,Math.min(50,Number(limit)||30));
 const tasks=await store.all("SELECT * FROM news_tasks WHERE user_id=? ORDER BY updated_at DESC LIMIT ?",userId,limit);
 const runs=await store.all('SELECT * FROM news_runs WHERE user_id=? ORDER BY started_at DESC,id DESC LIMIT ?',userId,limit);
 const briefs=await store.all('SELECT * FROM news_briefs WHERE user_id=? ORDER BY created_at DESC,id DESC LIMIT ?',userId,limit);
 const items=[...new Map(briefs.flatMap(b=>JSON.parse(b.items_json)).map(i=>[i.id,i])).values()];
 const actions=await store.all('SELECT * FROM news_actions WHERE user_id=? ORDER BY created_at DESC,id DESC LIMIT ?',userId,limit);
 return {items,tasks:tasks.map(t=>store.task(t)),runs:runs.map(r=>store.runView(r)),briefs:briefs.map(b=>store.brief(b)),actions:actions.map(p=>({type:p.action,id:p.id,taskId:p.task_id,createdAt:p.created_at,config:p.config_json?JSON.parse(p.config_json):null}))};
}
