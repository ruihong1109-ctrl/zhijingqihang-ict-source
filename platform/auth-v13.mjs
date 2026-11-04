import { fail, id, now, parse } from './storage.mjs';

export const PRIVACY_VERSION = '2026-10-11';
const COOKIE = 'platform_session';
const SESSION_SECONDS = 7 * 24 * 3600;
const RETURN_TO = encodeURIComponent('/platform.html#/learn');
const SIGN_IN = '/signin-with-chatgpt?return_to=' + RETURN_TO;
const SIGN_OUT = '/signout-with-chatgpt?return_to=' + RETURN_TO;
const encoder = new TextEncoder();
const DUMMY_HASH = 'pbkdf2-sha256$100000$00000000000000000000000000000000$0000000000000000000000000000000000000000000000000000000000000000';

function json(value, status = 200, headers = {}) {
  return new Response(JSON.stringify(value), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });
}
function keys(input, allowed) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).some(k => !allowed.includes(k))) fail(422, 'INVALID_FIELDS', '请求含有不允许的字段。');
}
function text(value, min, max, label) {
  if (typeof value !== 'string' || value.length < min || value.length > max || value.includes('\u0000')) fail(422, 'INVALID_INPUT', `${label}格式或长度无效。`);
  return value;
}
function email(value) {
  const mail = text(value, 1, 254, '邮箱').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) fail(422, 'INVALID_EMAIL', '请填写有效邮箱。');
  return mail;
}
const hex = bytes => Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
const unhex = value => new Uint8Array(value.match(/../g).map(pair => parseInt(pair, 16)));
const randomToken = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const digest = async value => hex(await crypto.subtle.digest('SHA-256', encoder.encode(value)));
function equal(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let delta = 0;
  for (let n = 0; n < a.length; n++) delta |= a.charCodeAt(n) ^ b.charCodeAt(n);
  return delta === 0;
}
async function derive(password, salt, iterations) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(salt), iterations }, key, 256));
}
async function hashPassword(password) {
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  return `pbkdf2-sha256$100000$${salt}$${await derive(password, salt, 100000)}`;
}
async function verifyPassword(password, encoded) {
  // Malformed records are authentication failures; still perform the dummy KDF.
  const match = typeof encoded === 'string' && /^pbkdf2-sha256\$(\d+)\$([a-f0-9]{32})\$([a-f0-9]{64})$/.exec(encoded);
  const valid = !!match && Number(match[1]) >= 100000 && Number(match[1]) <= 1000000;
  const parts = valid ? match.slice(1) : DUMMY_HASH.split('$').slice(1);
  const calculated = await derive(password, parts[1], Number(parts[0]));
  return valid && equal(calculated, parts[2]);
}
export function modeFor(env) {
  const mode = env.AUTH_MODE ?? 'local';
  if (!['local', 'sites'].includes(mode)) fail(503, 'INVALID_AUTH_MODE', '身份认证配置无效。');
  return mode;
}
export function authOptions(env) {
  const sites = modeFor(env) === 'sites';
  const capabilities = {
    emailPassword: true, emailVerification: false, emailRecovery: false, sms: false,
    wechat: false, qq: false, bindEmail: true, bindChatgpt: sites, accountMerge: false, unlinkIdentity: false,
  };
  return {
    emailPassword: true, sms: false, emailRecovery: false, chatgpt: sites,
    privacyVersion: PRIVACY_VERSION, capabilities,
    ...(sites ? { signInPath: SIGN_IN, signOutPath: SIGN_OUT } : {}),
  };
}
export function publicUser(row, env, trustedIdentity = null) {
  const list = value => new Set(String(value ?? '').split(/[\s,;]+/).filter(Boolean));
  let role = 'student';
  if (list(env.ADMIN_USER_IDS).has(row.id)) role = 'admin';
  else if (list(env.TEACHER_USER_IDS).has(row.id)) role = 'teacher';
  // Only the *current matching Sites authentication*, never stored/email-login
  // addresses or user-supplied profile fields, may use email-based staff grants.
  else if (env.AUTH_MODE === 'sites' && trustedIdentity?.email) {
    const mail = trustedIdentity.email;
    if (list(String(env.ADMIN_EMAILS ?? '').toLowerCase()).has(mail)) role = 'admin';
    else if (list(String(env.TEACHER_EMAILS ?? '').toLowerCase()).has(mail)) role = 'teacher';
  }
  return { id: row.id, email: row.email, name: row.name, role, profile: parse(row.profile_json) };
}
function siteIdentity(request, mode) {
  // The public wrapper must use Sites dispatch exclusively and prevent bypass.
  // The Node wrapper forces local and also strips all oai-authenticated-* headers.
  if (mode !== 'sites') return null;
  const subject = request.headers.get('oai-authenticated-user-id');
  if (!subject) return null;
  if (!/^[a-zA-Z0-9:_-]{1,200}$/.test(subject)) fail(401, 'INVALID_SITE_IDENTITY', '平台身份无效，请重新登录。');
  const rawEmail = request.headers.get('oai-authenticated-user-email');
  return { subject, email: rawEmail ? email(rawEmail) : null };
}
function cookie(request, token, clear = false) {
  return `${COOKIE}=${clear ? '' : token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${clear ? 0 : SESSION_SECONDS}${new URL(request.url).protocol === 'https:' ? '; Secure' : ''}`;
}
function sessionCookie(request) {
  const matches = (request.headers.get('cookie') ?? '').split(';').map(v => v.trim()).filter(v => v.startsWith(COOKIE + '='));
  const token = matches.length === 1 ? matches[0].slice(COOKIE.length + 1) : '';
  return /^[a-f0-9]{64}$/.test(token) ? token : null;
}
async function schemaReady(store) {
  try { return (await store.one('SELECT version FROM auth_v13_schema WHERE id=1'))?.version === 1; }
  catch (error) { if (/no such table: (?:main\.)?auth_v13_schema/i.test(error.message)) return false; throw error; }
}
function requireSchema(auth) {
  if (!auth.ready) fail(503, 'AUTH_MIGRATION_REQUIRED', '账号升级尚未完成，请稍后重试。');
}
function consent(input, { legacyLocal = false } = {}) {
  if (input.consent !== true && !(legacyLocal && input.consent === undefined)) fail(403, 'PRIVACY_CONSENT_REQUIRED', '请阅读并同意隐私说明。', { privacyVersion: PRIVACY_VERSION });
}
async function identityFor(store, provider, subject) {
  return store.one('SELECT * FROM auth_identities WHERE provider=? AND subject=?', provider, subject);
}
async function userIdentity(store, userId, provider) {
  return store.one('SELECT * FROM auth_identities WHERE user_id=? AND provider=?', userId, provider);
}

