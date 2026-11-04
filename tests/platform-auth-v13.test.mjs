import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { handlePlatform } from '../platform/api.mjs';

const origin = 'https://platform.example';
const password = 'Correct horse battery 123!';
const site = (subject, email = 'site@example.com') => ({ 'oai-authenticated-user-id': subject, 'oai-authenticated-user-email': email });
// Real SQLite/D1 contract, isolated from startup migrations and unrelated seeds.
// This lets the same suite explicitly exercise pre-migration databases as well.
async function database() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(await readFile(new URL('../platform/schema.sql', import.meta.url), 'utf8'));
  function stmt(sql, values = []) {
    const execute = kind => {
      const s = sqlite.prepare(sql);
      if (kind === 'first') return s.get(...values) ?? null;
      if (kind === 'all') return { results: s.all(...values) };
      return { meta: { changes: Number(s.run(...values).changes) } };
    };
    return { bind: (...next) => stmt(sql, next), first: async () => execute('first'), all: async () => execute('all'), run: async () => execute('run'), execute };
  }
  return {
    prepare: sql => stmt(sql), exec: async sql => sqlite.exec(sql), close: () => sqlite.close(),
    async batch(statements) {
      sqlite.exec('BEGIN IMMEDIATE');
      try { const results = statements.map(s => s.execute('run')); sqlite.exec('COMMIT'); return results; }
      catch (error) { sqlite.exec('ROLLBACK'); throw error; }
    },
  };
}
async function fixture({ migrated = true, mode = 'sites', ...overrides } = {}) {
  const db = await database();
  if (migrated) {
    await db.exec(await readFile(new URL('../platform/auth-v13.sql', import.meta.url), 'utf8'));
    // /learning now includes the independent news archive; migrated fixtures need its DDL.
    await db.exec(await readFile(new URL('../platform/news-training.sql', import.meta.url), 'utf8'));
  }
  const env = { DB: db, AUTH_MODE: mode, ...overrides };
  function client(headers = {}) {
    let cookie = '', csrf = '';
    return {
      get cookie() { return cookie; }, get csrf() { return csrf; },
      async call(path, method = 'GET', input, extra = {}) {
        const h = { ...headers, ...(cookie ? { cookie } : {}), ...extra };
        if (method !== 'GET') Object.assign(h, { origin, 'content-type': 'application/json', 'x-csrf-token': csrf }, extra);
        const response = await handlePlatform(new Request(origin + '/api/platform' + path, {
          method, headers: h, ...(input === undefined ? {} : { body: JSON.stringify(input) }),
        }), env);
        const data = await response.json();
        if (response.headers.has('set-cookie')) cookie = response.headers.get('set-cookie').split(';')[0];
        if (Object.hasOwn(data, 'csrfToken')) csrf = data.csrfToken || '';
        return { status: response.status, data, response };
      },
    };
  }
  async function register(email = 'learner@example.com', headers = {}) {
    const c = client(headers);
    const result = await c.call('/auth/register', 'POST', { email, password, name: '同学', consent: true });
    assert.equal(result.status, 200, JSON.stringify(result.data));
    return c;
  }
  return { db, env, client, register, close: () => db.close() };
}

test('anonymous auth options and session describe available methods without claiming email verification', async () => {
  const f = await fixture();
  try {
    const c = f.client(), options = await c.call('/auth/options');
    assert.equal(options.status, 200);
    assert.equal(options.data.emailPassword, true);
    assert.equal(options.data.chatgpt, true);
    assert.equal(options.data.sms, false);
    assert.equal(options.data.emailRecovery, false);
    assert.equal(options.data.capabilities.emailVerification, false);
    assert.equal(options.data.capabilities.accountMerge, false);
    assert.equal(options.data.privacyVersion, '2026-10-11');
    const session = await c.call('/session');
    assert.equal(session.data.user, null);
    assert.equal(session.data.csrfToken, null);
    assert.equal(session.data.authMethod, null);
    assert.deepEqual(session.data.capabilities, options.data.capabilities);
    assert.equal((await c.call('/auth/identities')).status, 401);
    f.env.AUTH_MODE = 'local';
    const local = await c.call('/auth/options');
    assert.equal(local.data.emailPassword, true);
    assert.equal(local.data.chatgpt, false);
    assert.equal(local.data.signInPath, undefined);
  } finally { f.close(); }
});

