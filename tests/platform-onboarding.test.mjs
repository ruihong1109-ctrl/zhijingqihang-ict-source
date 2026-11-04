import test from 'node:test';
import assert from 'node:assert/strict';
import { handlePlatform } from '../platform/api.mjs';
import { openLocalDatabase } from '../platform/local-db.mjs';

const origin = 'http://localhost:4319';
const password = 'Correct horse battery 123!';

// Reuse the platform-api suite's real Request/Response handler, SQLite adapter,
// session cookie and CSRF flow; each test owns an isolated in-memory database.
async function fixture(t) {
  const db = await openLocalDatabase(':memory:');
  t.after(() => db.close());
  const env = { DB: db, AUTH_MODE: 'local' };
  function client() {
    let cookie = '', csrf = '';
    return {
      async call(path, method = 'GET', input, overrides = {}) {
        const headers = new Headers(cookie ? { cookie } : {});
        if (method !== 'GET') {
          headers.set('origin', origin);
          headers.set('content-type', 'application/json');
          headers.set('x-csrf-token', csrf);
        }
        for (const [key, value] of Object.entries(overrides)) {
          if (value === null) headers.delete(key);
          else headers.set(key, value);
        }
        const response = await handlePlatform(new Request(origin + '/api/platform' + path, {
          method, headers, ...(input === undefined ? {} : { body: JSON.stringify(input) }),
        }), env, {});
        const set = response.headers.get('set-cookie');
        if (set) cookie = set.split(';')[0];
        const json = await response.json();
        if (Object.hasOwn(json, 'csrfToken')) csrf = json.csrfToken || '';
        return { status: response.status, json };
      },
      get cookie() { return cookie; },
      get csrf() { return csrf; },
    };
  }
  async function register(email = 'onboarding@example.test') {
    const c = client();
    const response = await c.call('/auth/register', 'POST', { email, password, name: '测试同学', consent: true });
    assert.equal(response.status, 200);
    return { client: c, user: response.json.user, email };
  }
  async function stored(userId) {
    return db.prepare('SELECT name,profile_json,updated_at FROM users WHERE id=?').bind(userId).first();
  }
  async function seedProfile(userId, profile) {
    await db.prepare('UPDATE users SET profile_json=? WHERE id=?').bind(JSON.stringify(profile), userId).run();
  }
  return { db, env, client, register, stored, seedProfile };
}

function assertServerTimestamp(value, startedAt, endedAt = Date.now()) {
  assert.equal(typeof value, 'string');
  const timestamp = Date.parse(value);
  assert.ok(Number.isFinite(timestamp));
  assert.equal(new Date(timestamp).toISOString(), value);
  assert.ok(timestamp >= startedAt && timestamp <= endedAt, 'completion uses the server request time');
}

// highWaterMark=0 delays body delivery until the handler reads it, after auth.
// Holding that read lets overlapping real requests share the earlier auth row
// without mocking storage, authentication or the profile implementation.
function heldProfilePatch(env, client, input) {
  let markReady, release;
  const ready = new Promise(resolve => { markReady = resolve; });
  const released = new Promise(resolve => { release = resolve; });
  const body = new ReadableStream({
    async pull(controller) {
      markReady();
      await released;
      controller.enqueue(new TextEncoder().encode(JSON.stringify(input)));
      controller.close();
    },
  }, { highWaterMark: 0 });
  const response = handlePlatform(new Request(origin + '/api/platform/profile', {
    method: 'PATCH', duplex: 'half', body,
    headers: { origin, 'content-type': 'application/json', cookie: client.cookie, 'x-csrf-token': client.csrf },
  }), env, {}).then(async response => ({ status: response.status, json: await response.json() }));
  return { ready, release, response };
}

test('anonymous profile completion requires authentication', async t => {
  const f = await fixture(t);
  const response = await f.client().call('/profile', 'PATCH', { onboardingVersion: 1, learningIntent: 'explore' });
  assert.equal(response.status, 401);
  assert.equal(response.json.error.code, 'AUTH_REQUIRED');
  assert.equal((await f.db.prepare('SELECT count(*) AS count FROM users').first()).count, 0);
});

