import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { openLocalDatabase } from '../platform/local-db.mjs';
import { Storage } from '../platform/storage.mjs';
import { handlePlatform } from '../platform/api.mjs';

let exams, seeds;
try { exams = await import('../platform/exams.mjs'); seeds = await import('../platform/question-seeds.mjs'); }
catch (error) { if (error.code !== 'ERR_MODULE_NOT_FOUND') throw error; }
const root = 'http://localhost:4319/api/platform';
const actors = {
  alice: { id: 'test-student-a', role: 'student' }, bob: { id: 'test-student-b', role: 'student' },
  admin: { id: 'test-editor', role: 'admin' }, first: { id: 'test-reviewer-1', role: 'teacher' },
  second: { id: 'test-reviewer-2', role: 'teacher' }, author: { id: 'test-author', role: 'teacher' },
};
async function fixture(t) {
  const db = await openLocalDatabase(':memory:'); t.after(() => db.close());
  await db.exec(await readFile(new URL('../platform/exams.sql', import.meta.url), 'utf8'));
  const store = new Storage(db);
  // These are explicitly simulated staff in an ephemeral database, never a production approval.
  for (const a of Object.values(actors)) await store.run("INSERT INTO users(id,auth_provider,email,name,password_hash,created_at,updated_at) VALUES(?,'local',?,?,?,'2026-10-11','2026-10-11')", a.id, a.id + '@example.test', '模拟测试账号', 'not-a-real-password');
  const env = { AUTH_MODE: 'local', ADMIN_USER_IDS: actors.admin.id, TEACHER_USER_IDS: [actors.first.id, actors.second.id, actors.author.id].join(',') };
  await db.exec(seeds.buildExamSeedSQL());
  async function call(path, method = 'GET', input, actor = actors.alice) {
    const request = new Request(root + path, { method });
    const response = await exams.handleExams({ path: path.split('?')[0], request, input, actor, store, env });
    if (response === null) return null;
    return { status: response.status, body: await response.json(), headers: response.headers };
  }
  const qid = seeds.QUESTION_SEEDS[0].id;
  async function update(questionId = qid, question = {}) {
    const row = await store.one('SELECT version FROM exam_questions WHERE id=?', questionId);
    return call('/admin/questions', 'PUT', { questionId, version: row.version, question }, actors.admin);
  }
  async function approve(questionId = qid, actor = actors.first) {
    const row = await store.one('SELECT version FROM exam_questions WHERE id=?', questionId);
    return call('/admin/questions/review', 'POST', { questionId, version: row.version, decision: 'approve', notes: '模拟审核：独立计算并核对题目、来源、解释与测试试做记录。' }, actor);
  }
  async function publish(questionId = qid) {
    const edit = await update(questionId, { qualityFlags: [], qualityEvidence: { source: '仅测试的来源核对', solution: '仅测试的独立求解', language: '仅测试的语义核对', trial: '仅测试的试做记录' } });
    assert.equal(edit.status, 200, JSON.stringify(edit.body));
    assert.equal((await approve(questionId)).status, 200);
    assert.equal((await approve(questionId, actors.second)).status, 200);
    const row = await store.one('SELECT version FROM exam_questions WHERE id=?', questionId);
    const r = await call('/admin/questions/publish', 'POST', { questionId, version: row.version }, actors.admin);
    assert.equal(r.status, 200, JSON.stringify(r.body)); return r;
  }
  async function start(mode = 'practice', extra = {}, actor = actors.alice) {
    const r = await call('/exams/start', 'POST', { mode, ...extra }, actor);
    assert.equal(r.status, 200, JSON.stringify(r.body)); return r.body.attempt;
  }
  return { db, store, env, call, qid, update, approve, publish, start };
}
function noKeys(value, forbidden = ['answer', 'explanation', 'correct', 'result', 'qualityEvidence']) {
  if (!value || typeof value !== 'object') return;
  for (const [k, v] of Object.entries(value)) { assert.ok(!forbidden.includes(k), 'leaked field ' + k); noKeys(v, forbidden); }
}
// Pause exactly one real transaction; all statements still execute in real SQLite.
function pauseNextBatch(f) {
  const original = f.db.batch.bind(f.db); let once = true, release, reached;
  const entered = new Promise(resolve => { reached = resolve; });
  const blocked = new Promise(resolve => { release = resolve; });
  f.db.batch = async statements => { if (once) { once = false; reached(); await blocked; } return original(statements); };
  return { entered, release };
}
function platformClient(f, site = {}) {
  let cookie = '', csrf = '';
  return { async call(path, method = 'GET', input, extra = {}) {
    const headers = { ...site, ...(cookie ? { cookie } : {}), ...(method !== 'GET' ? { origin: 'http://localhost:4319', 'content-type': 'application/json', 'x-csrf-token': csrf } : {}), ...extra };
    const response = await handlePlatform(new Request(root + path, { method, headers, ...(input === undefined ? {} : { body: JSON.stringify(input) }) }), { ...f.env, DB: f.db });
    const set = response.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    const body = await response.json(); if (Object.hasOwn(body, 'csrfToken')) csrf = body.csrfToken || '';
    return { status: response.status, body };
  } };
}