test('public Sites mode registers and restores an email account without ChatGPT headers', async () => {
  const f = await fixture();
  try {
    const a = await f.register(' A@EXAMPLE.com '), current = await a.call('/session');
    assert.equal(current.data.user.email, 'a@example.com');
    assert.equal(current.data.authMode, 'sites');
    assert.equal(current.data.authMethod, 'email');
    assert.match(current.data.csrfToken, /^[a-f0-9]{64}$/);
    await a.call('/enroll', 'POST', { courseId: 'ai-pm' });
    await a.call('/courses/ai-pm/state', 'PUT', { revision: 0, state: { notes: '邮箱账号独立存档' } });
    const b = f.client();
    const login = await b.call('/auth/login', 'POST', { email: 'A@example.com', password });
    assert.equal(login.status, 200);
    assert.equal(login.data.user.id, current.data.user.id);
    assert.equal((await b.call('/courses/ai-pm/state')).data.state.notes, '邮箱账号独立存档');
    assert.match(login.response.headers.get('set-cookie'), /HttpOnly; SameSite=Lax/);
    assert.match(login.response.headers.get('set-cookie'), /; Secure$/);
    const identities = await b.call('/auth/identities');
    assert.deepEqual(identities.data.identities.map(({ type, label, verified }) => ({ type, label, verified })), [{ type: 'email', label: 'a@example.com', verified: false }]);
    assert.ok(!JSON.stringify(identities.data).includes('password_hash'));
    const hash = await f.db.prepare("SELECT password_hash FROM auth_identities WHERE provider='email'").first();
    assert.match(hash.password_hash, /^pbkdf2-sha256\$100000\$/);
    assert.ok(!hash.password_hash.includes(password));
  } finally { f.close(); }
});

test('online registration requires explicit consent, rejects self-declared staff, and records actual consent only', async () => {
  const f = await fixture();
  try {
    const c = f.client();
    for (const consent of [undefined, false, 'true', 1]) {
      const input = { email: 'no-consent@example.com', password, ...(consent === undefined ? {} : { consent }) };
      assert.equal((await c.call('/auth/register', 'POST', input)).status, 403);
    }
    assert.equal((await c.call('/auth/register', 'POST', { email: 'staff@example.com', password, consent: true, role: 'admin' })).status, 422);
    const a = await f.register(), userId = (await a.call('/session')).data.user.id;
    const consent = await f.db.prepare('SELECT * FROM auth_consents WHERE user_id=?').bind(userId).first();
    assert.equal(consent.privacy_version, '2026-10-11');
    assert.equal(consent.purpose, 'registration');
    assert.ok(consent.accepted_at);
    f.env.AUTH_MODE = 'local';
    assert.equal((await f.client().call('/auth/register', 'POST', { email: 'legacy-local@example.com', password })).status, 200);
    assert.equal((await f.db.prepare('SELECT COUNT(*) AS n FROM auth_consents').first()).n, 1);
  } finally { f.close(); }
});

test('valid email cookies take precedence over differing Sites headers, never linking by equal email', async () => {
  const f = await fixture();
  try {
    const s = f.client(site('old-site', 'same@example.com')), previous = await s.call('/session');
    await s.call('/enroll', 'POST', { courseId: 'ai-pm' });
    await s.call('/courses/ai-pm/state', 'PUT', { revision: 0, state: { notes: 'Sites原有存档' } });
    const a = await f.register('same@example.com', site('old-site', 'same@example.com'));
    const emailSession = await a.call('/session', 'GET', undefined, site('other-site', 'other@example.com'));
    assert.notEqual(emailSession.data.user.id, previous.data.user.id);
    assert.equal(emailSession.data.authMethod, 'email');
    assert.equal((await a.call('/learning')).data.enrollments.length, 0);
    const old = await s.call('/courses/ai-pm/state');
    assert.equal(old.data.state.notes, 'Sites原有存档');
    assert.equal((await f.db.prepare('SELECT COUNT(*) AS n FROM users').first()).n, 2);
    assert.equal((await s.call('/learning', 'GET', undefined, site('other-site'))).status, 401);
  } finally { f.close(); }
});

