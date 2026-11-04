import { PlatformError, fail, id } from './storage.mjs';
import { COMPETENCIES, SAMPLE_QUESTIONS, SAMPLE_VERSION } from './question-seeds.mjs';

// SQLite/D1 clock, evaluated inside each conditional write. Never trust browser time.
const DB_NOW = "(CAST(strftime('%s','now') AS INTEGER)*1000+CAST(substr(strftime('%f','now'),4,3) AS INTEGER))";
const routes = {
  '/exams/catalog': ['GET'], '/exams/samples': ['GET'], '/exams/sample-record': ['POST'],
  '/exams/start': ['POST'], '/exams/attempt': ['GET', 'PUT'], '/exams/submit': ['POST'],
  '/exams/history': ['GET'], '/exams/wrong': ['GET'], '/exams/appeal': ['POST'], '/exams/appeals': ['GET'],
  '/admin/questions': ['GET', 'PUT'], '/admin/questions/review': ['POST'],
  '/admin/questions/publish': ['POST'], '/admin/questions/unpublish': ['POST'],
  '/admin/questions/appeals/resolve': ['POST'],
};
const publicPaths = new Set(['/exams/catalog', '/exams/samples']);
const questionFields = ['title', 'content', 'type', 'options', 'answer', 'explanation', 'competencyId', 'jobId', 'difficulty', 'estimatedTime', 'sourceType', 'sourceUrl', 'sourceNote', 'licenseId', 'licenseScope', 'licenseExpiresAt', 'author', 'qualityFlags', 'qualityEvidence'];
const iso = ms => ms === null || ms === undefined ? null : new Date(ms).toISOString();
const stamp = () => new Date().toISOString();
function json(value, status = 200, headers = {}) {
  return new Response(JSON.stringify(value), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });
}
const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
function keys(v, allowed) { if (!object(v) || Object.keys(v).some(k => !allowed.includes(k))) fail(422, 'INVALID_FIELDS', '请求含有不允许的字段。'); }
function text(v, max = 2000, min = 1) { if (typeof v !== 'string' || v.length > max || v.includes('\0') || v.trim().length < min) fail(422, 'INVALID_INPUT', '文字格式或长度无效。'); return v.trim(); }
function identifier(v) { const s = text(v, 100); if (!/^[a-zA-Z0-9_-]+$/.test(s)) fail(422, 'INVALID_ID', '标识符格式无效。'); return s; }
function revision(v) { if (!Number.isSafeInteger(v) || v < 0) fail(422, 'INVALID_REVISION', 'revision 必须为非负整数。'); return v; }
function questionVersion(v) { if (!Number.isSafeInteger(v) || v < 1) fail(422, 'INVALID_VERSION', '题目版本必须为正整数。'); return v; }
async function dbTime(store) { return Number((await store.one(`SELECT ${DB_NOW} AS ms`)).ms); }
const list = v => new Set(String(v ?? '').split(/[\s,;]+/).filter(Boolean));
// Matches main API grants; a client-controlled role or unverified local email is insufficient.
async function trustedRole(store, row, env) {
  if (!row) return 'student';
  if (list(env.ADMIN_USER_IDS).has(row.id)) return 'admin';
  if (list(env.TEACHER_USER_IDS).has(row.id)) return 'teacher';
  if (env.AUTH_MODE !== 'sites') return 'student';
  // Primary users.auth_provider/email are historical account anchors. Binding
  // Sites to an email-first account does not change those anchors. Only the
  // verified Sites identity's subject and label can support a Sites mail grant.
  const identity = await store.one("SELECT subject,label,verified_at FROM auth_identities WHERE user_id=? AND provider='sites' AND verified_at IS NOT NULL", row.id);
  if (!identity || !/^[a-zA-Z0-9:_-]{1,200}$/.test(identity.subject) || !Number.isFinite(Date.parse(identity.verified_at))) return 'student';
  const mail = identity.label?.trim().toLowerCase();
  if (mail && list(String(env.ADMIN_EMAILS ?? '').toLowerCase()).has(mail)) return 'admin';
  return mail && list(String(env.TEACHER_EMAILS ?? '').toLowerCase()).has(mail) ? 'teacher' : 'student';
}
async function requireStaff(store, actor, env, adminOnly = false) {
  const row = await store.one('SELECT * FROM users WHERE id=?', actor.id);
  const configuredRole = await trustedRole(store, row, env);
  // Main API's role is bound to THIS authentication context. A Sites user row
  // may also have a password identity, which does not prove the Sites mailbox.
  if (adminOnly ? configuredRole !== 'admin' || actor.role !== 'admin' : !['admin', 'teacher'].includes(configuredRole) || !['admin', 'teacher'].includes(actor.role)) fail(403, adminOnly ? 'ADMIN_REQUIRED' : 'STAFF_REQUIRED', '需要受信任的教研或管理员账号授权。');
  const role = configuredRole === 'admin' && actor.role === 'admin' ? 'admin' : 'teacher';
  return { ...row, role };
}
function validateQuestion(q, ready = false) {
  identifier(q.id); text(q.title, 200); text(q.content, 12000, 8); text(q.explanation, 12000, 40);
  if (!['single-choice', 'multiple-choice', 'true-false'].includes(q.type)) fail(422, 'INVALID_QUESTION', '仅支持有客观答案的选择题，不支持心理或主观评估。');
  if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 8 || (q.type === 'true-false' && q.options.length !== 2)) fail(422, 'INVALID_OPTIONS', '选项数量无效。');
  const optionIds = new Set(), optionTexts = new Set();
  for (const o of q.options) {
    keys(o, ['id', 'text']); identifier(o.id); const content = text(o.text, 2000);
    if (optionIds.has(o.id) || optionTexts.has(content)) fail(422, 'INVALID_OPTIONS', '选项标识和内容不能重复。');
    optionIds.add(o.id); optionTexts.add(content);
  }
  const answer = q.type === 'multiple-choice' ? q.answer : [q.answer];
  if (!Array.isArray(answer) || !answer.length || new Set(answer).size !== answer.length || answer.some(a => !optionIds.has(a))) fail(422, 'INVALID_ANSWER_KEY', '标准答案必须对应有效选项且不能重复。');
  if (!COMPETENCIES.some(c => c.id === q.competencyId)) fail(422, 'INVALID_COMPETENCY', '岗位能力标识无效。');
  identifier(q.jobId);
  if (!['easy', 'medium', 'hard'].includes(q.difficulty) || !Number.isSafeInteger(q.estimatedTime) || q.estimatedTime < 10 || q.estimatedTime > 1800) fail(422, 'INVALID_QUESTION', '难度或预计用时无效。');
  if (!['original', 'authorized', 'public-standard'].includes(q.sourceType)) fail(422, 'INVALID_SOURCE', '来源类型须可核验。');
  text(q.sourceNote, 3000, 10); text(q.licenseId, 200); text(q.licenseScope, 2000, 8);
  if (q.sourceUrl !== null) {
    let url; try { url = new URL(q.sourceUrl); } catch { fail(422, 'INVALID_SOURCE', '题目来源链接无效。'); }
    if (typeof q.sourceUrl !== 'string' || q.sourceUrl.length > 2000 || url.protocol !== 'https:' || url.username || url.password) fail(422, 'INVALID_SOURCE', '来源须为不含登录信息的 HTTPS 链接。');
  }
  if (q.sourceType !== 'original' && !q.sourceUrl) fail(422, 'INVALID_SOURCE', '授权或公开标准题须有明确来源链接。');
  if (q.licenseExpiresAt !== null && (typeof q.licenseExpiresAt !== 'string' || !Number.isFinite(Date.parse(q.licenseExpiresAt)))) fail(422, 'INVALID_LICENSE', '授权到期时间无效。');
  if (q.sourceType === 'authorized' && (q.licenseExpiresAt === null || Date.parse(q.licenseExpiresAt) <= Date.now())) fail(422, 'INVALID_LICENSE', '授权题须有尚未到期的使用授权。');
  keys(q.author, ['id', 'name', 'kind', 'userId']); identifier(q.author.id); text(q.author.name, 200);
  if (!['human', 'ai-assisted'].includes(q.author.kind) || (q.author.kind === 'human' && (q.author.userId !== q.author.id)) || (q.author.kind === 'ai-assisted' && q.author.userId !== null)) fail(422, 'INVALID_AUTHOR', '作者必须如实标注人类账号或 AI 辅助草稿。');
  if (q.author.kind === 'human') identifier(q.author.userId);
  if (!Array.isArray(q.qualityFlags) || q.qualityFlags.length > 30 || q.qualityFlags.some(f => typeof f !== 'string' || !f.trim() || f.length > 150)) fail(422, 'INVALID_QUALITY', '质量标记无效。');
  keys(q.qualityEvidence, ['source', 'solution', 'language', 'trial']);
  for (const v of Object.values(q.qualityEvidence)) text(v, 4000, 4);
  if (ready && (q.qualityFlags.length || ['source', 'solution', 'language', 'trial'].some(k => typeof q.qualityEvidence[k] !== 'string' || q.qualityEvidence[k].trim().length < 4))) fail(422, 'QUALITY_NOT_READY', '请完成来源核验、独立求解、语言检查与试做记录，清除未解决质量问题后再审核。');
  return q;
}
async function currentQuestion(store, questionId) {
  const row = await store.one('SELECT * FROM exam_questions WHERE id=?', identifier(questionId));
  if (!row) fail(404, 'QUESTION_NOT_FOUND', '题目不存在。'); return row;
}
const decode = row => ({ ...JSON.parse(row.data_json), id: row.id, version: row.version, status: row.status, updatedAt: row.updated_at });
function coauthors(row) { return JSON.parse(row.author_ids_json); }
async function reviewsFor(store, row) {
  return store.all('SELECT r.*,u.auth_provider,u.email FROM exam_reviews r JOIN users u ON u.id=r.reviewer_id WHERE r.question_id=? AND r.version=? ORDER BY r.reviewed_at,r.reviewer_id', row.id, row.version);
}
async function approvedReviewers(store, row, env) {
  const reviews = await reviewsFor(store, row);
  if (reviews.some(r => r.decision === 'reject')) return [];
  const authors = coauthors(row);
  const approved = [];
  for (const r of reviews) if (r.decision === 'approve' && !authors.includes(r.reviewer_id) && ['teacher', 'admin'].includes(await trustedRole(store, { ...r, id: r.reviewer_id }, env))) approved.push(r);
  return approved;
}
async function publishedQuestions(store, env) {
  const result = [];
  for (const row of await store.all("SELECT * FROM exam_questions WHERE status='published' ORDER BY id")) {
    try { validateQuestion(decode(row), true); } catch (error) { if (error instanceof PlatformError) continue; throw error; }
    if ((await approvedReviewers(store, row, env)).length >= 2) result.push(row);
  }
  return result;
}
function safeQuestion(q, content = true) {
  const fields = ['id', 'title', 'type', 'options', 'competencyId', 'jobId', 'difficulty', 'estimatedTime', 'version', 'sourceType', 'sourceUrl', 'licenseId'];
  if (content) fields.push('content'); else fields.splice(fields.indexOf('options'), 1);
  return Object.fromEntries(fields.map(k => [k, q[k]]));
}
function attemptJSON(row, { summary = false } = {}) {
  const snapshot = JSON.parse(row.snapshot_json), sample = row.mode === 'sample';
  const base = { id: row.id, mode: row.mode, status: row.status, paperId: row.paper_id, paperVersion: row.paper_version, revision: row.revision,
    startedAt: iso(row.started_at), deadlineAt: iso(row.deadline_at), updatedAt: iso(row.updated_at), submittedAt: iso(row.submitted_at),
    submissionReason: row.submission_reason, countsForCareer: !sample, selfReported: sample,
    ...(sample ? { sampleVersion: row.sample_version } : {}) };
  if (summary) return { ...base, questionCount: snapshot.questions.length, ...(row.status === 'submitted' ? { score: JSON.parse(row.result_json).score, total: JSON.parse(row.result_json).total } : {}) };
  return { ...base, questions: snapshot.questions.map(q => ({ ...safeQuestion(q), ...(sample ? { mode: 'sample', countsForCareer: false } : {}) })), answers: JSON.parse(row.answers_json), ...(row.status === 'submitted' ? { result: JSON.parse(row.result_json) } : {}) };
}
async function ownedAttempt(store, userId, attemptId) {
  const row = await store.one('SELECT * FROM exam_attempts WHERE id=? AND user_id=?', identifier(attemptId), userId);
  if (!row) fail(404, 'ATTEMPT_NOT_FOUND', '练习记录不存在。'); return row;
}
function validateAnswers(answers, questions) {
  if (!object(answers)) fail(422, 'INVALID_ANSWERS', '答案须为题目 ID 到选项 ID 的对象。');
  const result = {};
  for (const [questionId, value] of Object.entries(answers)) {
    const q = questions.find(q => q.id === questionId);
    if (!q) fail(422, 'INVALID_ANSWER', '答案含有本次练习之外的题目。');
    if (value === null) { result[questionId] = null; continue; }
    if (q.type === 'multiple-choice') {
      if (!Array.isArray(value) || value.length > q.options.length || new Set(value).size !== value.length || value.some(a => typeof a !== 'string' || !q.options.some(o => o.id === a))) fail(422, 'INVALID_ANSWER', '多选答案必须为不重复的有效选项数组。');
      result[questionId] = [...value].sort();
    } else {
      if (typeof value !== 'string' || !q.options.some(o => o.id === value)) fail(422, 'INVALID_ANSWER', '单选答案须为有效选项 ID。');
      result[questionId] = value;
    }
  }
  return result;
}
function grade(snapshot, answers, sample = false) {
  const items = snapshot.questions.map(q => {
    const provided = answers[q.id] ?? null;
    const correct = q.type === 'multiple-choice' ? Array.isArray(provided) && JSON.stringify([...provided].sort()) === JSON.stringify([...q.answer].sort()) : provided === q.answer;
    return { questionId: q.id, version: q.version, correct, answer: q.answer, provided, explanation: q.explanation, score: correct ? 1 : 0, maxScore: 1, competencyId: q.competencyId };
  });
  const points = items.reduce((n, q) => n + q.score, 0), total = items.length;
  const recommendations = COMPETENCIES.flatMap(c => {
    const relevant = items.filter(q => q.competencyId === c.id), wrong = relevant.filter(q => !q.correct);
    return wrong.length ? [{ competencyId: c.id, title: c.title, missed: wrong.length, total: relevant.length, message: `回看${c.title}的题目解析并再次练习。` }] : [];
  });
  return { score: Math.round(points / total * 100), points, total, items, recommendations, countsForCareer: !sample, assessmentType: sample ? 'teaching-sample' : 'objective-knowledge-practice' };
}
function attemptGuard(store, attemptId, userId, token) {
  return { sql: 'EXISTS(SELECT 1 FROM exam_attempts WHERE id=? AND user_id=? AND mutation_id=?)', values: [attemptId, userId, token] };
}
function eventStatement(store, actorId, action, targetId, details, guard) {
  return store.stmt(`INSERT INTO exam_events(id,actor_id,action,target_id,details_json,created_at) SELECT ?,?,?,?,?,? WHERE ${guard.sql}`, id(), actorId, action, targetId, JSON.stringify(details), stamp(), ...guard.values);
}
// Reads a durable snapshot, then commits grading only if that exact revision still exists.
// No losing CAS may write wrong-book entries, answer versions or audit events.
async function finalize(store, row, expectedRevision, timeoutOnly = false) {
  if (row.status === 'submitted') return row;
  if (!timeoutOnly && expectedRevision !== row.revision) fail(409, 'REVISION_CONFLICT', '答案已更新，请先读取最新保存版本。');
  const token = id(), result = grade(JSON.parse(row.snapshot_json), JSON.parse(row.answers_json));
  const guard = attemptGuard(store, row.id, row.user_id, token);
  const batch = [store.stmt(`UPDATE exam_attempts SET status='submitted',result_json=?,revision=revision+1,mutation_id=?,updated_at=${DB_NOW},submitted_at=${DB_NOW},
    submission_reason=CASE WHEN deadline_at IS NOT NULL AND deadline_at<=${DB_NOW} THEN 'timeout' ELSE 'manual' END
    WHERE id=? AND user_id=? AND status='in_progress' AND revision=? ${timeoutOnly ? `AND deadline_at IS NOT NULL AND deadline_at<=${DB_NOW}` : ''}`, JSON.stringify(result), token, row.id, row.user_id, row.revision)];
  for (const item of result.items) batch.push(store.stmt(`INSERT INTO exam_wrong(user_id,question_id,question_version,last_attempt_id,wrong_count,resolved,last_seen_at)
    SELECT ?,?,?,?, ?,?,submitted_at FROM exam_attempts WHERE id=? AND user_id=? AND mutation_id=?
    ON CONFLICT(user_id,question_id) DO UPDATE SET question_version=excluded.question_version,last_attempt_id=excluded.last_attempt_id,
      wrong_count=exam_wrong.wrong_count+excluded.wrong_count,resolved=excluded.resolved,last_seen_at=excluded.last_seen_at
    WHERE excluded.last_seen_at>=exam_wrong.last_seen_at`, row.user_id, item.questionId, item.version, row.id, item.correct ? 0 : 1, item.correct ? 1 : 0, row.id, row.user_id, token));
  batch.push(store.stmt(`INSERT INTO exam_answer_versions(attempt_id,revision,answers_json,created_at) SELECT id,revision,answers_json,updated_at FROM exam_attempts WHERE ${guard.sql} AND id=?`, ...guard.values, row.id));
  batch.push(eventStatement(store, row.user_id, 'attempt.submit', row.id, { basedOnRevision: row.revision, score: result.score }, guard));
  const written = await store.db.batch(batch);
  const current = await ownedAttempt(store, row.user_id, row.id);
  if (Number(written[0].meta.changes) !== 1 && current.status !== 'submitted') {
    if (timeoutOnly) return current;
    fail(409, 'REVISION_CONFLICT', '答案已在其他请求中更新，请读取最新版本后交卷。');
  }
  return current;
}
async function expire(store, row) {
  // Bounded retries only handle an autosave that won just before the deadline.
  for (let n = 0; n < 3 && row.status === 'in_progress' && row.deadline_at !== null && row.deadline_at <= await dbTime(store); n++) row = await finalize(store, row, undefined, true);
  return row;
}
function filterInput(input) {
  const result = {};
  for (const k of ['jobId', 'competencyId', 'difficulty']) if (input[k] !== undefined) result[k] = text(input[k], 100);
  if (result.competencyId && !COMPETENCIES.some(c => c.id === result.competencyId)) fail(422, 'INVALID_COMPETENCY', '岗位能力筛选不存在。');
  if (result.difficulty && !['easy', 'medium', 'hard'].includes(result.difficulty)) fail(422, 'INVALID_DIFFICULTY', '难度筛选不存在。');
  if (result.jobId) identifier(result.jobId);
  return result;
}
function paperDetails(row, eligible) {
  const paper = JSON.parse(row.data_json);
  const valid = Array.isArray(paper.questionIds) && paper.questionIds.length > 0 && paper.questionIds.length <= 100 && new Set(paper.questionIds).size === paper.questionIds.length && Number.isSafeInteger(paper.durationSeconds) && paper.durationSeconds >= 60 && paper.durationSeconds <= 14400 && paper.kind === 'recruitment-mock';
  const available = valid && paper.questionIds.every(qid => eligible.has(qid));
  return { id: row.id, version: row.version, title: paper.title, kind: paper.kind, durationSeconds: paper.durationSeconds, questionCount: paper.questionIds?.length ?? 0, available, status: available ? 'available' : 'pending-review', description: paper.description ?? '' };
}
async function createAttempt(store, actor, env, input) {
  keys(input, ['mode', 'jobId', 'competencyId', 'difficulty', 'paperId']);
  if (!['practice', 'mock', 'wrong'].includes(input.mode)) fail(422, 'INVALID_MODE', '练习模式无效。');
  const filters = filterInput(input), available = await publishedQuestions(store, env), eligible = new Map(available.map(q => [q.id, q]));
  let selected = available, paper = null;
  if (input.mode === 'mock') {
    if (Object.keys(filters).length) fail(422, 'INVALID_FIELDS', '整卷模拟请使用 paperId，不能修改试卷筛选条件。');
    paper = await store.one('SELECT * FROM exam_papers WHERE id=?', identifier(input.paperId));
    if (!paper) fail(404, 'PAPER_NOT_FOUND', '试卷不存在。');
    if (!paperDetails(paper, eligible).available) fail(409, 'PAPER_NOT_READY', '试卷题目待真实教研双审，暂未开放。');
    selected = JSON.parse(paper.data_json).questionIds.map(qid => eligible.get(qid));
  } else {
    if (input.paperId !== undefined) fail(422, 'INVALID_FIELDS', '专项和错题练习不接受 paperId。');
    if (input.mode === 'wrong') {
      const wrong = new Set((await store.all('SELECT question_id FROM exam_wrong WHERE user_id=? AND resolved=0', actor.id)).map(q => q.question_id));
      selected = selected.filter(q => wrong.has(q.id));
    }
    selected = selected.filter(row => { const q = decode(row); return Object.entries(filters).every(([k, v]) => q[k] === v); }).slice(0, 10);
  }
  if (!selected.length) fail(409, 'NO_PUBLISHED_QUESTIONS', input.mode === 'wrong' ? '暂无已发布的待复训错题。' : '当前条件下的题目待教研审核，暂不能正式计分。');
  const attemptId = id(), time = await dbTime(store), deadline = paper ? time + JSON.parse(paper.data_json).durationSeconds * 1000 : null;
  const snapshot = { questions: selected.map(decode), paper: paper ? { ...JSON.parse(paper.data_json), version: paper.version } : null };
  // Publication/edit races must not admit an unreviewed revision after selection.
  const readySQL = selected.map(() => "EXISTS(SELECT 1 FROM exam_questions WHERE id=? AND version=? AND status='published' AND mutation_id=?)").join(' AND ');
  const args = selected.flatMap(q => [q.id, q.version, q.mutation_id]);
  if (paper) { args.push(paper.id, paper.version, paper.data_json); }
  const gate = readySQL + (paper ? ' AND EXISTS(SELECT 1 FROM exam_papers WHERE id=? AND version=? AND data_json=?)' : '');
  const guard = { sql: 'EXISTS(SELECT 1 FROM exam_attempts WHERE id=? AND user_id=?)', values: [attemptId, actor.id] };
  const written = await store.db.batch([
    store.stmt(`INSERT INTO exam_attempts(id,user_id,mode,status,paper_id,paper_version,snapshot_json,started_at,deadline_at,updated_at)
      SELECT ?,?,?,'in_progress',?,?,?,?,?,? WHERE ${gate}`, attemptId, actor.id, input.mode, paper?.id ?? null, paper?.version ?? null, JSON.stringify(snapshot), time, deadline, time, ...args),
    store.stmt(`INSERT INTO exam_answer_versions(attempt_id,revision,answers_json,created_at) SELECT id,0,answers_json,started_at FROM exam_attempts WHERE id=? AND user_id=?`, attemptId, actor.id),
    eventStatement(store, actor.id, 'attempt.start', attemptId, { mode: input.mode, questionVersions: selected.map(q => ({ id: q.id, version: q.version })) }, guard),
  ]);
  if (Number(written[0].meta.changes) !== 1) fail(409, 'QUESTION_VERSION_CONFLICT', '题库版本已变化，请刷新目录重试。');
  return json({ attempt: attemptJSON(await ownedAttempt(store, actor.id, attemptId)) });
}
async function saveAttempt(store, actor, input) {
  keys(input, ['id', 'answers', 'revision']); revision(input.revision);
  const before = await ownedAttempt(store, actor.id, input.id), row = await expire(store, before);
  if (before.status === 'in_progress' && before.deadline_at !== null && before.deadline_at <= await dbTime(store)) fail(409, 'EXAM_EXPIRED', '考试时间已到，按最后保存的答案结算。');
  if (row.status !== 'in_progress') fail(409, 'ATTEMPT_SUBMITTED', '本次练习已交卷，不能再修改答案。');
  if (input.revision !== row.revision) fail(409, 'REVISION_CONFLICT', '答案已在其他页面更新，请读取最新版本。');
  const answers = { ...JSON.parse(row.answers_json), ...validateAnswers(input.answers, JSON.parse(row.snapshot_json).questions) };
  const token = id();
  const written = await store.db.batch([
    store.stmt(`UPDATE exam_attempts SET answers_json=?,revision=revision+1,mutation_id=?,updated_at=${DB_NOW}
      WHERE id=? AND user_id=? AND status='in_progress' AND revision=? AND (deadline_at IS NULL OR deadline_at>${DB_NOW})`, JSON.stringify(answers), token, row.id, actor.id, row.revision),
    store.stmt(`INSERT INTO exam_answer_versions(attempt_id,revision,answers_json,created_at) SELECT id,revision,answers_json,updated_at FROM exam_attempts WHERE id=? AND user_id=? AND mutation_id=?`, row.id, actor.id, token),
  ]);
  if (Number(written[0].meta.changes) !== 1) {
    const current = await ownedAttempt(store, actor.id, row.id);
    if (current.deadline_at !== null && current.deadline_at <= await dbTime(store)) { await expire(store, current); fail(409, 'EXAM_EXPIRED', '考试时间已到，未保存的答案未纳入评分。'); }
    fail(409, 'REVISION_CONFLICT', '答案版本或交卷状态已变化，请刷新后重试。');
  }
  return json({ attempt: attemptJSON(await ownedAttempt(store, actor.id, row.id)) });
}
async function recordSample(store, actor, input) {
  keys(input, ['sampleVersion', 'answers']);
  if (input.sampleVersion !== SAMPLE_VERSION) fail(409, 'SAMPLE_VERSION_CONFLICT', '教学样例已更新，请重新获取当前版本。');
  const answers = validateAnswers(input.answers, SAMPLE_QUESTIONS), snapshot = { questions: SAMPLE_QUESTIONS }, result = grade(snapshot, answers, true);
  const attemptId = id(), time = await dbTime(store);
  await store.db.batch([
    store.stmt(`INSERT INTO exam_attempts(id,user_id,mode,status,snapshot_json,answers_json,result_json,started_at,updated_at,submitted_at,submission_reason,sample_version)
      VALUES(?,?,'sample','submitted',?,?,?,?,?,?,'self-report',?)`, attemptId, actor.id, JSON.stringify(snapshot), JSON.stringify(answers), JSON.stringify(result), time, time, time, SAMPLE_VERSION),
    store.stmt('INSERT INTO exam_answer_versions(attempt_id,revision,answers_json,created_at) VALUES(?,0,?,?)', attemptId, JSON.stringify(answers), time),
    eventStatement(store, actor.id, 'sample.record', attemptId, { sampleVersion: SAMPLE_VERSION, selfReported: true, countsForCareer: false }, { sql: 'EXISTS(SELECT 1 FROM exam_attempts WHERE id=? AND user_id=?)', values: [attemptId, actor.id] }),
  ]);
  return json({ attempt: attemptJSON(await ownedAttempt(store, actor.id, attemptId)), result });
}
async function adminQuestion(store, row, includeEvidence = true) {
  const q = decode(row), reviews = await reviewsFor(store, row);
  const records = reviews.map(r => ({ userId: r.reviewer_id, reviewerId: r.reviewer_id, decision: r.decision, notes: r.notes, version: r.version, reviewedAt: r.reviewed_at }));
  return { ...q, ...(includeEvidence ? {} : { qualityEvidence: undefined }), reviewer: records, reviews: records, authorId: q.author.userId, authorIds: coauthors(row), publishedAt: row.published_at };
}
function questionGuard(row, token) { return { sql: 'EXISTS(SELECT 1 FROM exam_questions WHERE id=? AND version=? AND mutation_id=?)', values: [row.id, row.version, token] }; }
async function updateQuestion(store, actor, input) {
  keys(input, ['questionId', 'version', 'question']); questionVersion(input.version); keys(input.question, questionFields);
  if (!Object.keys(input.question).length) fail(422, 'INVALID_FIELDS', '请提供需要修改的题目字段。');
  const row = await currentQuestion(store, input.questionId);
  if (row.version !== input.version) fail(409, 'QUESTION_VERSION_CONFLICT', '题目已更新，请读取最新版本。');
  const next = { ...decode(row), ...input.question, version: row.version + 1, status: 'draft', reviewer: [], updatedAt: stamp() };
  validateQuestion(next);
  if (next.author.kind === 'human' && !await store.one('SELECT id FROM users WHERE id=?', next.author.userId)) fail(422, 'INVALID_AUTHOR', '人类作者必须是已存在的真实账号。');
  const authors = [...new Set([...coauthors(row), actor.id, ...(next.author.userId ? [next.author.userId] : [])])];
  const token = id(), updated = { ...row, version: next.version }, guard = questionGuard(updated, token);
  const written = await store.db.batch([
    store.stmt("UPDATE exam_questions SET version=version+1,status='draft',data_json=?,author_ids_json=?,mutation_id=?,updated_at=?,published_at=NULL WHERE id=? AND version=? AND mutation_id=?", JSON.stringify(next), JSON.stringify(authors), token, next.updatedAt, row.id, row.version, row.mutation_id),
    store.stmt(`INSERT INTO exam_question_versions(question_id,version,data_json,author_ids_json,created_by,created_at) SELECT id,version,data_json,author_ids_json,?,updated_at FROM exam_questions WHERE ${guard.sql} AND id=?`, actor.id, ...guard.values, row.id),
    eventStatement(store, actor.id, 'question.update', row.id, { fromVersion: row.version, version: next.version, fields: Object.keys(input.question), approvalsReset: true }, guard),
  ]);
  if (Number(written[0].meta.changes) !== 1) fail(409, 'QUESTION_VERSION_CONFLICT', '其他管理员已经修改题目，请刷新。');
  return json({ question: await adminQuestion(store, await currentQuestion(store, row.id)) });
}
async function reviewQuestion(store, actor, role, input) {
  keys(input, ['questionId', 'decision', 'notes', 'version']); questionVersion(input.version);
  if (!['approve', 'reject'].includes(input.decision)) fail(422, 'INVALID_REVIEW', '审核决定无效。');
  const notes = text(input.notes, 6000, 10), row = await currentQuestion(store, input.questionId);
  if (row.version !== input.version) fail(409, 'QUESTION_VERSION_CONFLICT', '审核须针对当前题目版本。');
  if (row.status === 'published') fail(409, 'QUESTION_PUBLISHED', '请先下架题目，再重新审核或修订。');
  if (coauthors(row).includes(actor.id) || decode(row).author.userId === actor.id) fail(403, 'AUTHOR_CANNOT_REVIEW', '命题者和参与修改者不得审核自己的题目。');
  if (input.decision === 'approve') validateQuestion(decode(row), true);
  const token = id(), guard = questionGuard(row, token), time = stamp();
  const written = await store.db.batch([
    store.stmt("UPDATE exam_questions SET mutation_id=?,updated_at=? WHERE id=? AND version=? AND mutation_id=? AND status!='published'", token, time, row.id, row.version, row.mutation_id),
    store.stmt(`INSERT INTO exam_reviews(question_id,version,reviewer_id,decision,notes,role_at_review,reviewed_at) SELECT ?,?,?,?,?,?,? WHERE ${guard.sql}
      ON CONFLICT(question_id,version,reviewer_id) DO UPDATE SET decision=excluded.decision,notes=excluded.notes,role_at_review=excluded.role_at_review,reviewed_at=excluded.reviewed_at`, row.id, row.version, actor.id, input.decision, notes, role, time, ...guard.values),
    store.stmt(`UPDATE exam_questions SET status=CASE
      WHEN EXISTS(SELECT 1 FROM exam_reviews WHERE question_id=? AND version=? AND decision='reject') THEN 'rejected'
      WHEN (SELECT count(*) FROM exam_reviews WHERE question_id=? AND version=? AND decision='approve')>=2 THEN 'reviewed' ELSE 'draft' END
      WHERE id=? AND version=? AND ${guard.sql}`, row.id, row.version, row.id, row.version, row.id, row.version, ...guard.values),
    eventStatement(store, actor.id, 'question.review', row.id, { version: row.version, decision: input.decision, notes }, guard),
  ]);
  if (Number(written[0].meta.changes) !== 1) fail(409, 'QUESTION_VERSION_CONFLICT', '题目或审核记录已变化，请刷新后重审。');
  return json({ question: await adminQuestion(store, await currentQuestion(store, row.id)) });
}
async function publishQuestion(store, actor, env, input) {
  keys(input, ['questionId', 'version']); questionVersion(input.version);
  const row = await currentQuestion(store, input.questionId);
  if (row.version !== input.version) fail(409, 'QUESTION_VERSION_CONFLICT', '发布须针对当前题目版本。');
  const reviewers = await approvedReviewers(store, row, env);
  if (reviewers.length < 2) fail(409, 'TWO_REVIEWS_REQUIRED', '需要两名不同真实教研账号批准当前版本，且作者不得自审。');
  validateQuestion(decode(row), true);
  if (row.status === 'published') return json({ question: await adminQuestion(store, row) });
  const token = id(), time = stamp(), guard = questionGuard(row, token);
  const written = await store.db.batch([
    store.stmt(`UPDATE exam_questions SET status='published',published_at=?,updated_at=?,mutation_id=? WHERE id=? AND version=? AND mutation_id=?
      AND NOT EXISTS(SELECT 1 FROM exam_reviews WHERE question_id=? AND version=? AND decision='reject')
      AND EXISTS(SELECT 1 FROM exam_reviews WHERE question_id=? AND version=? AND reviewer_id=? AND decision='approve')
      AND EXISTS(SELECT 1 FROM exam_reviews WHERE question_id=? AND version=? AND reviewer_id=? AND decision='approve')`, time, time, token, row.id, row.version, row.mutation_id, row.id, row.version, row.id, row.version, reviewers[0].reviewer_id, row.id, row.version, reviewers[1].reviewer_id),
    eventStatement(store, actor.id, 'question.publish', row.id, { version: row.version, reviewers: reviewers.map(r => r.reviewer_id) }, guard),
  ]);
  if (Number(written[0].meta.changes) !== 1) fail(409, 'QUESTION_VERSION_CONFLICT', '题目或审核已变化，请刷新后重新发布。');
  return json({ question: await adminQuestion(store, await currentQuestion(store, row.id)) });
}
async function unpublishQuestion(store, actor, input) {
  keys(input, ['questionId', 'reason']); const reason = text(input.reason, 3000, 4), row = await currentQuestion(store, input.questionId);
  const token = id(), guard = questionGuard(row, token);
  const written = await store.db.batch([
    store.stmt("UPDATE exam_questions SET status='unpublished',published_at=NULL,mutation_id=?,updated_at=? WHERE id=? AND version=? AND mutation_id=?", token, stamp(), row.id, row.version, row.mutation_id),
    eventStatement(store, actor.id, 'question.unpublish', row.id, { version: row.version, reason }, guard),
  ]);
  if (Number(written[0].meta.changes) !== 1) fail(409, 'QUESTION_VERSION_CONFLICT', '题目状态已变化，请刷新。');
  return json({ question: await adminQuestion(store, await currentQuestion(store, row.id)) });
}
function appealJSON(row, admin = false) {
  return { id: row.id, attemptId: row.attempt_id, questionId: row.question_id, questionVersion: row.question_version, reason: row.reason, status: row.status,
    response: row.response, revision: row.revision, resolvedAt: row.resolved_at, createdAt: row.created_at,
    ...(admin ? { userId: row.user_id, resolvedBy: row.resolved_by } : {}) };
}
async function createAppeal(store, actor, input) {
  keys(input, ['questionId', 'attemptId', 'reason']); const questionId = identifier(input.questionId), reason = text(input.reason, 4000, 6);
  const row = await expire(store, await ownedAttempt(store, actor.id, input.attemptId));
  if (row.status !== 'submitted') fail(409, 'SUBMIT_BEFORE_APPEAL', '交卷后可对本次题目发起申诉。');
  if (row.mode === 'sample') fail(422, 'SAMPLE_NOT_FORMAL', '教学样例记录不属于正式题库申诉。');
  const question = JSON.parse(row.snapshot_json).questions.find(q => q.id === questionId);
  if (!question) fail(422, 'QUESTION_NOT_IN_ATTEMPT', '只能申诉本次练习中的题目。');
  const appealId = id();
  await store.db.batch([
    store.stmt("INSERT INTO exam_appeals(id,user_id,attempt_id,question_id,question_version,reason,created_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(user_id,attempt_id,question_id) DO NOTHING", appealId, actor.id, row.id, questionId, question.version, reason, stamp()),
    eventStatement(store, actor.id, 'appeal.create', appealId, { attemptId: row.id, questionId, version: question.version }, { sql: 'EXISTS(SELECT 1 FROM exam_appeals WHERE id=? AND user_id=?)', values: [appealId, actor.id] }),
  ]);
  return json({ appeal: appealJSON(await store.one('SELECT * FROM exam_appeals WHERE user_id=? AND attempt_id=? AND question_id=?', actor.id, row.id, questionId)) });
}
async function resolveAppeal(store, actor, input) {
  keys(input, ['appealId', 'revision', 'response']); identifier(input.appealId); revision(input.revision); const response = text(input.response, 6000, 10);
  const row = await store.one('SELECT * FROM exam_appeals WHERE id=?', input.appealId);
  if (!row) fail(404, 'APPEAL_NOT_FOUND', '申诉不存在。');
  const token = id(), guard = { sql: 'EXISTS(SELECT 1 FROM exam_appeals WHERE id=? AND mutation_id=?)', values: [row.id, token] };
  const written = await store.db.batch([
    store.stmt("UPDATE exam_appeals SET status='resolved',response=?,resolved_by=?,resolved_at=?,revision=revision+1,mutation_id=? WHERE id=? AND revision=? AND status='open'", response, actor.id, stamp(), token, row.id, input.revision),
    eventStatement(store, actor.id, 'appeal.resolve', row.id, { questionId: row.question_id, questionVersion: row.question_version, response }, guard),
  ]);
  if (Number(written[0].meta.changes) !== 1) fail(409, 'APPEAL_REVISION_CONFLICT', '申诉已由其他请求处理，请刷新记录。');
  return json({ appeal: appealJSON(await store.one('SELECT * FROM exam_appeals WHERE id=?', row.id), true) });
}