/** No DDL here. Legacy local mode remains usable before the explicit migration. */
export async function createAuthContext({ store, request, env }) {
  const mode = modeFor(env), ready = await schemaReady(store);
  let identity = null, identityError = null;
  try { identity = siteIdentity(request, mode); } catch (error) { identityError = error; }
  const auth = { mode, ready, identity, identityError, session: null, row: null, method: null, credential: null, trustedIdentity: null };
  const token = sessionCookie(request);
  if (!token) return auth;
  const session = await store.one('SELECT * FROM sessions WHERE token_hash=? AND expires_at>?', await digest(token), Date.now());
  if (!session) return auth;
  const row = await store.user(session.user_id);
  if (!row) return auth;
  let credential = null;
  if (ready) {
    credential = await store.one(`SELECT i.*,s.deployment_mode FROM auth_session_identities s
      LEFT JOIN auth_identities i ON i.id=s.identity_id WHERE s.token_hash=?`, session.token_hash);
    // A present-but-invalid mapping must never use the legacy fallback.
    if (credential && credential.user_id !== row.id) return auth;
  }
  if (session.auth_provider === 'email') {
    if (!credential || credential.provider !== 'email' || credential.deployment_mode !== mode) return auth;
    auth.method = 'email';
  } else if (session.auth_provider === 'local') {
    if (mode !== 'local' || row.auth_provider !== 'local') return auth;
    auth.method = 'email';
    credential = ready ? await userIdentity(store, row.id, 'email') : null;
  } else if (session.auth_provider === 'sites') {
    if (mode !== 'sites' || !identity) return auth;
    if (credential) {
      if (credential.provider !== 'sites' || credential.deployment_mode !== mode || credential.subject !== identity.subject) return auth;
    } else {
      // Existing v12 sessions remain valid after migration without issuing new cookies.
      if (row.auth_provider !== 'sites' || row.site_subject !== identity.subject) return auth;
      credential = ready ? await identityFor(store, 'sites', identity.subject) : null;
      if (ready && credential?.user_id !== row.id) return auth;
    }
    auth.method = 'chatgpt';
    auth.trustedIdentity = identity;
    // Preserve legacy Sites email refresh, but never overwrite the email anchor
    // of a local user that explicitly bound a ChatGPT identity.
    if (row.auth_provider === 'sites' && row.email !== identity.email) {
      await store.run('UPDATE users SET email=?,updated_at=? WHERE id=?', identity.email, now(), row.id);
      row.email = identity.email;
    }
  } else return auth;
  Object.assign(auth, { session, row, credential });
  return auth;
}
export function requireAuth(auth, request, env) {
  if (!auth.session || !auth.row) fail(401, 'AUTH_REQUIRED', '请先登录。', auth.mode === 'sites' ? { signInPath: SIGN_IN } : undefined);
  if (request.method !== 'GET' && !equal(request.headers.get('x-csrf-token'), auth.session.csrf_token)) fail(403, 'CSRF_INVALID', '请求验证失败，请刷新后重试。');
  return { row: auth.row, actor: publicUser(auth.row, env, auth.trustedIdentity), userId: auth.row.id };
}
function sessionData(auth, row, csrfToken, method, env) {
  const options = authOptions(env);
  return {
    user: row ? publicUser(row, env, method === 'chatgpt' ? auth.identity : null) : null,
    csrfToken, authMode: auth.mode, authMethod: method, privacyVersion: options.privacyVersion,
    capabilities: options.capabilities,
    ...(auth.mode === 'sites' ? { signInPath: SIGN_IN, signOutPath: SIGN_OUT } : {}),
  };
}
function consentStatement(store, userId, identityId, purpose, guard = '1', values = []) {
  return store.stmt(`INSERT INTO auth_consents(id,user_id,identity_id,privacy_version,purpose,accepted_at)
    SELECT ?,?,?,?,?,? WHERE ${guard}`, id(), userId, identityId, PRIVACY_VERSION, purpose, now(), ...values);
}
function auditStatement(store, userId, action, targetId, guard = '1', values = []) {
  return store.stmt(`INSERT INTO audit_log(id,actor_id,action,target_id,details_json,created_at)
    SELECT ?,?,?,?,'{}',? WHERE ${guard}`, id(), userId, action, targetId, now(), ...values);
}
async function issueSession({ store, request, env, auth }, row, method, credential, { allSessions = false, statements = [], boundIdentityId = null } = {}) {
  const token = randomToken(), csrfToken = randomToken(), tokenHash = await digest(token);
  const guard = boundIdentityId ? 'EXISTS(SELECT 1 FROM auth_identities WHERE id=? AND user_id=?)' : '1';
  const guardValues = boundIdentityId ? [boundIdentityId, row.id] : [];
  const provider = method === 'chatgpt' ? 'sites' : auth.ready ? 'email' : 'local';
  const batch = [...statements];
  if (allSessions) batch.push(store.stmt(`DELETE FROM sessions WHERE user_id=? AND ${guard}`, row.id, ...guardValues));
  else if (auth.session) batch.push(store.stmt(`DELETE FROM sessions WHERE token_hash=? AND ${guard}`, auth.session.token_hash, ...guardValues));
  batch.push(store.stmt(`INSERT INTO sessions(token_hash,user_id,csrf_token,auth_provider,expires_at,created_at)
    SELECT ?,?,?,?,?,? WHERE ${guard}`, tokenHash, row.id, csrfToken, provider, Date.now() + SESSION_SECONDS * 1000, now(), ...guardValues));
  if (auth.ready) batch.push(store.stmt(`INSERT INTO auth_session_identities(token_hash,identity_id,deployment_mode)
    SELECT ?,?,? WHERE ${guard}`, tokenHash, credential.id, auth.mode, ...guardValues));
  if (auth.ready) batch.push(auditStatement(store, row.id, 'auth.session.created', credential.id, guard, guardValues));
  const results = await store.db.batch(batch);
  if (boundIdentityId && !results[0].meta.changes) fail(401, 'AUTH_REQUIRED', '会话已更新，请重新登录。');
  return json(sessionData(auth, row, csrfToken, method, env), 200, { 'set-cookie': cookie(request, token) });
}
async function sitesUser(store, identity, ready) {
  const timestamp = now();
  if (!ready) {
    await store.run(`INSERT INTO users(id,auth_provider,site_subject,email,name,created_at,updated_at)
      VALUES(?,'sites',?,?,?,?,?) ON CONFLICT(site_subject) DO UPDATE SET email=excluded.email,updated_at=excluded.updated_at`, id(), identity.subject, identity.email, '同学', timestamp, timestamp);
    return { row: await store.one("SELECT * FROM users WHERE site_subject=? AND auth_provider='sites'", identity.subject), credential: null };
  }
  const existing = await identityFor(store, 'sites', identity.subject);
  if (existing) {
    const row = await store.user(existing.user_id);
    await store.run("UPDATE auth_identities SET label=?,updated_at=? WHERE id=?", identity.email ?? 'ChatGPT', timestamp, existing.id);
    if (row.auth_provider === 'sites') {
      await store.run('UPDATE users SET email=?,updated_at=? WHERE id=?', identity.email, timestamp, row.id);
      row.email = identity.email;
    }
    return { row, credential: existing };
  }
  const legacy = await store.one("SELECT * FROM users WHERE auth_provider='sites' AND site_subject=?", identity.subject);
  const userId = legacy?.id ?? id(), identityId = id();
  try {
    await store.db.batch([
      ...(!legacy ? [store.stmt("INSERT INTO users(id,auth_provider,site_subject,email,name,created_at,updated_at) VALUES(?,'sites',?,?,?,?,?)", userId, identity.subject, identity.email, '同学', timestamp, timestamp)] : []),
      store.stmt("INSERT INTO auth_identities(id,user_id,provider,subject,label,verified_at,created_at,updated_at) VALUES(?,?,'sites',?,?,?,?,?)", identityId, userId, identity.subject, identity.email ?? 'ChatGPT', timestamp, timestamp, timestamp),
    ]);
  } catch (error) {
    if (!/unique/i.test(error.message)) throw error;
    const raced = await identityFor(store, 'sites', identity.subject);
    if (!raced) throw error;
    return { row: await store.user(raced.user_id), credential: raced };
  }
  return { row: await store.user(userId), credential: await identityFor(store, 'sites', identity.subject) };
}