test('login rotates both session and CSRF, invalidates the previous cookie, and keeps mutations same-origin', async () => {
  const f = await fixture();
  try {
    const a = await f.register(), oldCookie = a.cookie, oldCSRF = a.csrf;
    assert.equal((await a.call('/auth/login', 'POST', { email: 'learner@example.com', password }, { 'x-csrf-token': 'wrong' })).status, 403);
    assert.equal((await a.call('/auth/login', 'POST', { email: 'learner@example.com', password })).status, 200);
    assert.notEqual(a.cookie, oldCookie);
    assert.notEqual(a.csrf, oldCSRF);
    assert.equal((await f.client().call('/learning', 'GET', undefined, { cookie: oldCookie })).status, 401);
    assert.equal((await a.call('/enroll', 'POST', { courseId: 'ai-pm' }, { 'x-csrf-token': oldCSRF })).status, 403);
    assert.equal((await a.call('/enroll', 'POST', { courseId: 'ai-pm' }, { origin: 'https://evil.example' })).status, 403);
    assert.equal((await a.call('/auth/logout', 'POST', {})).status, 200);
    assert.equal((await a.call('/learning')).status, 401);
  } finally { f.close(); }
});

test('login frequency limits persist in DB and unknown emails get the same credential error', async () => {
  const f = await fixture();
  try {
    await f.register();
    const c = f.client(), unknown = f.client();
    const knownFailure = await c.call('/auth/login', 'POST', { email: 'learner@example.com', password: 'incorrect password' });
    const unknownFailure = await unknown.call('/auth/login', 'POST', { email: 'missing@example.com', password: 'incorrect password' });
    assert.equal(knownFailure.status, 401);
    assert.deepEqual(unknownFailure.data, knownFailure.data);
    for (let n = 1; n < 10; n++) assert.equal((await f.client().call('/auth/login', 'POST', { email: 'LEARNER@example.com', password: 'incorrect password' })).status, 401);
    const blocked = await f.client().call('/auth/login', 'POST', { email: 'learner@example.com', password });
    assert.equal(blocked.status, 429);
    assert.equal(blocked.data.error.code, 'AUTH_RATE_LIMIT');
    assert.ok(Number(blocked.response.headers.get('retry-after')) > 0);
    await f.db.prepare('UPDATE auth_rate_limits SET expires_at=0').run();
    assert.equal((await f.client().call('/auth/login', 'POST', { email: 'learner@example.com', password })).status, 200);
  } finally { f.close(); }
});

test('registration frequency limits anonymous creation before password hashing, and IP spoof headers cannot evade local limits', async () => {
  const f = await fixture({ mode: 'local' });
  try {
    const c = f.client();
    for (let i = 0; i < 20; i++) assert.equal((await c.call('/auth/register', 'POST', { email: 'invalid', password, consent: true }, { 'cf-connecting-ip': `203.0.113.${i}`, 'x-forwarded-for': `203.0.113.${i}` })).status, 422);
    assert.equal((await c.call('/auth/register', 'POST', { email: 'real@example.com', password, consent: true })).status, 429);
    assert.equal((await f.db.prepare('SELECT COUNT(*) AS n FROM users').first()).n, 0);
  } finally { f.close(); }
});

