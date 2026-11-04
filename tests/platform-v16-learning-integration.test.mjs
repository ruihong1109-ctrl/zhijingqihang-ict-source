import test from 'node:test';
import assert from 'node:assert/strict';
import {handlePlatform} from '../platform/api.mjs';
import {openLocalDatabase} from '../platform/local-db.mjs';

test('authenticated learning and export include only the current owner news work and preserve campus records', async () => {
  const db = await openLocalDatabase(':memory:');
  const env = {DB: db, AUTH_MODE: 'local'};
  const origin = 'http://localhost:4319';
  function client() {
    let cookie = '', csrf = '';
    return async (path, method = 'GET', input) => {
      const response = await handlePlatform(new Request(origin + '/api/platform' + path, {
        method, headers: {cookie, origin, 'content-type': 'application/json', 'x-csrf-token': csrf},
        body: input === undefined ? undefined : JSON.stringify(input),
      }), env, {});
      if (response.headers.get('set-cookie')) cookie = response.headers.get('set-cookie').split(';')[0];
      const data = await response.json();
      if (data.csrfToken) csrf = data.csrfToken;
      return {status: response.status, data};
    };
  }
  try {
    const a = client(), b = client(), anon = client();
    assert.equal((await anon('/export')).status, 401);
    for (const [call, email] of [[a, 'main-news-a@example.test'], [b, 'main-news-b@example.test']]) {
      assert.equal((await call('/auth/register', 'POST', {email, name: '整合验收', password: 'Independent test 2026!', consent: true})).status, 200);
    }
    assert.equal((await a('/learning')).data.newsLearning, null);
    assert.equal((await db.prepare('SELECT count(*) n FROM news_training').first()).n, 0);
    await a('/enroll', 'POST', {courseId: 'ai-pm'});
    await a('/courses/ai-pm/state', 'PUT', {revision: 0, state: {notes: '旧课程独立成果'}});
    const initial = (await a('/news/training-state')).data;
    const state = {...initial.state, stage: 'prd', docs: {...initial.state.docs, prd: '我的资讯需求文档'}};
    assert.equal((await a('/news/training-state', 'PUT', {revision: initial.revision, state})).status, 200);
    const owner = (await a('/session')).data.user.id;
    await db.prepare('INSERT INTO news_training_submissions(id,user_id,saved_revision,snapshot_json,feedback_json,created_at) VALUES(?,?,?,?,?,?)')
      .bind('submission-fixture', owner, 1, JSON.stringify({state, secret: 'must-not-export'}), JSON.stringify({feedback: ['实际存档规则反馈']}), '2026-10-14T00:00:00Z').run();
    const learning = (await a('/learning')).data;
    assert.equal(learning.newsLearning.documents[0].content, '我的资讯需求文档');
    assert.equal(learning.newsLearning.completed, true);
    assert.equal(learning.newsLearning.history, undefined);
    assert.equal(learning.enrollments[0].state.notes, '旧课程独立成果');
    const exported = (await a('/export')).data;
    assert.equal(exported.newsLearning.history.submissions.length, 1);
    assert.equal(exported.newsLearning.history.submissions[0].documents[0].content, '我的资讯需求文档');
    assert.equal(exported.courses[0].state.notes, '旧课程独立成果');
    assert.doesNotMatch(JSON.stringify(exported), /must-not-export/);
    assert.equal((await b('/learning')).data.newsLearning, null);
    assert.equal((await b('/export')).data.newsLearning, null);
    state.docs.prd += '，本轮修订';
    await a('/news/training-state', 'PUT', {revision: 1, state});
    const revised = (await a('/export')).data.newsLearning;
    assert.equal(revised.completed, false);
    assert.equal(revised.latestSubmission.stale, true);
    assert.equal(revised.history.submissions[0].documents[0].content, '我的资讯需求文档');
  } finally { db.close(); }
});