/** Atomic persisted reservations count successes, failures and invalid input alike. */
async function rateLimit(store, request, auth, action, target = '') {
  requireSchema(auth);
  const rawIP = auth.mode === 'sites' ? request.headers.get('cf-connecting-ip') : null;
  const ip = rawIP && /^[a-fA-F0-9:.]{3,45}$/.test(rawIP) ? rawIP : 'shared-unknown';
  const windows = action === 'register' ? [
    ['register-ip', ip, 20, 3600], ['register-global', 'all', 200, 3600],
  ] : action === 'login' ? [
    ['login-ip', ip, 60, 900], ['login-email', target, 10, 900], ['login-global', 'all', 500, 900],
  ] : [['bind-user', target, 10, 900]];
  const timestamp = Date.now(), hashes = await Promise.all(windows.map(([scope, key]) => digest(scope + ':' + key)));
  const reservations = windows.map(([scope, , limit, seconds], i) => store.stmt(`INSERT INTO auth_rate_limits(scope,key_hash,attempts,expires_at) VALUES(?,?,1,?)
    ON CONFLICT(scope,key_hash) DO UPDATE SET
      attempts=CASE WHEN expires_at<=? THEN 1 ELSE attempts+1 END,
      expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END
    WHERE expires_at<=? OR attempts<?`, scope, hashes[i], timestamp + seconds * 1000, timestamp, timestamp, timestamp, limit));
  const results = await store.db.batch(reservations);
  const blocked = results.findIndex(result => Number(result.meta.changes) !== 1);
  if (blocked !== -1) {
    const limit = await store.one('SELECT expires_at FROM auth_rate_limits WHERE scope=? AND key_hash=?', windows[blocked][0], hashes[blocked]);
    fail(429, 'AUTH_RATE_LIMIT', '操作过于频繁，请稍后重试。', { retryAfterSeconds: Math.max(1, Math.ceil((limit.expires_at - timestamp) / 1000)) });
  }
  // Bound per-request cleanup; counters contain hashed keys, no raw IP/password.
  await store.run('DELETE FROM auth_rate_limits WHERE rowid IN (SELECT rowid FROM auth_rate_limits WHERE expires_at<=? LIMIT 100)', timestamp);
}
async function passwordRoute(context, path, input) {
  const { store, request, env, auth } = context, registration = path === '/auth/register';
  // Same-origin is checked by the API for every mutation, including anonymous auth.
  // Existing signed-in sessions also require CSRF when switching accounts.
  if (auth.session) requireAuth(auth, request, env);
  if (auth.ready) await rateLimit(store, request, auth, registration ? 'register' : 'login', typeof input.email === 'string' ? input.email.trim().toLowerCase().slice(0, 254) : 'invalid');
  keys(input, registration ? ['email', 'password', 'name', 'consent'] : ['email', 'password']);
  if (registration) consent(input, { legacyLocal: auth.mode === 'local' });
  if (!auth.ready && auth.mode === 'sites') requireSchema(auth);
  const mail = email(input.email), password = text(input.password, 10, 128, '密码');
  let credential = auth.ready ? await identityFor(store, 'email', mail) : null;
  let row = auth.ready ? (credential ? await store.user(credential.user_id) : null) : await store.one("SELECT * FROM users WHERE auth_provider='local' AND email=?", mail);
  if (registration) {
    if (row) fail(409, 'ACCOUNT_EXISTS', '此邮箱已注册，请登录。');
    const name = text(input.name ?? '同学', 1, 80, '姓名').trim();
    if (!name) fail(422, 'INVALID_NAME', '请填写姓名。');
    const userId = id(), timestamp = now(), encoded = await hashPassword(password), identityId = id();
    try {
      await store.db.batch([
        store.stmt("INSERT INTO users(id,auth_provider,email,name,password_hash,created_at,updated_at) VALUES(?,'local',?,?,?,?,?)", userId, mail, name, encoded, timestamp, timestamp),
        ...(auth.ready ? [store.stmt("INSERT INTO auth_identities(id,user_id,provider,subject,label,password_hash,created_at,updated_at) VALUES(?,?,'email',?,?,?,?,?)", identityId, userId, mail, mail, encoded, timestamp, timestamp),
          ...(input.consent === true ? [consentStatement(store, userId, identityId, 'registration')] : []),
          auditStatement(store, userId, 'auth.register', identityId)] : []),
      ]);
    } catch (error) { if (/unique/i.test(error.message)) fail(409, 'ACCOUNT_EXISTS', '此邮箱已注册，请登录。'); throw error; }
    row = await store.user(userId);
    credential = auth.ready ? await identityFor(store, 'email', mail) : null;
  } else {
    const valid = await verifyPassword(password, credential?.password_hash ?? row?.password_hash ?? DUMMY_HASH);
    if (!row || !valid) fail(401, 'INVALID_CREDENTIALS', '邮箱或密码不正确。');
  }
  return issueSession(context, row, 'email', credential);
}
async function bindRoute(context, path, input) {
  const { store, request, env, auth } = context;
  const { row, userId } = requireAuth(auth, request, env);
  requireSchema(auth);
  await rateLimit(store, request, auth, 'bind', userId);
  const chatgpt = path === '/auth/bind/chatgpt';
  keys(input, chatgpt ? ['password', 'consent'] : ['email', 'password', 'currentPassword', 'consent']);
  consent(input);
  const password = text(input.password, 10, 128, '密码');
  let provider, subject, label, encoded = null, verifiedAt = null;
  if (chatgpt) {
    if (auth.mode !== 'sites') fail(503, 'AUTH_CHANNEL_UNAVAILABLE', '当前环境未开放 ChatGPT 绑定。');
    if (auth.identityError) throw auth.identityError;
    if (!auth.identity) fail(401, 'SITE_IDENTITY_REQUIRED', '请先通过 ChatGPT 登录验证要绑定的身份。', { signInPath: SIGN_IN });
    const emailIdentity = await userIdentity(store, userId, 'email');
    if (!emailIdentity || !await verifyPassword(password, emailIdentity.password_hash)) fail(401, 'INVALID_CREDENTIALS', '邮箱或密码不正确。');
    provider = 'sites'; subject = auth.identity.subject; label = auth.identity.email ?? 'ChatGPT'; verifiedAt = now();
  } else {
    provider = 'email'; subject = email(input.email); label = subject;
    if (auth.method === 'email') {
      const currentPassword = text(input.currentPassword ?? (auth.credential?.subject === subject ? password : undefined), 10, 128, '当前密码');
      if (!await verifyPassword(currentPassword, auth.credential?.password_hash)) fail(401, 'INVALID_CREDENTIALS', '邮箱或密码不正确。');
    }
  }
  const existing = await identityFor(store, provider, subject);
  if (existing?.provider === 'email' && !await verifyPassword(password, existing.password_hash)) fail(401, 'INVALID_CREDENTIALS', '邮箱或密码不正确。');
  if (existing && existing.user_id !== userId) fail(409, 'ACCOUNT_LINK_CONFLICT', '此身份已有独立账号，请保留双方档案并联系人工处理。');
  if (existing || await userIdentity(store, userId, provider)) fail(409, 'IDENTITY_ALREADY_BOUND', '账号已绑定此类身份。');
  if (provider === 'email') encoded = await hashPassword(password);
  const identityId = id(), timestamp = now();
  const sessionGuard = 'EXISTS(SELECT 1 FROM sessions WHERE token_hash=? AND user_id=? AND expires_at>?)';
  const boundGuard = 'EXISTS(SELECT 1 FROM auth_identities WHERE id=? AND user_id=?)';
  try {
    return await issueSession(context, row, auth.method, auth.credential, {
      allSessions: true, boundIdentityId: identityId,
      statements: [
        store.stmt(`INSERT INTO auth_identities(id,user_id,provider,subject,label,password_hash,verified_at,created_at,updated_at)
          SELECT ?,?,?,?,?,?,?,?,? WHERE ${sessionGuard}`, identityId, userId, provider, subject, label, encoded, verifiedAt, timestamp, timestamp, auth.session.token_hash, userId, Date.now()),
        consentStatement(store, userId, identityId, 'identity_binding', boundGuard, [identityId, userId]),
        auditStatement(store, userId, 'auth.identity.bound', identityId, boundGuard, [identityId, userId]),
      ],
    });
  } catch (error) { if (/unique/i.test(error.message)) fail(409, 'ACCOUNT_LINK_CONFLICT', '绑定状态已更新，请刷新后重试。'); throw error; }
}