test('missing and incorrect CSRF tokens reject completion without changing the profile', async t => {
  const f = await fixture(t), { client, user } = await f.register();
  const before = await f.stored(user.id);
  for (const token of [null, 'incorrect-token']) {
    const response = await client.call('/profile', 'PATCH', { onboardingVersion: 1 }, { 'x-csrf-token': token });
    assert.equal(response.status, 403);
    assert.equal(response.json.error.code, 'CSRF_INVALID');
    assert.deepEqual(await f.stored(user.id), before);
  }
});

test('cross-origin completion still requires the existing origin checks', async t => {
  const f = await fixture(t), { client, user } = await f.register();
  const before = await f.stored(user.id);
  for (const headers of [{ origin: 'https://other.example.test' }, { 'sec-fetch-site': 'cross-site' }, { origin: null }]) {
    const response = await client.call('/profile', 'PATCH', { onboardingVersion: 1 }, headers);
    assert.equal(response.status, 403);
    assert.equal(response.json.error.code, 'ORIGIN_REQUIRED');
    assert.deepEqual(await f.stored(user.id), before);
  }
});

test('invalid onboarding versions reject the whole patch without changing stored fields', async t => {
  const f = await fixture(t), { client, user } = await f.register();
  assert.equal((await client.call('/profile', 'PATCH', { major: '经济学', weeklyHours: 8 })).status, 200);
  const before = await f.stored(user.id);
  for (const onboardingVersion of [0, 2, -1, 1.5, '1', '', true, false, null, {}, []]) {
    const response = await client.call('/profile', 'PATCH', {
      onboardingVersion, learningIntent: 'explore', name: '不应保存', major: '不应保存', weeklyHours: 12,
    });
    assert.equal(response.status, 422, `invalid version ${JSON.stringify(onboardingVersion)}`);
    assert.equal(response.json.error.code, 'INVALID_PROFILE');
    assert.deepEqual(await f.stored(user.id), before);
  }
});

test('invalid learning intents reject the whole patch without completing onboarding', async t => {
  const f = await fixture(t), { client, user } = await f.register();
  const before = await f.stored(user.id);
  for (const learningIntent of ['other', 'Explore', 'EXPLORE', '', 'explore ', null, 0, 1, true, false, {}, ['explore']]) {
    const response = await client.call('/profile', 'PATCH', {
      onboardingVersion: 1, learningIntent, name: '不应保存', major: '不应保存',
    });
    assert.equal(response.status, 422, `invalid intent ${JSON.stringify(learningIntent)}`);
    assert.equal(response.json.error.code, 'INVALID_PROFILE');
    assert.deepEqual(await f.stored(user.id), before);
  }
});

test('completion timestamps and account ownership remain outside the writable whitelist', async t => {
  const f = await fixture(t), { client, user } = await f.register();
  const before = await f.stored(user.id);
  for (const extra of [
    { onboardingCompletedAt: '2000-01-01T00:00:00.000Z' },
    { userId: 'another-user' }, { role: 'admin' }, { profile: { onboardingVersion: 1 } }, { completed: true },
  ]) {
    const response = await client.call('/profile', 'PATCH', { onboardingVersion: 1, learningIntent: 'explore', ...extra });
    assert.equal(response.status, 422);
    assert.equal(response.json.error.code, 'INVALID_FIELDS');
    assert.deepEqual(await f.stored(user.id), before);
  }
});

test('completing either learning path persists version one and a server timestamp', async t => {
  const f = await fixture(t);
  for (const learningIntent of ['explore', 'improve']) {
    const { client, user } = await f.register(`${learningIntent}@example.test`);
    const previous = { major: '经济学', year: '研究生', weeklyHours: 0, legacy: { notes: ['保留已有字段'] } };
    await f.seedProfile(user.id, previous);
    const startedAt = Date.now();
    const response = await client.call('/profile', 'PATCH', { onboardingVersion: 1, learningIntent });
    assert.equal(response.status, 200);
    assert.equal(response.json.user.id, user.id);
    assertServerTimestamp(response.json.user.profile.onboardingCompletedAt, startedAt);
    assert.deepEqual(response.json.user.profile, {
      ...previous, onboardingVersion: 1, learningIntent, onboardingCompletedAt: response.json.user.profile.onboardingCompletedAt,
    });
    assert.deepEqual(JSON.parse((await f.stored(user.id)).profile_json), response.json.user.profile);
  }
});