/** Main API owns session authentication, same-origin/CSRF and bounded JSON parsing.
 * Unknown paths return null; recognized paths always return a Response.
 * No schema migrations, seed writes, model calls or staff provisioning in this handler.
 */
export async function handleExams({ path, request, store, actor, env = {}, input }) {
  if (!routes[path]) return null;
  try {
    if (!routes[path].includes(request.method)) return json({ error: { code: 'METHOD_NOT_ALLOWED', message: '该接口不支持此请求方法。' } }, 405, { allow: routes[path].join(', ') });
    if (path === '/exams/samples') return json({ sampleVersion: SAMPLE_VERSION, questions: SAMPLE_QUESTIONS });
    if (!store?.db?.batch) fail(503, 'STORAGE_NOT_CONFIGURED', '考试存储尚未配置。');
    if (!publicPaths.has(path)) {
      if (!actor?.id || !await store.one('SELECT id FROM users WHERE id=?', actor.id)) fail(401, 'AUTH_REQUIRED', '请先登录以保存或查看练习记录。');
    }
    if (path.startsWith('/admin/questions')) {
      const staff = await requireStaff(store, actor, env, !['/admin/questions', '/admin/questions/review'].includes(path) || (path === '/admin/questions' && request.method === 'PUT'));
      if (path === '/admin/questions' && request.method === 'GET') {
        const questions = []; for (const row of await store.all('SELECT * FROM exam_questions ORDER BY id')) questions.push(await adminQuestion(store, row));
        // Teachers get no individual reason, attempt, student ID, answers or cross-class roster.
        const appeals = staff.role === 'admin' ? (await store.all('SELECT * FROM exam_appeals ORDER BY created_at DESC,id')).map(row => appealJSON(row, true)) : [];
        const appealSummary = await store.all('SELECT question_id AS questionId,question_version AS questionVersion,count(*) AS count FROM exam_appeals GROUP BY question_id,question_version ORDER BY question_id,question_version');
        return json({ questions, appeals, appealSummary, capabilities: { questionUpdate: staff.role === 'admin', questionReview: true, questionPublish: staff.role === 'admin', appealReview: staff.role === 'admin' } });
      }
      if (path === '/admin/questions') return await updateQuestion(store, actor, input);
      if (path === '/admin/questions/review') return await reviewQuestion(store, actor, staff.role, input);
      if (path === '/admin/questions/publish') return await publishQuestion(store, actor, env, input);
      if (path === '/admin/questions/unpublish') return await unpublishQuestion(store, actor, input);
      return await resolveAppeal(store, actor, input);
    }
    if (path === '/exams/catalog') {
      const published = await publishedQuestions(store, env), eligible = new Map(published.map(q => [q.id, q]));
      const statuses = await store.all('SELECT status,count(*) AS count FROM exam_questions GROUP BY status');
      const availability = { published: published.length, draft: 0, reviewed: 0, rejected: 0, unpublished: 0, pendingReview: 0, blocked: 0 };
      for (const r of statuses) if (r.status !== 'published') availability[r.status] = r.count;
      availability.blocked = (statuses.find(s => s.status === 'published')?.count ?? 0) - published.length;
      availability.pendingReview = availability.draft + availability.reviewed + availability.rejected + availability.unpublished + availability.blocked;
      return json({ questions: published.map(q => safeQuestion(decode(q), false)), papers: (await store.all('SELECT * FROM exam_papers ORDER BY id')).map(p => paperDetails(p, eligible)), availability, competencies: COMPETENCIES });
    }
    if (path === '/exams/sample-record') return await recordSample(store, actor, input);
    if (path === '/exams/start') return await createAttempt(store, actor, env, input);
    if (path === '/exams/attempt') {
      if (request.method === 'PUT') return await saveAttempt(store, actor, input);
      const row = await expire(store, await ownedAttempt(store, actor.id, new URL(request.url).searchParams.get('id')));
      return json({ attempt: attemptJSON(row), serverTime: iso(await dbTime(store)) });
    }
    if (path === '/exams/submit') {
      keys(input, ['id', 'revision']); revision(input.revision);
      let row = await expire(store, await ownedAttempt(store, actor.id, input.id));
      row = await finalize(store, row, input.revision);
      return json({ attempt: attemptJSON(row), result: JSON.parse(row.result_json) });
    }
    if (path === '/exams/history') {
      const attempts = [];
      for (const row of await store.all('SELECT * FROM exam_attempts WHERE user_id=? ORDER BY started_at DESC,id DESC LIMIT 100', actor.id)) attempts.push(attemptJSON(await expire(store, row), { summary: true }));
      return json({ attempts });
    }
    if (path === '/exams/wrong') {
      const current = new Map((await publishedQuestions(store, env)).map(row => [row.id, row]));
      const questions = [];
      for (const row of await store.all('SELECT w.*,v.data_json FROM exam_wrong w JOIN exam_question_versions v ON v.question_id=w.question_id AND v.version=w.question_version WHERE w.user_id=? AND w.resolved=0 ORDER BY w.last_seen_at DESC,w.question_id', actor.id)) {
        const latest = current.get(row.question_id), q = latest ? decode(latest) : JSON.parse(row.data_json);
        questions.push({ ...safeQuestion(q), recordedVersion: row.question_version, wrongCount: row.wrong_count, available: !!latest });
      }
      return json({ questions });
    }
    if (path === '/exams/appeal') return await createAppeal(store, actor, input);
    return json({ appeals: (await store.all('SELECT * FROM exam_appeals WHERE user_id=? ORDER BY created_at DESC,id', actor.id)).map(row => appealJSON(row)) });
  } catch (error) {
    if (error instanceof PlatformError) return json({ error: { code: error.code, message: error.message, ...(error.details ? { details: error.details } : {}) } }, error.status);
    // Migration faults stay distinct from a ready but unreviewed question bank.
    if (/no such table|no such column/i.test(String(error.message))) return json({ error: { code: 'EXAMS_MIGRATION_REQUIRED', message: '考试数据库迁移尚未完成。' } }, 503);
    return json({ error: { code: 'EXAMS_INTERNAL_ERROR', message: '考试记录处理失败，请重试。' } }, 500);
  }
}