export const AUTH_ROUTES = {
  '/auth/options': ['GET'], '/session': ['GET'], '/auth/register': ['POST'], '/auth/login': ['POST'], '/auth/logout': ['POST'],
  '/auth/identities': ['GET'], '/auth/bind/email': ['POST'], '/auth/bind/chatgpt': ['POST'],
  '/auth/sms': ['POST'], '/auth/recovery': ['POST'], '/auth/verify-email': ['POST'], '/auth/unbind': ['POST'],
};
export async function handleAuth(context, path, input) {
  const { store, request, env, auth } = context;
  if (path === '/session') {
    // A valid explicit email cookie always wins over automatic Sites headers.
    if (auth.session) return json(sessionData(auth, auth.row, auth.session.csrf_token, auth.method, env));
    if (auth.identityError) throw auth.identityError;
    if (auth.identity) {
      const { row, credential } = await sitesUser(store, auth.identity, auth.ready);
      return issueSession(context, row, 'chatgpt', credential);
    }
    return json(sessionData(auth, null, null, null, env));
  }
  if (path === '/auth/register' || path === '/auth/login') return passwordRoute(context, path, input);
  if (['/auth/sms', '/auth/recovery', '/auth/verify-email'].includes(path)) fail(503, 'AUTH_CHANNEL_UNAVAILABLE', '此登录或找回渠道暂未开放，请使用邮箱密码或已绑定的 ChatGPT 身份。');
  if (path === '/auth/bind/email' || path === '/auth/bind/chatgpt') return bindRoute(context, path, input);
  const { row, userId } = requireAuth(auth, request, env);
  if (path === '/auth/logout') {
    await store.run('DELETE FROM sessions WHERE token_hash=?', auth.session.token_hash);
    return json(sessionData(auth, null, null, null, env), 200, { 'set-cookie': cookie(request, '', true) });
  }
  if (path === '/auth/unbind') fail(503, 'AUTH_CHANNEL_UNAVAILABLE', '身份解绑暂未开放。');
  if (path === '/auth/identities') {
    requireSchema(auth);
    const identities = (await store.all('SELECT provider,label,verified_at,created_at FROM auth_identities WHERE user_id=? ORDER BY provider', userId)).map(i => ({
      type: i.provider === 'sites' ? 'chatgpt' : 'email', label: i.label,
      verified: i.provider === 'sites' && !!i.verified_at, createdAt: i.created_at,
    }));
    return json({ identities, capabilities: authOptions(env).capabilities, privacyVersion: PRIVACY_VERSION });
  }
  return null;
}
