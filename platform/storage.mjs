export const now = () => new Date().toISOString();
export const id = () => crypto.randomUUID();
export const parse = value => JSON.parse(value);
export const initialState = () => ({ schemaVersion: 1, activeDay: 1, lessonIds: [], docs: { brief: '', research: '', prd: '', review: '', retro: '' }, agentConfig: { systemPrompt: '', enabledTools: ['search_knowledge', 'read_notice', 'build_checklist'] }, decisions: { scope: '', priority: '', release: '', rationale: '' }, board: [], notes: '' });

export class PlatformError extends Error {
  constructor(status, code, message, details) { super(message); Object.assign(this, { status, code, details }); }
}
export const fail = (status, code, message, details) => { throw new PlatformError(status, code, message, details); };

export class Storage {
  constructor(db) { this.db = db; }
  stmt(sql, ...values) { return this.db.prepare(sql).bind(...values); }
  async one(sql, ...values) { return this.stmt(sql, ...values).first(); }
  async all(sql, ...values) { return (await this.stmt(sql, ...values).all()).results; }
  async run(sql, ...values) { return this.stmt(sql, ...values).run(); }
  async user(userId) { return this.one('SELECT * FROM users WHERE id=?', userId); }
  async enrollment(userId, courseId = 'ai-pm') {
    const row = await this.one('SELECT * FROM enrollments WHERE user_id=? AND course_id=?', userId, courseId);
    if (!row) fail(404, 'NOT_ENROLLED', '请先报名课程。');
    return row;
  }
  async enroll(userId) {
    await this.run('INSERT INTO enrollments(user_id,course_id,state_json,created_at,updated_at) VALUES(?,?,?,?,?) ON CONFLICT(user_id,course_id) DO NOTHING', userId, 'ai-pm', JSON.stringify(initialState()), now(), now());
    return this.enrollment(userId);
  }
  async state(userId, courseId = 'ai-pm') {
    const row = await this.enrollment(userId, courseId);
    const diagnostics = await this.all('SELECT result_json,phase FROM diagnostics WHERE user_id=? AND course_id=?', userId, courseId);
    const state = parse(row.state_json);
    for (const d of diagnostics) state[d.phase === 'pre' ? 'pretest' : 'posttest'] = parse(d.result_json);
    const submissions = (await this.all('SELECT * FROM submissions WHERE user_id=? AND course_id=? ORDER BY created_at,id', userId, courseId)).map(s => ({ id: s.id, day: s.day, revision: s.saved_revision, evidence: parse(s.evidence_json), stale: !!s.stale, createdAt: s.created_at }));
    const runs = (await this.all('SELECT * FROM runs WHERE user_id=? AND course_id=? ORDER BY created_at,id', userId, courseId)).map(r => ({ ...parse(r.run_json), revision:r.saved_revision,stale: !!r.stale }));
    const messages = (await this.all('SELECT message_json FROM messages WHERE user_id=? AND course_id=? ORDER BY created_at,id', userId, courseId)).map(m => parse(m.message_json));
    const chatAttempts = (await this.all('SELECT attempt_json FROM role_attempts WHERE user_id=? AND course_id=? ORDER BY created_at,id',userId,courseId)).map(r=>parse(r.attempt_json));
    const reports = await this.reports(userId, courseId);
    const report = reports.find(r=>!r.stale) ?? reports[0] ?? null;
    const job = await this.one('SELECT * FROM report_jobs WHERE user_id=? AND course_id=?',userId,courseId);
    const reportJob = job ? {status:job.status,...(job.error_code?{errorCode:job.error_code}:{}),...(job.message?{message:job.message}:{}),...(job.report_id?{reportId:job.report_id}:{})} : report ? {status:report.stale?'pending':'ready',...(!report.stale?{reportId:report.id}:{})} : null;
    const revisions = (await this.all('SELECT * FROM revision_records WHERE user_id=? AND course_id=? ORDER BY saved_revision DESC LIMIT 30',userId,courseId)).map(r=>({id:r.id,type:'revision-record',revision:r.saved_revision,createdAt:r.created_at,before:parse(r.before_json),after:parse(r.after_json)}));
    return { courseId, state, revision: row.revision, completedDays: submissions.filter(s => !s.stale).map(s => s.day).sort((a,b) => a-b), runs, messages, chatAttempts, submissions, revisions, report, reportJob, updatedAt: row.updated_at };
  }
  async reports(userId, courseId) {
    const sql = 'SELECT * FROM reports WHERE user_id=?' + (courseId ? ' AND course_id=?' : '') + ' ORDER BY created_at DESC,id DESC';
    const rows = await this.all(sql, ...[userId, ...(courseId ? [courseId] : [])]);
    const result = [];
    for (const r of rows) {
      const reviews = await this.all('SELECT id,reviewer_id,scores_json,notes,created_at FROM report_reviews WHERE report_id=? ORDER BY created_at,id', r.id);
      const original=parse(r.report_json);
      result.push({ ...original,status:reviews.length?'reviewed':original.status,stale: !!r.stale, reviews: reviews.map(x => ({ id: x.id, reviewerId: x.reviewer_id, scores: parse(x.scores_json), notes: x.notes, createdAt: x.created_at })) });
    }
    return result;
  }
  async artifacts(userId) {
    return (await this.all('SELECT * FROM artifacts WHERE user_id=? ORDER BY created_at,id', userId)).map(a => ({ id: a.id, title: a.title, content: a.content, sourceVersion: a.source_version, kind: a.kind, countsForCompletion: false, createdAt: a.created_at }));
  }
  /** Update with optimistic lock; the mutation token guards every dependent statement in the batch. */
  async mutate(row, state, { invalidateDay, invalidateReports = false, invalidateRuns = false, extras = [] } = {}) {
    const token = id(), nextRevision = row.revision + 1;
    const guard = 'EXISTS(SELECT 1 FROM enrollments WHERE user_id=? AND course_id=? AND mutation_id=?)';
    const guardValues = [row.user_id, row.course_id, token];
    const statements = [this.stmt('UPDATE enrollments SET state_json=?,revision=revision+1,mutation_id=?,updated_at=? WHERE user_id=? AND course_id=? AND revision=?', JSON.stringify(state), token, now(), row.user_id, row.course_id, row.revision)];
    if (row.state_json !== JSON.stringify(state)) {
      const before=parse(row.state_json),changedBefore={},changedAfter={};
      for (const key of ['docs','agentConfig','decisions','board']) if(JSON.stringify(before[key])!==JSON.stringify(state[key])) {changedBefore[key]=before[key];changedAfter[key]=state[key];}
      if(Object.keys(changedBefore).length) statements.push(this.stmt(`INSERT INTO revision_records(id,user_id,course_id,before_json,after_json,saved_revision,created_at) SELECT ?,?,?,?,?,?,? WHERE ${guard}`,id(),row.user_id,row.course_id,JSON.stringify(changedBefore),JSON.stringify(changedAfter),nextRevision,now(),...guardValues));
    }
    if (invalidateDay) statements.push(this.stmt(`UPDATE submissions SET stale=1 WHERE user_id=? AND course_id=? AND day>=? AND ${guard}`, row.user_id, row.course_id, invalidateDay, ...guardValues));
    if (invalidateDay || invalidateReports) statements.push(this.stmt(`UPDATE reports SET stale=1 WHERE user_id=? AND course_id=? AND ${guard}`, row.user_id, row.course_id, ...guardValues));
    if (invalidateDay || invalidateReports) statements.push(this.stmt(`UPDATE report_jobs SET evidence_version=evidence_version+1,status='pending',token='',error_code=NULL,message=NULL,report_id=NULL,started_at=NULL,updated_at=? WHERE user_id=? AND course_id=? AND ${guard}`,now(),row.user_id,row.course_id,...guardValues));
    if (invalidateRuns) statements.push(this.stmt(`UPDATE runs SET stale=1 WHERE user_id=? AND course_id=? AND mode='candidate' AND ${guard}`, row.user_id, row.course_id, ...guardValues));
    for (const extra of extras) statements.push(this.stmt(extra.sql + ` AND ${guard}` + (extra.suffix ?? ''), ...extra.values, ...guardValues));
    const results = await this.db.batch(statements);
    if (Number(results[0].meta.changes) !== 1) fail(409, 'REVISION_CONFLICT', '内容已在其他页面更新，请刷新后合并未保存文字。');
    return nextRevision;
  }
  async reserveAI(userId, env) {
    const limit = (value, fallback) => {
      if (value === undefined || value === '') return fallback;
      const n = Number(value);
      if (!Number.isSafeInteger(n) || n < 0 || n > 100000) fail(503, 'INVALID_AI_BUDGET', '服务端模型预算配置无效。');
      return n;
    };
    const userLimit = limit(env.AI_USER_DAILY_LIMIT ?? env.PLATFORM_AI_USER_DAILY_LIMIT, 30);
    const globalLimit = limit(env.AI_GLOBAL_DAILY_LIMIT ?? env.PLATFORM_AI_GLOBAL_DAILY_LIMIT, 200);
    const day = now().slice(0,10), jsonPath = '$."' + userId + '"';
    const reservation = await this.one(`INSERT INTO ai_daily_usage(day,total,users_json)
      SELECT ?,1,json_object(?,1) WHERE ?>0 AND ?>0
      ON CONFLICT(day) DO UPDATE SET total=total+1,
        users_json=json_set(users_json,?,coalesce(json_extract(users_json,?),0)+1)
      WHERE total<? AND coalesce(json_extract(users_json,?),0)<?
      RETURNING total`, day, userId, userLimit, globalLimit, jsonPath, jsonPath, globalLimit, jsonPath, userLimit);
    if (!reservation) fail(429, 'AI_DAILY_LIMIT', '今日模型请求额度已用完，请明日继续。');
  }
  /** Async model results append to the current row without replacing a concurrently edited state. */
  async persistRun(row,run,config) {
    const configJSON=JSON.stringify(config),token=id(),timestamp=now();
    await this.db.batch([
      this.stmt(`INSERT INTO runs(id,user_id,course_id,mode,run_json,config_json,saved_revision,stale,created_at)
        SELECT ?,user_id,course_id,?,?,?,revision+1,
          CASE WHEN ?='candidate' AND json_extract(state_json,'$.agentConfig')<>json(?) THEN 1 ELSE 0 END,?
        FROM enrollments WHERE user_id=? AND course_id=?`,run.id,run.mode,JSON.stringify(run),configJSON,run.mode,configJSON,run.createdAt,row.user_id,row.course_id),
      this.stmt('UPDATE enrollments SET revision=revision+1,mutation_id=?,updated_at=? WHERE user_id=? AND course_id=?',token,timestamp,row.user_id,row.course_id),
      this.stmt("UPDATE submissions SET stale=1 WHERE user_id=? AND course_id=? AND day>=4 AND EXISTS(SELECT 1 FROM runs WHERE id=? AND stale=0 AND json_extract(run_json,'$.status')='succeeded')",row.user_id,row.course_id,run.id),
      this.stmt("UPDATE reports SET stale=1 WHERE user_id=? AND course_id=? AND EXISTS(SELECT 1 FROM runs WHERE id=? AND user_id=? AND course_id=? AND stale=0 AND json_extract(run_json,'$.status')='succeeded')",row.user_id,row.course_id,run.id,row.user_id,row.course_id),
      this.stmt("UPDATE report_jobs SET evidence_version=evidence_version+1,status='pending',token='',error_code=NULL,message=NULL,report_id=NULL,started_at=NULL,updated_at=? WHERE user_id=? AND course_id=? AND EXISTS(SELECT 1 FROM runs WHERE id=? AND user_id=? AND course_id=? AND stale=0 AND json_extract(run_json,'$.status')='succeeded')",timestamp,row.user_id,row.course_id,run.id,row.user_id,row.course_id),
    ]);
    const stored=await this.one('SELECT saved_revision,stale FROM runs WHERE id=? AND user_id=?',run.id,row.user_id);
    return {...run,revision:stored.saved_revision,stale:!!stored.stale};
  }
  async persistMessage(row,message,attempt) {
    const statements=[];
    if (attempt) statements.push(this.stmt('INSERT INTO role_attempts(id,user_id,course_id,role,status,attempt_json,created_at) VALUES(?,?,?,?,?,?,?)',attempt.id,row.user_id,row.course_id,attempt.role,attempt.status,JSON.stringify(attempt),attempt.createdAt));
    if (message) {
      statements.push(this.stmt('INSERT INTO messages(id,user_id,course_id,role,message_json,created_at) VALUES(?,?,?,?,?,?)',message.id,row.user_id,row.course_id,message.role,JSON.stringify(message),message.createdAt));
      // Clear only the sent text; another tab may have already written a new draft.
      statements.push(this.stmt("UPDATE enrollments SET state_json=CASE WHEN json_extract(state_json,?)=? THEN json_set(state_json,?,'') ELSE state_json END,revision=revision+1,mutation_id=?,updated_at=? WHERE user_id=? AND course_id=?",`$.chatDrafts.${message.role}`,message.content,`$.chatDrafts.${message.role}`,id(),now(),row.user_id,row.course_id));
      statements.push(this.stmt('UPDATE reports SET stale=1 WHERE user_id=? AND course_id=?',row.user_id,row.course_id));
      statements.push(this.stmt("UPDATE report_jobs SET evidence_version=evidence_version+1,status='pending',token='',error_code=NULL,message=NULL,report_id=NULL,started_at=NULL,updated_at=? WHERE user_id=? AND course_id=?",now(),row.user_id,row.course_id));
    } else statements.push(this.stmt('UPDATE enrollments SET revision=revision+1,mutation_id=?,updated_at=? WHERE user_id=? AND course_id=?',id(),now(),row.user_id,row.course_id));
    await this.db.batch(statements);
  }
  /** Persist a lease before calling the provider. A live lease coalesces retries. */
  async startReport(row) {
    const token=id(),timestamp=now(),expired=new Date(Date.now()-90000).toISOString();
    const result=await this.run(`INSERT INTO report_jobs(user_id,course_id,token,status,started_at,updated_at)
      SELECT user_id,course_id,?,'running',?,? FROM enrollments WHERE user_id=? AND course_id=? AND revision=?
      ON CONFLICT(user_id,course_id) DO UPDATE SET token=excluded.token,status='running',error_code=NULL,message=NULL,report_id=NULL,started_at=excluded.started_at,updated_at=excluded.updated_at
      WHERE report_jobs.status<>'running' OR report_jobs.started_at<?`,token,timestamp,timestamp,row.user_id,row.course_id,row.revision,expired);
    if (!result.meta.changes) return null;
    return this.one('SELECT * FROM report_jobs WHERE user_id=? AND course_id=? AND token=?',row.user_id,row.course_id,token);
  }
  /** A result is current only while both its lease and effective evidence version match. */
  async finishReport(job,report,error) {
    const guard="EXISTS(SELECT 1 FROM report_jobs WHERE user_id=? AND course_id=? AND token=? AND evidence_version=? AND status='running')";
    const values=[job.user_id,job.course_id,job.token,job.evidence_version];
    const statements=[];
    if (report) {
      statements.push(this.stmt(`UPDATE reports SET stale=1 WHERE user_id=? AND course_id=? AND ${guard}`,job.user_id,job.course_id,...values));
      statements.push(this.stmt(`INSERT INTO reports(id,user_id,course_id,report_json,saved_revision,created_at) SELECT ?,?,?,?,?,? WHERE ${guard}`,report.id,job.user_id,job.course_id,JSON.stringify(report),report.revision,report.createdAt,...values));
    }
    statements.push(this.stmt(`UPDATE report_jobs SET status=?,error_code=?,message=?,report_id=?,updated_at=? WHERE user_id=? AND course_id=? AND token=? AND evidence_version=? AND status='running'`,report?'ready':'failed',error?.code??null,error?.message??null,report?.id??null,now(),...values));
    await this.db.batch(statements);
  }
  async authorizedUser(actor, targetId) {
    if (actor.role === 'admin') return true;
    if (actor.role !== 'teacher') return false;
    return !!await this.one('SELECT 1 AS granted FROM class_members m JOIN teacher_class_grants g ON g.class_id=m.class_id WHERE g.teacher_id=? AND m.user_id=? LIMIT 1', actor.id, targetId);
  }
}
