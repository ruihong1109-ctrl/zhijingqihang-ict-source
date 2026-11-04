import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';

let readNewsLearning, renderNewsLearning;
for (const [path, assign] of [
  ['../platform/news-learning.mjs', module => { readNewsLearning = module.readNewsLearning; }],
  ['../dist/platform-news-learning.js', module => { renderNewsLearning = module.renderNewsLearning; }],
]) {
  const url = new URL(path, import.meta.url);
  try { assign(await import(url)); }
  catch (error) {
    if (error.code !== 'ERR_MODULE_NOT_FOUND' || error.url !== url.href) throw error;
  }
}
test('provides the standalone read and render boundaries before news modules are integrated', () => {
  assert.equal(typeof readNewsLearning, 'function');
  assert.equal(typeof renderNewsLearning, 'function');
});
const behavior = (name, fn) => test(name, { skip: !readNewsLearning || !renderNewsLearning }, fn);

// These columns mirror the case line's news-training.sql; no case module import or disk DB.
function fixture(t) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  sqlite.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE users (id TEXT PRIMARY KEY);
    INSERT INTO users VALUES ('A'), ('B'), ('A_suffix'), ('a'), ('empty');
    CREATE TABLE enrollments (user_id TEXT, course_id TEXT);
    CREATE TABLE news_training (
      user_id TEXT PRIMARY KEY REFERENCES users(id),
      case_id TEXT NOT NULL DEFAULT 'ai-news-assistant', state_json TEXT NOT NULL,
      revision INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
    );
    CREATE TABLE news_training_reviews (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), role TEXT NOT NULL,
      message TEXT NOT NULL, reply TEXT NOT NULL DEFAULT '', saved_revision INTEGER NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('running','succeeded','failed')),
      model_json TEXT, trace_json TEXT NOT NULL DEFAULT '[]', error_json TEXT, created_at TEXT NOT NULL
    );
    CREATE TABLE news_training_submissions (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), saved_revision INTEGER NOT NULL,
      snapshot_json TEXT NOT NULL, feedback_json TEXT NOT NULL, created_at TEXT NOT NULL,
      UNIQUE(user_id,saved_revision)
    );
  `);
  const queries = [];
  const wrap = (sql, parameters = []) => ({
    bind(...values) { return wrap(sql, values); },
    async first() { return sqlite.prepare(sql).get(...parameters) ?? null; },
    async all() { return { success: true, results: sqlite.prepare(sql).all(...parameters) }; },
  });
  const db = { prepare(sql) { queries.push(sql); return wrap(sql); } };
  return {
    sqlite, db, queries,
    training(user = 'A', revision = 2, state = draft(), caseId = 'ai-news-assistant') {
      sqlite.prepare('INSERT OR REPLACE INTO news_training VALUES (?,?,?,?,?,?)')
        .run(user, caseId, JSON.stringify(state), revision, '2026-10-14T01:00:00Z', '2026-10-14T02:00:00Z');
    },
    submission(user = 'A', revision = 2, state = draft(), at = '2026-10-14T03:00:00Z') {
      sqlite.prepare('INSERT INTO news_training_submissions VALUES (?,?,?,?,?,?)').run(
        `${user}-work-${revision}`, user, revision,
        JSON.stringify({ caseId: 'ai-news-assistant', revision, state, secret: 'snapshot-secret',
          runtimeEvidence: { previews: [{ token: 'preview-secret' }] } }),
        JSON.stringify({ label: '规则检查；不是模型评审或上线成效', feedback: [`${user}规则反馈${revision}`],
          requirements: [{ stage: 'prd', checks: [{ label: '写清范围', met: true }], missing: [], ready: true }],
          execution: { manual: 1, scheduled: 0, failed: 0 }, readyForPortfolio: true,
          blockingTests: [], secret: 'feedback-secret', score: 99 }), at,
      );
    },
    review(user = 'A', revision = 2, status = 'succeeded') {
      sqlite.prepare('INSERT INTO news_training_reviews VALUES (?,?,?,?,?,?,?,?,?,?,?)').run(
        `${user}-review-${revision}`, user, 'developer', `${user}评审提问${revision}`,
        status === 'succeeded' ? `${user}同事回复${revision}` : '', revision, status,
        '{"apiKey":"model-secret"}', '[{"authorization":"trace-secret"}]',
        '{"message":"error-secret"}', '2026-10-14T04:00:00Z',
      );
    },
    readonly() { sqlite.exec('PRAGMA query_only = ON'); },
  };
}
function draft(extra = {}) {
  return { caseId: 'ai-news-assistant', version: 1, stage: 'prd', introAcknowledged: true,
    trial: { itemId: 'item-1', observation: '试用记录' }, choice: 'scheduled',
    docs: { research: 'A问题证据', prd: 'A需求正文', retro: '', review: ' \n ' },
    tests: [{ id: 'walk-1', input: '创建', expected: '预览', actual: '看到预览', priority: 'P0', status: 'passed' }],
    ...extra };
}

behavior('exact owner equality isolates A, B, near-match and case-sensitive accounts in every SQL query', async t => {
  const f = fixture(t);
  for (const user of ['A', 'B', 'A_suffix', 'a']) {
    f.training(user, 2, draft({ docs: { prd: `${user}私人作品` } }));
    f.submission(user, 2, draft({ docs: { prd: `${user}私人提交` } }));
    f.review(user);
  }
  f.readonly();
  for (const user of ['A', 'B']) {
    const summary = await readNewsLearning({ db: f.db, userId: user, includeHistory: true });
    assert.deepEqual(summary.documents.map(doc => doc.content), [`${user}私人作品`]);
    assert.equal(summary.latestSubmission.id, `${user}-work-2`);
    assert.deepEqual(summary.history.submissions.map(row => row.id), [`${user}-work-2`]);
    assert.deepEqual(summary.history.reviews.map(row => row.reply), [`${user}同事回复2`]);
    const serialized = JSON.stringify(summary);
    for (const other of ['A', 'B', 'A_suffix', 'a'].filter(id => id !== user)) {
      assert.ok(!serialized.includes(`${other}私人`));
      assert.ok(!serialized.includes(`"${other}-work-`));
      assert.ok(!serialized.includes(`"${other}-review-`));
    }
  }
  assert.ok(f.queries.every(sql => /^SELECT\b/i.test(sql.trim()) && /\bWHERE user_id\s*=\s*\?/i.test(sql)));
  assert.ok(f.queries.every(sql => !/\bLIKE\b/i.test(sql)));
});