test('skipping onboarding saves the same version and timestamp without selecting an intent', async t => {
  const f = await fixture(t), { client, user } = await f.register();
  const startedAt = Date.now();
  const response = await client.call('/profile', 'PATCH', { onboardingVersion: 1 });
  assert.equal(response.status, 200);
  assertServerTimestamp(response.json.user.profile.onboardingCompletedAt, startedAt);
  assert.deepEqual(response.json.user.profile, { onboardingVersion: 1, onboardingCompletedAt: response.json.user.profile.onboardingCompletedAt });
  assert.deepEqual(JSON.parse((await f.stored(user.id)).profile_json), response.json.user.profile);
  const learning = await client.call('/learning');
  assert.equal(learning.status, 200);
  assert.deepEqual(learning.json.enrollments, []);
});

test('saving a learning intent alone does not mark onboarding complete', async t => {
  const f = await fixture(t), { client } = await f.register();
  const response = await client.call('/profile', 'PATCH', { learningIntent: 'improve' });
  assert.equal(response.status, 200);
  assert.deepEqual(response.json.user.profile, { learningIntent: 'improve' });
});

test('replaying completion or skipping preserves the first completion timestamp and other fields', async t => {
  const f = await fixture(t), { client, user } = await f.register();
  const previous = { major: '经济学', onboardingVersion: 1, onboardingCompletedAt: '2026-01-01T12:00:00.000Z', learningIntent: 'explore' };
  await f.seedProfile(user.id, previous);
  for (const patch of [{ onboardingVersion: 1, learningIntent: 'improve' }, { onboardingVersion: 1 }]) {
    const response = await client.call('/profile', 'PATCH', patch);
    assert.equal(response.status, 200);
    assert.deepEqual(response.json.user.profile, { ...previous, learningIntent: 'improve' });
  }
});

test('completion and skip state are restored after logout and a fresh email login', async t => {
  const f = await fixture(t);
  for (const [email, patch] of [
    ['finished@example.test', { onboardingVersion: 1, learningIntent: 'explore' }],
    ['skipped@example.test', { onboardingVersion: 1 }],
  ]) {
    const { client, user } = await f.register(email);
    const saved = await client.call('/profile', 'PATCH', patch);
    assert.equal(saved.status, 200);
    const oldCookie = client.cookie;
    assert.equal((await client.call('/auth/logout', 'POST', {})).status, 200);
    assert.equal((await client.call('/session')).json.user, null);
    assert.equal((await client.call('/profile', 'PATCH', { name: '已退出' }, { cookie: oldCookie })).status, 401);
    const fresh = f.client();
    const login = await fresh.call('/auth/login', 'POST', { email, password });
    assert.equal(login.status, 200);
    assert.equal(login.json.user.id, user.id);
    assert.deepEqual(login.json.user.profile, saved.json.user.profile);
    const session = await fresh.call('/session');
    assert.equal(session.status, 200);
    assert.deepEqual(session.json.user.profile, saved.json.user.profile);
  }
});