test('Sites-bound password login preserves original user and archive but does not inherit an email-list staff role', async () => {
  const f = await fixture({ ADMIN_EMAILS: 'staff@example.com' });
  try {
    const s = f.client(site('staff-site', 'staff@example.com')), initial = await s.call('/session');
    assert.equal(initial.data.user.role, 'admin');
    await s.call('/enroll', 'POST', { courseId: 'ai-pm' });
    await s.call('/courses/ai-pm/state', 'PUT', { revision: 0, state: { notes: '保留原有档案' } });
    const oldCookie = s.cookie;
    const bound = await s.call('/auth/bind/email', 'POST', { email: 'staff@example.com', password, consent: true });
    assert.equal(bound.status, 200);
    assert.equal(bound.data.user.id, initial.data.user.id);
    assert.notEqual(s.cookie, oldCookie);
    const a = f.client(), login = await a.call('/auth/login', 'POST', { email: 'staff@example.com', password });
    assert.equal(login.status, 200);
    assert.equal(login.data.user.id, initial.data.user.id);
    assert.equal(login.data.user.role, 'student');
    assert.equal((await a.call('/admin/overview')).status, 403);
    assert.equal((await a.call('/courses/ai-pm/state')).data.state.notes, '保留原有档案');
    assert.equal((await a.call('/profile', 'PATCH', { name: '新姓名' })).data.user.role, 'student');
    f.env.TEACHER_USER_IDS = initial.data.user.id;
    assert.equal((await a.call('/session')).data.user.role, 'teacher');
    const identities = await a.call('/auth/identities');
    assert.deepEqual(identities.data.identities.map(i => i.type).sort(), ['chatgpt', 'email']);
    assert.equal(identities.data.identities.find(i => i.type === 'email').verified, false);
    assert.equal((await f.db.prepare('SELECT password_hash FROM users WHERE id=?').bind(initial.data.user.id).first()).password_hash, null);
  } finally { f.close(); }
});

test('email-to-ChatGPT binding proves the existing password and Sites header, retains one user and rotates all sessions', async () => {
  const f = await fixture();
  try {
    const a = await f.register(), userId = (await a.call('/session')).data.user.id;
    const second = f.client();
    assert.equal((await second.call('/auth/login', 'POST', { email: 'learner@example.com', password })).status, 200);
    assert.equal((await a.call('/auth/bind/chatgpt', 'POST', { password, consent: true })).status, 401);
    assert.equal((await a.call('/auth/bind/chatgpt', 'POST', { password: 'wrong password', consent: true }, site('brand-new-site'))).status, 401);
    const bound = await a.call('/auth/bind/chatgpt', 'POST', { password, consent: true }, site('brand-new-site'));
    assert.equal(bound.status, 200);
    assert.equal(bound.data.authMethod, 'email');
    assert.equal(bound.data.user.id, userId);
    assert.equal((await second.call('/learning')).status, 401);
    const s = f.client(site('brand-new-site')), login = await s.call('/session');
    assert.equal(login.status, 200);
    assert.equal(login.data.authMethod, 'chatgpt');
    assert.equal(login.data.user.id, userId);
    assert.equal((await s.call('/learning', 'GET', undefined, site('different-subject'))).status, 401);
    assert.equal((await f.db.prepare('SELECT COUNT(*) AS n FROM users').first()).n, 1);
  } finally { f.close(); }
});

test('binding another existing account reports a conflict even after password proof, without merging either archive', async () => {
  const f = await fixture();
  try {
    const a = await f.register('same@example.com'), emailId = (await a.call('/session')).data.user.id;
    const s = f.client(site('occupied-site', 'same@example.com')), sitesId = (await s.call('/session')).data.user.id;
    await a.call('/enroll', 'POST', { courseId: 'ai-pm' });
    await a.call('/courses/ai-pm/state', 'PUT', { revision: 0, state: { notes: '邮箱私有记录' } });
    await s.call('/enroll', 'POST', { courseId: 'ai-pm' });
    await s.call('/courses/ai-pm/state', 'PUT', { revision: 0, state: { notes: 'Sites私有记录' } });
    assert.equal((await s.call('/auth/bind/email', 'POST', { email: 'same@example.com', password: 'wrong password', consent: true })).status, 401);
    const conflict = await s.call('/auth/bind/email', 'POST', { email: 'same@example.com', password, consent: true });
    assert.equal(conflict.status, 409);
    assert.equal(conflict.data.error.code, 'ACCOUNT_LINK_CONFLICT');
    assert.equal((await a.call('/auth/bind/chatgpt', 'POST', { password, consent: true }, site('occupied-site', 'same@example.com'))).status, 409);
    assert.equal((await a.call('/session')).data.user.id, emailId);
    assert.equal((await s.call('/session')).data.user.id, sitesId);
    assert.equal((await a.call('/courses/ai-pm/state')).data.state.notes, '邮箱私有记录');
    assert.equal((await s.call('/courses/ai-pm/state')).data.state.notes, 'Sites私有记录');
  } finally { f.close(); }
});