behavior('empty account returns null without creating training, enrollment, review or submission', async t => {
  const f = fixture(t);
  f.training('A'); f.submission('A'); f.review('A');
  const before = f.sqlite.prepare('SELECT total_changes() AS n').get().n;
  f.readonly();
  assert.equal(await readNewsLearning({ db: f.db, userId: 'empty', includeHistory: true }), null);
  assert.equal(await readNewsLearning({ db: f.db, userId: "A' OR 1=1 --" }), null);
  assert.equal(await readNewsLearning({ db: f.db, userId: ' A ' }), null);
  assert.equal(f.sqlite.prepare('SELECT total_changes() AS n').get().n, before);
  assert.equal(f.sqlite.prepare('SELECT count(*) AS n FROM news_training').get().n, 1);
  assert.equal(f.sqlite.prepare('SELECT count(*) AS n FROM enrollments').get().n, 0);
  assert.equal(f.queries.length, 3, 'absent owners stop after the state lookup');
});

behavior('choosing the final stage creates neither completion nor invented feedback or scores', async t => {
  const f = fixture(t);
  f.training('A', 7, draft({ stage: 'portfolio', docs: { prd: '', retro: ' \t\n' } }));
  f.review('A', 7);
  f.readonly();
  const summary = await readNewsLearning({ db: f.db, userId: 'A' });
  assert.equal(summary.completed, false);
  assert.equal(summary.latestSubmission, null);
  assert.deepEqual(summary.documents, []);
  assert.equal(summary.stage.id, 'portfolio');
  assert.equal(summary.stage.label, '作品与修订');
  assert.equal(summary.caseId, 'ai-news-assistant');
  assert.equal(summary.title, 'AI资讯助手 · 定时简报');
  assert.equal(Object.hasOwn(summary, 'score'), false);
  assert.equal(Object.hasOwn(summary, 'history'), false);
  assert.equal(Object.hasOwn(summary, 'progress'), false);
  assert.match(renderNewsLearning(summary), /尚未提交当前版本/);
});

behavior('a real submission for the current revision completes the record and exposes only saved rule feedback', async t => {
  const f = fixture(t);
  f.training(); f.submission(); f.readonly();
  const summary = await readNewsLearning({ db: f.db, userId: 'A' });
  assert.equal(summary.completed, true);
  assert.equal(summary.revision, 2);
  assert.equal(summary.updatedAt, '2026-10-14T02:00:00Z');
  assert.deepEqual(summary.documents.map(({ id, content }) => ({ id, content })), [
    { id: 'research', content: 'A问题证据' }, { id: 'prd', content: 'A需求正文' },
  ]);
  assert.equal(summary.latestSubmission.revision, 2);
  assert.equal(summary.latestSubmission.stale, false);
  assert.deepEqual(summary.latestSubmission.feedback.feedback, ['A规则反馈2']);
  assert.equal(summary.latestSubmission.feedback.kind, 'rule-check');
  assert.match(renderNewsLearning(summary, { view: 'reports' }), /规则核验/);
  assert.match(renderNewsLearning(summary), /当前版本已提交/);
});