test('exams expose the standalone handler and deterministic seed exports', () => {
  assert.equal(typeof exams?.handleExams, 'function', 'missing v13 exams handler');
  assert.equal(typeof seeds?.buildExamSeedSQL, 'function', 'missing explicit seed migration');
});
test('initial migration is idempotent, contains only 24 unapproved originals, and serves four labeled samples', async t => {
  const f = await fixture(t); await f.db.exec(seeds.buildExamSeedSQL());
  const rows = await f.store.all('SELECT * FROM exam_questions');
  assert.equal(rows.length, 24); assert.ok(rows.every(q => q.status === 'draft' && q.version === 1));
  assert.equal((await f.store.all('SELECT * FROM exam_reviews')).length, 0);
  for (const q of seeds.QUESTION_SEEDS) {
    for (const key of ['sourceType', 'sourceUrl', 'licenseId', 'author', 'reviewer', 'jobId', 'competencyId', 'version', 'updatedAt']) assert.ok(Object.hasOwn(q, key), key);
    assert.equal(q.sourceType, 'original'); assert.deepEqual(q.reviewer, []);
  }
  const c = await f.call('/exams/catalog', 'GET', undefined, null);
  assert.equal(c.status, 200); assert.equal(c.body.availability.published, 0); assert.equal(c.body.availability.draft, 24);
  assert.deepEqual(c.body.questions, []); noKeys(c.body);
  const s = await f.call('/exams/samples', 'GET', undefined, null);
  assert.equal(s.status, 200); assert.equal(s.body.sampleVersion, 'v13-samples-1'); assert.equal(s.body.questions.length, 4);
  assert.ok(s.body.questions.every(q => q.mode === 'sample' && q.explanation.length >= 40 && q.answer && q.countsForCareer === false));
  assert.equal((await f.call('/exams/start', 'POST', { mode: 'practice' })).status, 409);
});
test('sample self reports are versioned and recomputed, with no career scores or wrong-book writes', async t => {
  const f = await fixture(t);
  assert.equal((await f.call('/exams/sample-record', 'POST', { sampleVersion: 'v13-samples-1', answers: {} }, null)).status, 401);
  assert.equal((await f.call('/exams/sample-record', 'POST', { sampleVersion: 'old', answers: {} })).status, 409);
  const r = await f.call('/exams/sample-record', 'POST', { sampleVersion: 'v13-samples-1', answers: { 'sample-funnel': 'B', 'sample-priority': 'B', 'sample-logic': 'C', 'sample-experiment': 'B' } });
  assert.equal(r.status, 200); assert.equal(r.body.result.score, 100); assert.equal(r.body.result.points, 4); assert.equal(r.body.result.total, 4);
  assert.equal(r.body.attempt.mode, 'sample'); assert.equal(r.body.attempt.selfReported, true); assert.equal(r.body.attempt.countsForCareer, false);
  assert.equal((await f.call('/exams/wrong')).body.questions.length, 0);
  for (const table of ['diagnostics', 'reports', 'enrollments']) assert.equal((await f.store.all('SELECT * FROM ' + table)).length, 0);
  assert.equal((await f.call('/exams/history')).body.attempts.length, 1); assert.deepEqual((await f.call('/exams/history', 'GET', undefined, actors.bob)).body.attempts, []);
  for (const answers of [[], { 'bad': 'A' }, { 'sample-funnel': 'Z' }]) assert.equal((await f.call('/exams/sample-record', 'POST', { sampleVersion: 'v13-samples-1', answers })).status, 422);
  assert.equal((await f.call('/exams/sample-record', 'POST', { sampleVersion: 'v13-samples-1', answers: {}, score: 100 })).status, 422);
});
test('trusted roles, independent authorship and two distinct current-version approvals gate publication', async t => {
  const f = await fixture(t);
  const p = () => f.call('/admin/questions/publish', 'POST', { questionId: f.qid, version: 1 }, actors.admin);
  assert.equal((await p()).status, 409);
  assert.equal((await f.call('/admin/questions', 'GET', undefined, { ...actors.alice, role: 'admin' })).status, 403);
  f.env.ADMIN_EMAILS = actors.alice.id + '@example.test';
  assert.equal((await f.call('/admin/questions', 'GET', undefined, { ...actors.alice, role: 'admin' })).status, 403);
  assert.equal((await f.approve()).status, 422, 'unresolved quality flags block approving');
  assert.equal((await f.update(f.qid, { qualityFlags: [], qualityEvidence: { source: '测试来源核对', solution: '测试独立求解', language: '测试文字检查', trial: '测试试做记录' }, author: { id: actors.author.id, userId: actors.author.id, name: '模拟命题人', kind: 'human' } })).status, 200);
  assert.equal((await f.approve(f.qid, actors.author)).status, 403);
  assert.equal((await f.approve(f.qid, actors.admin)).status, 403, 'editor is a coauthor');
  assert.equal((await f.approve()).status, 200); assert.equal((await f.approve()).status, 200);
  assert.equal((await f.call('/admin/questions/publish', 'POST', { questionId: f.qid, version: 2 }, actors.admin)).status, 409);
  assert.equal((await f.approve(f.qid, actors.second)).status, 200);
  assert.equal((await f.call('/admin/questions/publish', 'POST', { questionId: f.qid, version: 2 }, actors.first)).status, 403);
  assert.equal((await f.call('/admin/questions/publish', 'POST', { questionId: f.qid, version: 2 }, actors.admin)).status, 200);
  assert.equal((await f.call('/exams/catalog')).body.questions.length, 1);
});
test('admin edits persist, increment versions and reset publication; seeding preserves every revision', async t => {
  const f = await fixture(t); await f.publish();
  const r = await f.update(f.qid, { title: '修订题目标题' }); assert.equal(r.status, 200);
  const q = (await f.call('/admin/questions', 'GET', undefined, actors.admin)).body.questions.find(q => q.id === f.qid);
  assert.equal(q.title, '修订题目标题'); assert.equal(q.version, 3); assert.equal(q.status, 'draft'); assert.deepEqual(q.reviewer, []);
  await f.db.exec(seeds.buildExamSeedSQL()); await seeds.seedExamQuestions(f.store);
  assert.equal(JSON.parse((await f.store.one('SELECT data_json FROM exam_questions WHERE id=?', f.qid)).data_json).title, '修订题目标题');
  assert.equal((await f.store.all('SELECT * FROM exam_question_versions WHERE question_id=?', f.qid)).length, 3);
  assert.equal((await f.call('/admin/questions/publish', 'POST', { questionId: f.qid, version: 3 }, actors.admin)).status, 409);
  assert.equal((await f.call('/admin/questions', 'PUT', { questionId: f.qid, version: 2, question: { title: '丢失更新' } }, actors.admin)).status, 409);
});
test('strict source, answer and quality evidence validation cannot be bypassed via metadata', async t => {
  const f = await fixture(t);
  const invalid = [ { sourceType: 'unknown' }, { author: { name: '人类已审校' } }, { type: 'psychometric' }, { answer: 'Z' }, { sourceType: 'authorized', sourceUrl: 'https://example.test/book', licenseId: '' }, { sourceType: 'public-standard', sourceUrl: 'javascript:alert(1)' }, { options: [{ id: 'A', text: '相同' }, { id: 'A', text: '重复' }] }, { reviewer: ['invented'] }, { status: 'published' }, { version: 99 } ];
  for (const patch of invalid) assert.equal((await f.update(f.qid, patch)).status, 422, JSON.stringify(patch));
  await f.update(f.qid, { qualityFlags: [] }); assert.equal((await f.approve()).status, 422, 'flags alone are not evidence');
});
test('reject decisions, revoked staff and unpublishing actually remove availability', async t => {
  const f = await fixture(t); await f.publish();
  assert.equal((await f.call('/admin/questions/unpublish', 'POST', { questionId: f.qid, reason: '测试争议下架' }, actors.admin)).status, 200);
  assert.equal((await f.call('/exams/catalog')).body.questions.length, 0);
  assert.equal((await f.call('/admin/questions/review', 'POST', { questionId: f.qid, version: 2, decision: 'reject', notes: '测试发现题目存在争议，要求修订并重新审核。' }, actors.first)).status, 200);
  assert.equal((await f.call('/admin/questions/publish', 'POST', { questionId: f.qid, version: 2 }, actors.admin)).status, 409);
  await f.publish(); f.env.TEACHER_USER_IDS = actors.first.id;
  assert.equal((await f.call('/exams/catalog')).body.questions.length, 0, 'revoked approval cannot leave content available');
});
test('practice filters and immutable attempt snapshots never expose the answer key before submission', async t => {
  const f = await fixture(t); await f.publish();
  const q = seeds.QUESTION_SEEDS[0]; const a = await f.start('practice', { jobId: q.jobId, competencyId: q.competencyId, difficulty: q.difficulty });
  assert.equal(a.questions.length, 1); assert.equal(a.questions[0].version, 2); noKeys(a);
  const catalog = await f.call('/exams/catalog'); noKeys(catalog.body); assert.equal(catalog.body.questions[0].content, undefined);
  const get = await f.call('/exams/attempt?id=' + a.id); noKeys(get.body); assert.equal(get.headers.get('cache-control'), 'no-store');
  assert.equal((await f.call('/exams/start', 'POST', { mode: 'practice', competencyId: 'unknown' })).status, 422);
  await f.update(f.qid, { answer: 'A' });
  const saved = await f.call('/exams/attempt', 'PUT', { id: a.id, revision: 0, answers: { [f.qid]: q.answer } }); assert.equal(saved.status, 200); noKeys(saved.body);
  const r = await f.call('/exams/submit', 'POST', { id: a.id, revision: 1 });
  assert.equal(r.status, 200); assert.equal(r.body.result.score, 100); assert.equal(r.body.result.items[0].answer, q.answer); assert.equal(r.body.result.items[0].version, 2);
});
test('all attempts, autosaves, submits, histories and appeals are isolated by owner', async t => {
  const f = await fixture(t); await f.publish(); const a = await f.start();
  for (const [path, method, input] of [ ['/exams/attempt?id=' + a.id, 'GET'], ['/exams/attempt', 'PUT', { id: a.id, revision: 0, answers: {} }], ['/exams/submit', 'POST', { id: a.id, revision: 0 }], ['/exams/appeal', 'POST', { questionId: f.qid, attemptId: a.id, reason: '测试未经授权的申诉记录' }] ]) assert.equal((await f.call(path, method, input, actors.bob)).status, 404);
  assert.equal((await f.call('/exams/history', 'GET', undefined, actors.bob)).body.attempts.length, 0);
  assert.equal((await f.call('/exams/start', 'POST', { mode: 'practice', userId: actors.bob.id })).status, 422);
});
test('autosave uses optimistic concurrency and atomic version history without side effects from losers', async t => {
  const f = await fixture(t); await f.publish(); const a = await f.start();
  const results = await Promise.all(['A', 'B'].map(answer => f.call('/exams/attempt', 'PUT', { id: a.id, revision: 0, answers: { [f.qid]: answer } })));
  assert.deepEqual(results.map(r => r.status).sort(), [200, 409]);
  const v = await f.store.all('SELECT * FROM exam_answer_versions WHERE attempt_id=?', a.id); assert.equal(v.length, 2);
  const read = (await f.call('/exams/attempt?id=' + a.id)).body.attempt; assert.equal(read.revision, 1); assert.deepEqual(read.answers, results.find(r => r.status === 200).body.attempt.answers);
  assert.equal((await f.call('/exams/attempt', 'PUT', { id: a.id, revision: 1, answers: { bad: 'A' } })).status, 422);
});
test('concurrent submits are idempotent and only grade saved answers once', async t => {
  const f = await fixture(t); await f.publish(); const a = await f.start();
  await f.call('/exams/attempt', 'PUT', { id: a.id, revision: 0, answers: { [f.qid]: seeds.QUESTION_SEEDS[0].answer } });
  assert.equal((await f.call('/exams/submit', 'POST', { id: a.id, revision: 0 })).status, 409);
  const results = await Promise.all(Array.from({ length: 8 }, () => f.call('/exams/submit', 'POST', { id: a.id, revision: 1 })));
  assert.ok(results.every(r => r.status === 200)); assert.ok(results.every(r => r.body.result.score === 100));
  assert.ok(results.every(r => r.body.attempt.revision === 2));
  const repeat = await f.call('/exams/submit', 'POST', { id: a.id, revision: 0 }); assert.deepEqual(repeat.body.result, results[0].body.result);
  assert.equal((await f.store.all("SELECT * FROM exam_events WHERE target_id=? AND action='attempt.submit'", a.id)).length, 1);
  assert.equal((await f.call('/exams/attempt', 'PUT', { id: a.id, revision: 2, answers: {} })).status, 409);
  assert.equal((await f.call('/exams/submit', 'POST', { id: a.id, revision: 2, score: 100 })).status, 422);
});
test('mock papers enforce published membership and server deadlines; late saves never change grading', async t => {
  const f = await fixture(t);
  assert.equal((await f.call('/exams/start', 'POST', { mode: 'mock', paperId: 'v13-product-data' })).status, 409);
  await f.publish();
  await f.store.run('INSERT INTO exam_papers(id,data_json,version,created_at) VALUES(?,?,1,?)', 'test-paper', JSON.stringify({ id: 'test-paper', title: '仅测试限时卷', questionIds: [f.qid], durationSeconds: 60, kind: 'recruitment-mock' }), '2026-10-11');
  const a = await f.start('mock', { paperId: 'test-paper' });
  assert.equal(new Date(a.deadlineAt) - new Date(a.startedAt), 60000);
  assert.equal((await f.call('/exams/start', 'POST', { mode: 'mock', paperId: 'test-paper', durationSeconds: 999 })).status, 422);
  await f.call('/exams/attempt', 'PUT', { id: a.id, revision: 0, answers: { [f.qid]: 'A' } });
  await f.store.run('UPDATE exam_attempts SET deadline_at=? WHERE id=?', Date.now() - 1, a.id);
  const late = await f.call('/exams/attempt', 'PUT', { id: a.id, revision: 1, answers: { [f.qid]: seeds.QUESTION_SEEDS[0].answer } });
  assert.equal(late.status, 409); assert.equal(late.body.error.code, 'EXAM_EXPIRED');
  const r = await f.call('/exams/submit', 'POST', { id: a.id, revision: 1 });
  assert.equal(r.status, 200); assert.equal(r.body.result.score, 0); assert.equal(r.body.attempt.submissionReason, 'timeout');
  assert.equal(r.body.attempt.answers[f.qid], 'A');
});
test('GET resumes and finalizes expired mocks using only the last durable autosave', async t => {
  const f = await fixture(t); await f.publish();
  await f.store.run('INSERT INTO exam_papers(id,data_json,version,created_at) VALUES(?,?,1,?)', 'test-paper', JSON.stringify({ id: 'test-paper', title: '仅测试限时卷', questionIds: [f.qid], durationSeconds: 60, kind: 'recruitment-mock' }), '2026-10-11');
  const a = await f.start('mock', { paperId: 'test-paper' }); await f.store.run('UPDATE exam_attempts SET deadline_at=? WHERE id=?', Date.now() - 1, a.id);
  const r = await f.call('/exams/attempt?id=' + a.id); assert.equal(r.body.attempt.status, 'submitted'); assert.equal(r.body.attempt.result.score, 0);
  const h = await f.call('/exams/history'); assert.equal(h.body.attempts[0].status, 'submitted');
});
test('wrong book tracks mistakes, repeats only published current versions, and resolves corrected answers', async t => {
  const f = await fixture(t); await f.publish(); const a = await f.start();
  await f.call('/exams/submit', 'POST', { id: a.id, revision: 0 });
  const wrong = await f.call('/exams/wrong'); assert.equal(wrong.body.questions.length, 1); noKeys(wrong.body);
  assert.equal((await f.call('/exams/wrong', 'GET', undefined, actors.bob)).body.questions.length, 0);
  const b = await f.start('wrong'); assert.equal(b.questions[0].id, f.qid);
  await f.call('/exams/attempt', 'PUT', { id: b.id, revision: 0, answers: { [f.qid]: seeds.QUESTION_SEEDS[0].answer } }); await f.call('/exams/submit', 'POST', { id: b.id, revision: 1 });
  assert.equal((await f.call('/exams/wrong')).body.questions.length, 0);
  assert.equal((await f.call('/exams/start', 'POST', { mode: 'wrong' })).status, 409);
});
test('appeals retain owned submitted question versions and admin audit records', async t => {
  const f = await fixture(t); await f.publish(); const a = await f.start();
  const input = { questionId: f.qid, attemptId: a.id, reason: '测试指出选项可能存在歧义，请核查旧版本。' };
  assert.equal((await f.call('/exams/appeal', 'POST', input)).status, 409);
  await f.call('/exams/submit', 'POST', { id: a.id, revision: 0 }); await f.update(f.qid, { title: '新版本标题' });
  const r = await f.call('/exams/appeal', 'POST', input); assert.equal(r.status, 200); assert.equal(r.body.appeal.questionVersion, 2);
  assert.equal((await f.call('/exams/appeal', 'POST', { ...input, questionId: seeds.QUESTION_SEEDS[1].id })).status, 422);
  const teacher = (await f.call('/admin/questions', 'GET', undefined, actors.first)).body;
  assert.deepEqual(teacher.appeals, []); assert.equal(teacher.appealSummary[0].count, 1);
  assert.equal(teacher.capabilities?.appealReview, false);
  assert.ok(!JSON.stringify(teacher).includes(input.reason)); assert.ok(!JSON.stringify(teacher).includes(actors.alice.id));
  assert.equal((await f.call('/admin/questions', 'GET', undefined, actors.admin)).body.appeals.length, 1);
  assert.equal((await f.call('/admin/questions', 'GET', undefined, actors.admin)).body.capabilities?.appealReview, true);
  assert.equal((await f.call('/exams/appeals')).body.appeals.length, 1);
  assert.deepEqual((await f.call('/exams/appeals', 'GET', undefined, actors.bob)).body.appeals, []);
  assert.equal((await f.call('/admin/questions', 'GET', undefined, actors.alice)).status, 403);
});
test('concurrent content updates keep one immutable version and one audit event', async t => {
  const f = await fixture(t);
  const r = await Promise.all(['编辑一', '编辑二'].map(title => f.call('/admin/questions', 'PUT', { questionId: f.qid, version: 1, question: { title } }, actors.admin)));
  assert.deepEqual(r.map(x => x.status).sort(), [200, 409]);
  assert.equal((await f.store.all('SELECT * FROM exam_question_versions WHERE question_id=?', f.qid)).length, 2);
  assert.equal((await f.store.all("SELECT * FROM exam_events WHERE target_id=? AND action='question.update'", f.qid)).length, 1);
});
test('only admins resolve appeals with durable responses, CAS and an audit trail', async t => {
  const f = await fixture(t); await f.publish(); const a = await f.start();
  await f.call('/exams/submit', 'POST', { id: a.id, revision: 0 });
  const r = await f.call('/exams/appeal', 'POST', { questionId: f.qid, attemptId: a.id, reason: '测试申请核对题目解释。' });
  const input = { appealId: r.body.appeal.id, revision: 0, response: '模拟管理员处理：已核对计算过程，保留原答案，补充解释建议。' };
  assert.equal((await f.call('/admin/questions/appeals/resolve', 'POST', input, actors.first)).status, 403);
  const results = await Promise.all([1, 2].map(() => f.call('/admin/questions/appeals/resolve', 'POST', input, actors.admin)));
  assert.deepEqual(results.map(r => r.status).sort(), [200, 409]);
  const appeal = (await f.call('/exams/appeals')).body.appeals[0];
  assert.equal(appeal.status, 'resolved'); assert.equal(appeal.response, input.response); assert.equal(appeal.revision, 1);
  assert.equal((await f.store.all("SELECT * FROM exam_events WHERE target_id=? AND action='appeal.resolve'", appeal.id)).length, 1);
  assert.deepEqual((await f.call('/exams/appeals', 'GET', undefined, actors.bob)).body.appeals, []);
});
test('routing is composable and request handling never performs schema or seed initialization', async t => {
  const f = await fixture(t); f.db.exec = () => { throw new Error('DDL during request'); };
  assert.equal(await f.call('/unrelated'), null); assert.equal((await f.call('/exams/samples', 'POST', {})).status, 405);
  assert.equal((await f.call('/exams/history?userId=' + actors.bob.id)).status, 200);
  assert.equal((await f.call('/exams/history', 'GET', undefined, null)).status, 401);
  assert.equal((await f.call('/exams/catalog')).status, 200);
});
test('password login to a bound Sites record cannot inherit Sites-email staff grants', async t => {
  const f = await fixture(t);
  await f.store.run("INSERT INTO users(id,auth_provider,site_subject,email,name,created_at,updated_at) VALUES(?,'sites',?,?,?,'2026-10-11','2026-10-11')", 'test-bound-sites', 'test-sites-subject', 'staff@example.test', '模拟已绑定账号');
  await f.store.run("INSERT INTO auth_identities(id,user_id,provider,subject,label,verified_at,created_at,updated_at) VALUES('test-bound-sites-identity','test-bound-sites','sites','test-sites-subject','staff@example.test','2026-10-11','2026-10-11','2026-10-11')");
  f.env.AUTH_MODE = 'sites'; f.env.ADMIN_EMAILS = 'staff@example.test';
  const passwordActor = { id: 'test-bound-sites', role: 'student' };
  for (const [path, method, input] of [ ['/admin/questions', 'GET'], ['/admin/questions/review', 'POST', { questionId: f.qid, version: 1, decision: 'reject', notes: '测试不能继承该权限。' }], ['/admin/questions/publish', 'POST', { questionId: f.qid, version: 1 }] ]) assert.equal((await f.call(path, method, input, passwordActor)).status, 403);
  assert.equal((await f.call('/admin/questions', 'GET', undefined, { id: 'test-bound-sites', role: 'admin' })).status, 200, 'matching Sites login retains its main-API staff grant');
  const mismatched = { ...actors.admin, role: 'teacher' };
  assert.deepEqual((await f.call('/admin/questions', 'GET', undefined, mismatched)).body.appeals, []);
  assert.equal((await f.call('/admin/questions', 'PUT', { questionId: f.qid, version: 1, question: { title: '不能提高权限' } }, mismatched)).status, 403);
});
test('a submit losing to an autosave cannot grade stale answers or write wrong entries', async t => {
  const f = await fixture(t); await f.publish(); const a = await f.start(), pause = pauseNextBatch(f);
  const pending = f.call('/exams/submit', 'POST', { id: a.id, revision: 0 }); await pause.entered;
  assert.equal((await f.call('/exams/attempt', 'PUT', { id: a.id, revision: 0, answers: { [f.qid]: seeds.QUESTION_SEEDS[0].answer } })).status, 200);
  pause.release(); assert.equal((await pending).status, 409);
  assert.equal((await f.store.all('SELECT * FROM exam_wrong')).length, 0);
  assert.equal((await f.store.all("SELECT * FROM exam_events WHERE action='attempt.submit'")).length, 0);
  assert.equal((await f.call('/exams/submit', 'POST', { id: a.id, revision: 1 })).body.result.score, 100);
});
test('a save queued before the deadline but executed after it cannot admit browser answers', async t => {
  const f = await fixture(t); await f.publish();
  await f.store.run('INSERT INTO exam_papers(id,data_json,version,created_at) VALUES(?,?,1,?)', 'test-paper', JSON.stringify({ id: 'test-paper', title: '仅测试限时卷', questionIds: [f.qid], durationSeconds: 60, kind: 'recruitment-mock' }), '2026-10-11');
  const a = await f.start('mock', { paperId: 'test-paper' }), pause = pauseNextBatch(f);
  const pending = f.call('/exams/attempt', 'PUT', { id: a.id, revision: 0, answers: { [f.qid]: seeds.QUESTION_SEEDS[0].answer } });
  await pause.entered; await f.store.run('UPDATE exam_attempts SET deadline_at=? WHERE id=?', Date.now() - 1, a.id); pause.release();
  const failed = await pending; assert.equal(failed.status, 409); assert.equal(failed.body.error.code, 'EXAM_EXPIRED');
  const r = (await f.call('/exams/attempt?id=' + a.id)).body.attempt;
  assert.equal(r.result.score, 0); assert.deepEqual(r.answers, {}); assert.equal(r.revision, 1);
});
test('GET timeout settlement retries a stale snapshot and grades only the winning durable revision', async t => {
  const f = await fixture(t); await f.publish();
  await f.store.run('INSERT INTO exam_papers(id,data_json,version,created_at) VALUES(?,?,1,?)', 'test-paper', JSON.stringify({ id: 'test-paper', title: '仅测试限时卷', questionIds: [f.qid], durationSeconds: 60, kind: 'recruitment-mock' }), '2026-10-11');
  const a = await f.start('mock', { paperId: 'test-paper' }); await f.store.run('UPDATE exam_attempts SET deadline_at=? WHERE id=?', Date.now() + 1000, a.id);
  const original = f.store.one.bind(f.store); let once = true, release, reached;
  const entered = new Promise(resolve => { reached = resolve; }), blocked = new Promise(resolve => { release = resolve; });
  f.store.one = async (...args) => { const row = await original(...args); if (once && row?.id === a.id) { once = false; reached(); await blocked; } return row; };
  const pending = f.call('/exams/attempt?id=' + a.id); await entered;
  assert.equal((await f.call('/exams/attempt', 'PUT', { id: a.id, revision: 0, answers: { [f.qid]: seeds.QUESTION_SEEDS[0].answer } })).status, 200);
  await delay(1100); release();
  const r = (await pending).body.attempt; assert.equal(r.revision, 2); assert.equal(r.result.score, 100); assert.equal(r.submissionReason, 'timeout');
  assert.equal((await f.store.all("SELECT * FROM exam_events WHERE target_id=? AND action='attempt.submit'", a.id)).length, 1);
});
test('unpublishing between selection and insertion prevents creating a formal attempt', async t => {
  const f = await fixture(t); await f.publish(); const pause = pauseNextBatch(f);
  const pending = f.call('/exams/start', 'POST', { mode: 'practice' }); await pause.entered;
  await f.call('/admin/questions/unpublish', 'POST', { questionId: f.qid, reason: '测试选择后并发下架' }, actors.admin); pause.release();
  assert.equal((await pending).status, 409); assert.deepEqual((await f.call('/exams/history')).body.attempts, []);
  assert.equal((await f.store.all('SELECT * FROM exam_answer_versions')).length, 0);
});
test('multiple choices use exact set grading and saves merge or clear explicitly', async t => {
  const f = await fixture(t); const qid = 'v13-product-08'; await f.publish(qid);
  const first = await f.start();
  let r = await f.call('/exams/attempt', 'PUT', { id: first.id, revision: 0, answers: { [qid]: ['C', 'A'] } }); assert.equal(r.status, 200);
  r = await f.call('/exams/attempt', 'PUT', { id: first.id, revision: 1, answers: {} }); assert.deepEqual(r.body.attempt.answers[qid], ['A', 'C']);
  assert.equal((await f.call('/exams/submit', 'POST', { id: first.id, revision: 2 })).body.result.score, 100);
  const second = await f.start(); await f.call('/exams/attempt', 'PUT', { id: second.id, revision: 0, answers: { [qid]: ['A', 'B', 'C'] } });
  assert.equal((await f.call('/exams/submit', 'POST', { id: second.id, revision: 1 })).body.result.score, 0);
  const third = await f.start(); await f.call('/exams/attempt', 'PUT', { id: third.id, revision: 0, answers: { [qid]: ['A', 'C'] } });
  await f.call('/exams/attempt', 'PUT', { id: third.id, revision: 1, answers: { [qid]: null } });
  assert.equal((await f.call('/exams/submit', 'POST', { id: third.id, revision: 2 })).body.result.score, 0);
});
test('a failing scoring batch rolls back finalization, wrong book and every audit side effect', async t => {
  const f = await fixture(t); await f.publish(); const a = await f.start();
  const original = f.db.batch.bind(f.db); let once = true;
  f.db.batch = statements => { if (once) { once = false; return original([...statements, f.store.stmt("INSERT INTO exam_answer_versions(attempt_id,revision,answers_json,created_at) VALUES(?,0,'{}',0)", a.id)]); } return original(statements); };
  assert.equal((await f.call('/exams/submit', 'POST', { id: a.id, revision: 0 })).status, 500);
  assert.equal((await f.call('/exams/attempt?id=' + a.id)).body.attempt.status, 'in_progress');
  assert.equal((await f.store.all('SELECT * FROM exam_wrong')).length, 0);
  assert.equal((await f.store.all("SELECT * FROM exam_events WHERE target_id=? AND action='attempt.submit'", a.id)).length, 0);
  assert.equal((await f.call('/exams/submit', 'POST', { id: a.id, revision: 0 })).status, 200);
});
test('reviewing one question never changes any other question, version, publication or audit record', async t => {
  const f = await fixture(t); await f.publish(f.qid);
  const target = seeds.QUESTION_SEEDS[1].id;
  await f.update(target, { qualityFlags: [], qualityEvidence: { source: '仅测试的来源核验', solution: '仅测试的独立求解', language: '仅测试的语言检查', trial: '仅测试的试做' } });
  const before = await f.store.all('SELECT * FROM exam_questions WHERE id!=? ORDER BY id', target);
  const versions = await f.store.all('SELECT * FROM exam_question_versions WHERE question_id!=? ORDER BY question_id,version', target);
  assert.equal((await f.approve(target)).status, 200);
  assert.deepEqual(await f.store.all('SELECT * FROM exam_questions WHERE id!=? ORDER BY id', target), before);
  assert.equal((await f.approve(target, actors.second)).status, 200);
  assert.deepEqual(await f.store.all('SELECT * FROM exam_questions WHERE id!=? ORDER BY id', target), before);
  assert.equal((await f.call('/admin/questions/review', 'POST', { questionId: target, version: 2, decision: 'reject', notes: '仅测试拒绝一题不得污染其他题目。' }, actors.first)).status, 200);
  assert.deepEqual(await f.store.all('SELECT * FROM exam_questions WHERE id!=? ORDER BY id', target), before);
  assert.deepEqual(await f.store.all('SELECT * FROM exam_question_versions WHERE question_id!=? ORDER BY question_id,version', target), versions);
  const catalog = (await f.call('/exams/catalog')).body;
  assert.equal(catalog.availability.published, 1); assert.equal(catalog.availability.draft, 22); assert.equal(catalog.availability.rejected, 1);
});
test('independently publishing the entire 16-question paper leaves all 16 published and the other eight drafts', async t => {
  const f = await fixture(t);
  for (const question of seeds.QUESTION_SEEDS.slice(0, 16)) await f.publish(question.id);
  const catalog = (await f.call('/exams/catalog')).body;
  assert.equal(catalog.availability.published, 16); assert.equal(catalog.availability.draft, 8); assert.equal(catalog.availability.reviewed, 0);
  assert.equal(catalog.papers.find(p => p.id === 'v13-product-data').available, true);
  const attempt = await f.start('mock', { paperId: 'v13-product-data' }); assert.equal(attempt.questions.length, 16); noKeys(attempt);
});
test('SR-01 email-first binding supports verified Sites staff reviews and revocation through the real API', async t => {
  const f = await fixture(t); f.env.AUTH_MODE = 'sites'; f.env.TEACHER_EMAILS = 'first@site.example.test,second@site.example.test';
  const password = 'Only-for-memory-tests-123!';
  async function boundTeacher(number) {
    const email = platformClient(f), identity = { 'oai-authenticated-user-id': 'simulated-reviewer-' + number, 'oai-authenticated-user-email': (number === 1 ? 'first' : 'second') + '@site.example.test' };
    const registered = await email.call('/auth/register', 'POST', { email: 'email-first-' + number + '@example.test', password, name: '模拟反向绑定教研', consent: true });
    assert.equal(registered.status, 200);
    assert.equal((await email.call('/auth/bind/chatgpt', 'POST', { password, consent: true }, identity)).status, 200);
    assert.equal((await email.call('/session')).body.user.role, 'student');
    assert.equal((await email.call('/admin/questions')).status, 403, 'password session never inherits the Sites grant');
    const sites = platformClient(f, identity), session = await sites.call('/session');
    assert.equal(session.body.user.id, registered.body.user.id); assert.equal(session.body.user.role, 'teacher');
    assert.equal((await f.store.one('SELECT auth_provider FROM users WHERE id=?', session.body.user.id)).auth_provider, 'local');
    assert.equal((await sites.call('/admin/questions')).status, 200);
    return { email, sites, userId: session.body.user.id };
  }
  const first = await boundTeacher(1), second = await boundTeacher(2);
  await f.update(f.qid, { qualityFlags: [], qualityEvidence: { source: '模拟来源核验', solution: '模拟独立求解', language: '模拟语言检查', trial: '模拟试做记录' } });
  const input = { questionId: f.qid, version: 2, decision: 'approve', notes: '仅测试的合法反向绑定Sites教研签审，已核对题目和解释。' };
  assert.equal((await first.sites.call('/admin/questions/review', 'POST', input)).status, 200);
  assert.equal((await second.sites.call('/admin/questions/review', 'POST', input)).status, 200);
  assert.equal((await f.call('/admin/questions/publish', 'POST', { questionId: f.qid, version: 2 }, actors.admin)).status, 200);
  assert.equal((await f.call('/exams/catalog')).body.availability.published, 1);
  f.env.TEACHER_EMAILS = 'second@site.example.test';
  assert.equal((await first.sites.call('/admin/questions')).status, 403);
  assert.equal((await f.call('/exams/catalog')).body.availability.published, 0, 'revoked bound identity approval is no longer valid');
  f.env.TEACHER_EMAILS = 'first@site.example.test,second@site.example.test';
  await f.store.run("UPDATE auth_identities SET verified_at=NULL WHERE user_id=? AND provider='sites'", first.userId);
  assert.equal((await f.call('/exams/catalog')).body.availability.published, 0, 'unverified identity approval is no longer valid');
});
test('SR-01 reverse binding enables a Sites administrator while email and unverified labels remain denied', async t => {
  const f = await fixture(t); f.env.AUTH_MODE = 'sites'; f.env.ADMIN_EMAILS = 'bound-admin@site.example.test';
  const password = 'Only-for-memory-admin-tests-123!', email = platformClient(f);
  const registered = await email.call('/auth/register', 'POST', { email: 'ordinary-anchor@example.test', password, name: '模拟反向绑定管理员', consent: true });
  const site = { 'oai-authenticated-user-id': 'simulated-bound-admin', 'oai-authenticated-user-email': 'bound-admin@site.example.test' };
  assert.equal((await email.call('/auth/bind/chatgpt', 'POST', { password, consent: true }, site)).status, 200);
  assert.equal((await email.call('/admin/questions')).status, 403);
  const sites = platformClient(f, site); assert.equal((await sites.call('/session')).body.user.role, 'admin');
  assert.equal((await sites.call('/admin/questions')).status, 200);
  assert.equal((await sites.call('/admin/questions', 'PUT', { questionId: f.qid, version: 1, question: { title: '模拟合法管理员真实保存' } })).status, 200);
  await f.store.run("UPDATE auth_identities SET verified_at=NULL WHERE user_id=? AND provider='sites'", registered.body.user.id);
  assert.equal((await sites.call('/admin/questions')).status, 403, 'a label alone cannot prove a Sites staff identity');
});