test('binding requires CSRF and consent, cannot overwrite an existing password or unlink the last identity', async () => {
  const f = await fixture();
  try {
    const s = f.client(site('site-with-password'));
    await s.call('/session');
    assert.equal((await s.call('/auth/bind/email', 'POST', { email: 'bound@example.com', password, consent: true }, { 'x-csrf-token': 'wrong' })).status, 403);
    assert.equal((await s.call('/auth/bind/email', 'POST', { email: 'bound@example.com', password })).status, 403);
    assert.equal((await s.call('/auth/bind/email', 'POST', { email: 'bound@example.com', password, consent: true })).status, 200);
    assert.equal((await s.call('/auth/bind/email', 'POST', { email: 'bound@example.com', password: 'different strong password', consent: true })).status, 401);
    assert.equal((await f.client().call('/auth/login', 'POST', { email: 'bound@example.com', password })).status, 200);
    assert.equal((await s.call('/auth/unbind', 'POST', { type: 'email' })).status, 503);
  } finally { f.close(); }
});

test('unconfigured SMS, recovery and verification return unavailable and never create messages or identities', async () => {
  const f = await fixture();
  try {
    const c = f.client();
    for (const path of ['/auth/sms', '/auth/recovery', '/auth/verify-email']) {
      const result = await c.call(path, 'POST', { email: 'someone@example.com' });
      assert.equal(result.status, 503);
      assert.equal(result.data.error.code, 'AUTH_CHANNEL_UNAVAILABLE');
    }
    assert.equal((await f.db.prepare('SELECT COUNT(*) AS n FROM auth_identities').first()).n, 0);
  } finally { f.close(); }
});

test('local ignores spoofed Sites headers and email-list privileges, but explicit user-ID grants still work', async () => {
  const f = await fixture({ mode: 'local', ADMIN_EMAILS: 'admin@example.com' });
  try {
    const a = await f.register('admin@example.com', site('spoofed-admin', 'admin@example.com'));
    const session = await a.call('/session');
    assert.equal(session.data.authMethod, 'email');
    assert.equal(session.data.user.role, 'student');
    assert.equal((await a.call('/auth/bind/chatgpt', 'POST', { password, consent: true })).status, 503);
    assert.equal((await a.call('/profile', 'PATCH', { role: 'teacher' })).status, 422);
    f.env.ADMIN_USER_IDS = session.data.user.id;
    assert.equal((await a.call('/admin/overview')).status, 200);
  } finally { f.close(); }
});

test('append-only migration preserves legacy Sites sessions, local passwords and archives and is repeatable', async () => {
  const f = await fixture({ migrated: false, mode: 'local' });
  try {
    const a = f.client();
    assert.equal((await a.call('/auth/register', 'POST', { email: 'old-local@example.com', password })).status, 200);
    const localId = (await a.call('/session')).data.user.id;
    await a.call('/enroll', 'POST', { courseId: 'ai-pm' });
    await a.call('/courses/ai-pm/state', 'PUT', { revision: 0, state: { notes: 'migration-preserved' } });
    f.env.AUTH_MODE = 'sites';
    const s = f.client(site('legacy-subject')), before = await s.call('/session');
    const previous = await f.db.prepare('SELECT * FROM users WHERE id=?').bind(before.data.user.id).first();
    const sql = await readFile(new URL('../platform/auth-v13.sql', import.meta.url), 'utf8');
    await f.db.exec(sql); await f.db.exec(sql);
    assert.equal((await s.call('/session')).data.user.id, previous.id);
    assert.equal((await s.call('/session')).data.csrfToken, before.data.csrfToken);
    const b = f.client();
    assert.equal((await b.call('/auth/login', 'POST', { email: 'old-local@example.com', password })).status, 200);
    assert.equal((await b.call('/session')).data.user.id, localId);
    assert.equal((await b.call('/courses/ai-pm/state')).data.state.notes, 'migration-preserved');
    assert.equal((await f.db.prepare('SELECT COUNT(*) AS n FROM auth_consents').first()).n, 0);
  } finally { f.close(); }
});