test('users retain isolated onboarding profiles and cannot supply another users identity or CSRF', async t => {
  const f = await fixture(t), a = await f.register('alice@example.test'), b = await f.register('bob@example.test');
  const completed = await a.client.call('/profile', 'PATCH', { onboardingVersion: 1, learningIntent: 'explore' });
  assert.equal(completed.status, 200);
  assert.deepEqual((await b.client.call('/session')).json.user.profile, {});
  assert.equal((await a.client.call('/profile', 'PATCH', { onboardingVersion: 1, userId: b.user.id })).status, 422);
  assert.equal((await b.client.call('/profile', 'PATCH', { onboardingVersion: 1 }, { 'x-csrf-token': a.client.csrf })).status, 403);
  const second = await b.client.call('/profile', 'PATCH', { onboardingVersion: 1, learningIntent: 'improve' });
  assert.equal(second.status, 200);
  assert.deepEqual((await a.client.call('/session')).json.user.profile, completed.json.user.profile);
  assert.deepEqual((await b.client.call('/session')).json.user.profile, second.json.user.profile);
  assert.notEqual(second.json.user.id, completed.json.user.id);
});

test('editing name and existing profile fields preserves onboarding and unknown stored fields', async t => {
  const f = await fixture(t), { client, user } = await f.register();
  await f.seedProfile(user.id, { legacy: { notes: '已有资料' } });
  const completed = await client.call('/profile', 'PATCH', { onboardingVersion: 1, learningIntent: 'explore' });
  assert.equal(completed.status, 200);
  const before = completed.json.user.profile;
  const fields = { major: '数学', year: '四年级', careerGoal: '产品经理', experience: '校园项目', weeklyHours: 168 };
  const renamed = await client.call('/profile', 'PATCH', { name: '  新姓名  ' });
  assert.equal(renamed.status, 200);
  assert.equal(renamed.json.user.name, '新姓名');
  assert.deepEqual(renamed.json.user.profile, before);
  const edited = await client.call('/profile', 'PATCH', fields);
  assert.equal(edited.status, 200);
  assert.equal(edited.json.user.name, '新姓名');
  assert.deepEqual(edited.json.user.profile, { ...before, ...fields });
  for (const invalid of [{ name: '   ' }, { major: null }, { weeklyHours: -1 }, { weeklyHours: 169 }]) {
    const snapshot = await f.stored(user.id);
    assert.equal((await client.call('/profile', 'PATCH', { onboardingVersion: 1, learningIntent: 'improve', ...invalid })).status, 422);
    assert.deepEqual(await f.stored(user.id), snapshot);
  }
});

test('overlapping name, onboarding and profile patches merge into the current stored row', { timeout: 5000 }, async t => {
  const f = await fixture(t), { client, user } = await f.register();
  await f.seedProfile(user.id, { careerGoal: '产品经理', legacy: { keep: true } });
  const startedAt = Date.now();
  const patches = [
    heldProfilePatch(f.env, client, { name: '并发修改姓名', major: '经济学' }),
    heldProfilePatch(f.env, client, { onboardingVersion: 1, learningIntent: 'explore' }),
    heldProfilePatch(f.env, client, { year: '四年级', weeklyHours: 8 }),
    heldProfilePatch(f.env, client, { onboardingVersion: 1 }),
  ];
  let firstCompletedAt;
  try {
    await Promise.all(patches.map(patch => patch.ready));
    for (const [index, patch] of patches.entries()) {
      patch.release();
      const response = await patch.response;
      assert.equal(response.status, 200);
      assert.equal(response.json.user.name, '并发修改姓名');
      assert.equal(response.json.user.profile.major, '经济学');
      if (index === 1) firstCompletedAt = response.json.user.profile.onboardingCompletedAt;
      if (index >= 1) {
        assert.equal(response.json.user.profile.onboardingVersion, 1);
        assert.equal(response.json.user.profile.onboardingCompletedAt, firstCompletedAt);
        assert.equal(response.json.user.profile.learningIntent, 'explore');
      }
    }
  } finally {
    for (const patch of patches) patch.release();
    await Promise.all(patches.map(patch => patch.response));
  }
  assertServerTimestamp(firstCompletedAt, startedAt);
  const session = await client.call('/session');
  assert.deepEqual(session.json.user.profile, {
    careerGoal: '产品经理', legacy: { keep: true }, major: '经济学', year: '四年级', weeklyHours: 8,
    onboardingVersion: 1, learningIntent: 'explore', onboardingCompletedAt: firstCompletedAt,
  });
});