behavior('draft revision invalidates old feedback while retaining original works and colleague review history', async t => {
  const f = fixture(t);
  f.training('A', 3, draft({ docs: { prd: '修订后草稿' } }));
  f.submission('A', 1, draft({ docs: { prd: '首版原文' } }), '2026-10-14T01:00:00Z');
  f.submission('A', 2, draft({ docs: { prd: '第二版原文' } }));
  f.review('A', 1); f.review('A', 3, 'running');
  f.readonly();
  const summary = await readNewsLearning({ db: f.db, userId: 'A', includeHistory: true });
  assert.equal(summary.completed, false);
  assert.equal(summary.latestSubmission.stale, true);
  assert.equal(summary.latestSubmission.revision, 2);
  assert.deepEqual(summary.history.submissions.map(row => row.revision), [2, 1]);
  assert.deepEqual(summary.history.submissions.map(row => row.documents[0].content), ['第二版原文', '首版原文']);
  assert.ok(summary.history.submissions.every(row => row.stale));
  assert.deepEqual(summary.history.reviews.map(row => [row.revision, row.stale, row.status]), [
    [3, false, 'running'], [1, true, 'succeeded'],
  ]);
  assert.match(renderNewsLearning(summary, { view: 'reports' }), /已过期/);
  const html = renderNewsLearning(summary, { view: 'history' });
  assert.match(html, /首版原文/); assert.match(html, /第二版原文/);
  assert.match(html, /同事评审/); assert.match(html, /进行中/);
});

behavior('current completion remains true even when a later timestamp belongs to an older submitted revision', async t => {
  const f = fixture(t);
  f.training('A', 3); f.submission('A', 3);
  f.submission('A', 2, draft(), '2026-10-14T05:00:00Z');
  f.readonly();
  const summary = await readNewsLearning({ db: f.db, userId: 'A' });
  assert.equal(summary.completed, true);
  assert.equal(summary.latestSubmission.revision, 2);
  assert.equal(summary.latestSubmission.stale, true);
});

behavior('JSON export keeps learner inputs and old versions while dropping secret, trace and unrecognized fields', async t => {
  const f = fixture(t);
  f.training('A', 2, draft({ secret: 'state-secret', docs: { prd: '完整需求\n原文', secret: 'doc-secret' } }));
  f.submission('A', 2, draft({ secret: 'state-secret', docs: { prd: '完整提交', secret: 'doc-secret' } }));
  f.review('A', 2, 'failed'); f.readonly();
  const summary = await readNewsLearning({ db: f.db, userId: 'A', includeHistory: true });
  const exported = JSON.parse(JSON.stringify(summary));
  assert.ok(exported.state, 'export includes the saved draft inputs, even before a submission');
  assert.equal(exported.state.choice, 'scheduled');
  assert.equal(exported.state.tests[0].actual, '看到预览');
  assert.equal(exported.documents[0].content, '完整需求\n原文');
  assert.equal(exported.history.submissions[0].state.trial.observation, '试用记录');
  assert.equal(exported.history.submissions[0].state.tests[0].actual, '看到预览');
  assert.equal(exported.history.submissions[0].state.docs.prd, '完整提交');
  assert.equal(exported.history.reviews[0].status, 'failed');
  assert.ok(!JSON.stringify(exported).includes('secret'));
  assert.ok(!JSON.stringify(exported).includes('apiKey'));
  assert.ok(!JSON.stringify(exported).includes('authorization'));
  assert.equal(Object.hasOwn(exported.latestSubmission.feedback, 'score'), false);
  assert.equal(Object.hasOwn(exported.history.submissions[0], 'snapshot_json'), false);
  assert.match(renderNewsLearning(summary, { view: 'history' }), /失败/);
});

behavior('saving a new draft revision turns previously current submission and feedback into historical evidence', async t => {
  const f = fixture(t); f.training(); f.submission(); f.review(); f.readonly();
  const before = await readNewsLearning({ db: f.db, userId: 'A', includeHistory: true });
  assert.equal(before.completed, true);
  assert.equal(before.latestSubmission.stale, false);
  f.sqlite.exec('PRAGMA query_only = OFF');
  f.sqlite.prepare('UPDATE news_training SET revision=?,state_json=? WHERE user_id=?')
    .run(3, JSON.stringify(draft({ docs: { prd: '更新后的草稿' } })), 'A');
  f.readonly();
  const after = await readNewsLearning({ db: f.db, userId: 'A', includeHistory: true });
  assert.equal(after.completed, false);
  assert.equal(after.latestSubmission.stale, true);
  assert.equal(after.history.reviews[0].stale, true);
  assert.equal(after.documents[0].content, '更新后的草稿');
  assert.equal(after.history.submissions[0].state.docs.prd, 'A需求正文');
});