test('duplicate registration races create one identity and do not leak password hash or SQL', async () => {
  const f = await fixture();
  try {
    const results = await Promise.all([f.client(), f.client()].map(c => c.call('/auth/register', 'POST', { email: 'race@example.com', password, consent: true })));
    assert.deepEqual(results.map(r => r.status).sort(), [200, 409]);
    assert.equal((await f.db.prepare('SELECT COUNT(*) AS n FROM users').first()).n, 1);
    assert.equal((await f.db.prepare('SELECT COUNT(*) AS n FROM auth_consents').first()).n, 1);
    assert.ok(!JSON.stringify(results.map(r => r.data)).includes('pbkdf2'));
  } finally { f.close(); }
});

test('malformed stored credentials fail safely, and expired or ambiguous cookies cannot authenticate', async () => {
  const f = await fixture();
  try {
    const a = await f.register();
    assert.equal((await f.client().call('/learning', 'GET', undefined, { cookie: `${a.cookie}; ${a.cookie}` })).status, 401);
    await f.db.prepare('UPDATE sessions SET expires_at=0').run();
    assert.equal((await a.call('/learning')).status, 401);
    await f.db.prepare("UPDATE auth_identities SET password_hash='pbkdf2-sha256$100000$not-hex$bad' WHERE provider='email'").run();
    const bad = await f.client().call('/auth/login', 'POST', { email: 'learner@example.com', password });
    assert.equal(bad.status, 401);
    assert.equal(bad.data.error.code, 'INVALID_CREDENTIALS');
  } finally { f.close(); }
});

test('an explicit email session survives malformed automatic Sites headers without granting their roles', async () => {
  const f = await fixture({ ADMIN_EMAILS: 'learner@example.com' });
  try {
    const a = await f.register();
    for (const headers of [site('unrelated', 'learner@example.com'), site('invalid subject!', 'learner@example.com'), site('valid-subject', 'invalid-email')]) {
      const session = await a.call('/session', 'GET', undefined, headers);
      assert.equal(session.status, 200);
      assert.equal(session.data.authMethod, 'email');
      assert.equal(session.data.user.role, 'student');
      assert.equal((await a.call('/learning', 'GET', undefined, headers)).status, 200);
    }
    assert.equal((await f.db.prepare('SELECT COUNT(*) AS n FROM users').first()).n, 1);
  } finally { f.close(); }
});

test('concurrent binds claim an unused identity once and never transfer it to the other user', async () => {
  const f = await fixture();
  try {
    const a = await f.register('first@example.com'), b = await f.register('second@example.com');
    const results = await Promise.all([a, b].map(c => c.call('/auth/bind/chatgpt', 'POST', { password, consent: true }, site('racing-subject'))));
    assert.deepEqual(results.map(r => r.status).sort(), [200, 409]);
    const winner = results.find(r => r.status === 200).data.user.id;
    assert.equal((await f.db.prepare("SELECT user_id FROM auth_identities WHERE provider='sites' AND subject='racing-subject'").first()).user_id, winner);
    assert.equal((await f.db.prepare('SELECT COUNT(*) AS n FROM users').first()).n, 2);
    assert.equal((await f.db.prepare("SELECT COUNT(*) AS n FROM auth_consents WHERE purpose='identity_binding'").first()).n, 1);
  } finally { f.close(); }
});

test('session metadata cannot authenticate a Sites session against an identity owned by another user', async () => {
  const f = await fixture();
  try {
    const a = f.client(site('metadata-a')), b = f.client(site('metadata-b'));
    await a.call('/session'); await b.call('/session');
    const other = await f.db.prepare("SELECT id FROM auth_identities WHERE provider='sites' AND subject='metadata-b'").first();
    const mine = await f.db.prepare("SELECT id FROM auth_identities WHERE provider='sites' AND subject='metadata-a'").first();
    await f.db.prepare('UPDATE auth_session_identities SET identity_id=? WHERE identity_id=?').bind(other.id, mine.id).run();
    assert.equal((await a.call('/learning')).status, 401);
  } finally { f.close(); }
});