behavior('overview skips snapshot and review history queries; export retains more than the case UI history window', async t => {
  const f = fixture(t);
  f.training('A', 26);
  for (let revision = 0; revision < 26; revision++) f.submission('A', revision);
  f.review(); f.readonly();
  const normal = await readNewsLearning({ db: f.db, userId: 'A' });
  assert.equal(Object.hasOwn(normal, 'history'), false);
  assert.ok(!f.queries.some(sql => /snapshot_json|news_training_reviews/i.test(sql)));
  const exported = await readNewsLearning({ db: f.db, userId: 'A', includeHistory: true });
  assert.equal(exported.history.submissions.length, 26);
  assert.ok(exported.history.submissions.some(row => row.revision === 0));
});

behavior('invalid owner or corrupted records fail visibly instead of showing an empty or completed record', async t => {
  const f = fixture(t);
  for (const userId of [undefined, null, '', '   ', 7]) {
    await assert.rejects(readNewsLearning({ db: f.db, userId }), TypeError);
  }
  assert.equal(f.queries.length, 0);
  f.training();
  f.sqlite.prepare('UPDATE news_training SET state_json=? WHERE user_id=?').run('{', 'A');
  await assert.rejects(readNewsLearning({ db: f.db, userId: 'A' }), { code: 'INVALID_NEWS_LEARNING_RECORD' });
  f.training('A', 2, draft(), 'other-case');
  await assert.rejects(readNewsLearning({ db: f.db, userId: 'A' }), { code: 'INVALID_NEWS_LEARNING_RECORD' });
});

behavior('all views render empty records as an empty fragment and ignore unsupported views', () => {
  for (const view of ['overview', 'documents', 'reports', 'history']) {
    assert.equal(renderNewsLearning(null, { view }), '');
    assert.equal(renderNewsLearning(undefined, { view }), '');
  }
  assert.equal(renderNewsLearning({ caseId: 'ai-news-assistant' }, { view: '<script>' }), '');
});

behavior('all stored text and supplied labels are escaped and every navigation URL stays fixed', async t => {
  const f = fixture(t);
  const attack = '\"><img src=x onerror=alert(1)><script>bad()</script>&\'';
  f.training('A', 2, draft({ stage: attack, docs: { prd: attack } }));
  f.submission('A', 2, draft({ docs: { prd: attack } }));
  f.review();
  f.sqlite.prepare('UPDATE news_training_reviews SET message=?,reply=?,role=? WHERE user_id=?').run(attack, attack, attack, 'A');
  f.sqlite.prepare('UPDATE news_training_submissions SET feedback_json=? WHERE user_id=?').run(
    JSON.stringify({ feedback: [attack], requirements: [{ stage: attack, missing: [attack], checks: [{ label: attack, met: false }] }] }), 'A');
  f.readonly();
  const summary = await readNewsLearning({ db: f.db, userId: 'A', includeHistory: true });
  summary.title = attack; summary.updatedAt = attack;
  summary.url = 'javascript:alert(1)'; summary.latestSubmission.url = 'https://evil.example/';
  const before = JSON.stringify(summary);
  for (const view of ['overview', 'documents', 'reports', 'history']) {
    const html = renderNewsLearning(summary, { view, labels: { stages: { [attack]: attack }, documents: { prd: attack }, roles: { [attack]: attack } } });
    assert.ok(!/<(?:img|script)\b/i.test(html));
    assert.ok(!html.includes('javascript:') && !html.includes('evil.example'));
    assert.match(html, /&lt;img/);
    assert.match(html, /&quot;/); assert.match(html, /&amp;/); assert.match(html, /&#39;/);
    const links = [...html.matchAll(/href="([^"]+)"/g)].map(match => match[1]);
    assert.ok(links.length > 0);
    assert.ok(links.every(url => url === '#/news-training'));
  }
  assert.equal(JSON.stringify(summary), before, 'rendering is pure');
});

behavior('renderer accepts labels from the integrated teaching data without importing it', async t => {
  const f = fixture(t); f.training(); f.readonly();
  const summary = await readNewsLearning({ db: f.db, userId: 'A' });
  assert.match(renderNewsLearning(summary, { labels: { stages: { prd: '整合后的阶段标签' } } }), /整合后的阶段标签/);
  assert.match(renderNewsLearning(summary, { view: 'documents', labels: { documents: { prd: '整合后的文档标签' } } }), /整合后的文档标签/);
});
