import assert from 'node:assert/strict';
import test from 'node:test';

let createPlatformProxy;
try {
  ({ createPlatformProxy } = await import('../netlify/functions/platform-api.mjs'));
} catch {
  // Keep a missing adapter as an assertion failure in the RED phase.
}

const site = 'https://netlify.example';
const upstream = 'https://first-shift-academy.ruihong1109.chatgpt.site';

function createProxy(fetchImpl) {
  assert.equal(typeof createPlatformProxy, 'function', 'adapter must export createPlatformProxy');
  return createPlatformProxy({ fetchImpl });
}

function jsonResponse(value, init = {}) {
  const headers = new Headers(init.headers);
  if (!headers.has('content-type')) headers.set('content-type', 'application/json; charset=utf-8');
  return new Response(JSON.stringify(value), { ...init, headers });
}

function assertPrivateNoStore(response) {
  assert.match(response.headers.get('cache-control') || '', /private/);
  assert.match(response.headers.get('cache-control') || '', /no-store/);
  assert.equal(response.headers.get('netlify-cdn-cache-control'), 'no-store');
}

test('rejects missing, mismatched, or malformed mutation Origins before contacting upstream', async () => {
  for (const origin of [
    undefined,
    'https://attacker.example',
    'null',
    site + '/api/platform/profile',
    site + '/',
    'https://user@netlify.example',
  ]) {
    let called = false;
    const handler = createProxy(async () => {
      called = true;
      return jsonResponse({ ok: true });
    });
    const headers = new Headers({ 'content-type': 'application/json' });
    if (origin) headers.set('origin', origin);
    const response = await handler(new Request(site + '/api/platform/profile', {
      method: 'POST', headers, body: '{}',
    }));

    assert.equal(response.status, 403);
    assert.equal(called, false);
    assertPrivateNoStore(response);
  }
});

test('rejects cross-site fetch metadata for safe and mutation requests', async () => {
  for (const method of ['GET', 'POST']) {
    let called = false;
    const handler = createProxy(async () => {
      called = true;
      return jsonResponse({ ok: true });
    });
    const headers = new Headers({ 'sec-fetch-site': 'cross-site' });
    if (method === 'POST') {
      headers.set('origin', site);
      headers.set('content-type', 'application/json');
    }
    const response = await handler(new Request(site + '/api/platform/session', {
      method, headers, ...(method === 'POST' ? { body: '{}' } : {}),
    }));

    assert.equal(response.status, 403);
    assert.equal(called, false);
  }
});

test('forwards only the fixed upstream path and the required cookie and CSRF headers', async () => {
  let forwarded;
  const handler = createProxy(async request => {
    forwarded = request;
    return jsonResponse({ ok: true });
  });
  const response = await handler(new Request(
    site + '/api/platform/profile?target=https%3A%2F%2Fevil.example%2Fsteal',
    {
      method: 'POST',
      headers: {
        origin: site,
        'sec-fetch-site': 'same-origin',
        'content-type': 'application/json',
        accept: 'application/json',
        cookie: 'platform_session=session-token; tracking_id=drop-me; __Host-other=drop-me-too',
        'x-csrf-token': 'csrf-token',
        authorization: 'Bearer platform-secret',
        'proxy-authorization': 'Basic platform-secret',
        'x-platform-auth': 'platform-secret',
        'platform-auth': 'platform-secret',
        'oai-authenticated-user-id': 'spoofed-user',
        'oai-authenticated-user-email': 'spoofed@example.com',
        'oai-authenticated-arbitrary': 'spoofed-value',
        'x-upstream-url': 'https://evil.example',
        'x-arbitrary': 'drop-me',
        host: 'evil.example',
      },
      body: '{"name":"A Learner"}',
    },
  ));

  assert.equal(response.status, 200);
  assert.equal(forwarded.url,
    upstream + '/api/platform/profile?target=https%3A%2F%2Fevil.example%2Fsteal');
  assert.equal(forwarded.method, 'POST');
  assert.equal(forwarded.redirect, 'manual');
  assert.equal(forwarded.headers.get('origin'), upstream);
  assert.equal(forwarded.headers.get('cookie'), 'platform_session=session-token');
  assert.equal(forwarded.headers.get('x-csrf-token'), 'csrf-token');
  assert.equal(forwarded.headers.get('content-type'), 'application/json');
  assert.equal(forwarded.headers.get('accept'), 'application/json');
  assert.equal(await forwarded.text(), '{"name":"A Learner"}');
  for (const name of [
    'authorization', 'proxy-authorization', 'x-platform-auth', 'platform-auth',
    'oai-authenticated-user-id', 'oai-authenticated-user-email',
    'oai-authenticated-arbitrary',
    'x-upstream-url', 'x-arbitrary', 'host', 'sec-fetch-site',
  ]) {
    assert.equal(forwarded.headers.has(name), false, name + ' must not reach the upstream');
  }
  assert.equal(new URL(forwarded.url).origin, upstream, 'caller input cannot choose an upstream host');
});

test('does not forward unrelated cookies when the platform session cookie is absent', async () => {
  let forwarded;
  const handler = createProxy(async request => {
    forwarded = request;
    return jsonResponse({ user: null });
  });
  const response = await handler(new Request(site + '/api/platform/session', {
    headers: { cookie: 'analytics=tracking-value; __Host-netlify-session=unrelated-value' },
  }));

  assert.equal(response.status, 200);
  assert.equal(forwarded.headers.has('cookie'), false);
});

test('rejects duplicate platform session cookies as ambiguous', async () => {
  let called = false;
  const handler = createProxy(async () => {
    called = true;
    return jsonResponse({ ok: true });
  });
  const response = await handler(new Request(site + '/api/platform/session', {
    headers: { cookie: 'platform_session=first; platform_session=second' },
  }));
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.error.code, 'COOKIE_AMBIGUOUS');
  assert.equal(called, false);
  assertPrivateNoStore(response);
});

test('does not follow upstream redirects or expose their Location header', async () => {
  let fetchCount = 0;
  let redirectMode;
  const handler = createProxy(async request => {
    fetchCount += 1;
    redirectMode = request.redirect;
    return new Response(null, {
      status: 302,
      headers: { location: 'https://first-shift-academy.ruihong1109.chatgpt.site/signin-with-chatgpt' },
    });
  });
  const response = await handler(new Request(site + '/api/platform/session'));
  const body = await response.json();

  assert.equal(fetchCount, 1);
  assert.equal(redirectMode, 'manual');
  assert.equal(response.status, 502);
  assert.equal(response.headers.has('location'), false);
  assert.equal(body.error.code, 'UPSTREAM_REDIRECT');
  assertPrivateNoStore(response);
});

test('turns an HTML access-block page into a clear non-cacheable JSON 502', async () => {
  const handler = createProxy(async () => new Response(
    '<!doctype html><title>Checking your browser</title>',
    { status: 403, headers: { 'content-type': 'text/html; charset=utf-8' } },
  ));
  const response = await handler(new Request(site + '/api/platform/status'));
  const body = await response.json();

  assert.equal(response.status, 502);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  assert.equal(body.error.code, 'UPSTREAM_BLOCKED');
  assert.match(body.error.message, /HTML|拦截/);
  assertPrivateNoStore(response);
});

test('preserves upstream cookies and CSRF headers while overriding public cache policy', async () => {
  const headers = new Headers({
    'content-type': 'application/json',
    'cache-control': 'public, max-age=3600',
    'x-csrf-token': 'response-csrf',
  });
  headers.append('set-cookie', 'platform_session=one; Path=/; HttpOnly; Secure; SameSite=Lax');
  headers.append('set-cookie', 'preference=two; Path=/; Secure; SameSite=Lax');
  const handler = createProxy(async () => jsonResponse({ user: null }, { headers }));
  const response = await handler(new Request(site + '/api/platform/session'));
  const setCookies = response.headers.getSetCookie
    ? response.headers.getSetCookie()
    : [response.headers.get('set-cookie')];

  assert.equal(response.status, 200);
  assert.deepEqual(setCookies, [
    'platform_session=one; Path=/; HttpOnly; Secure; SameSite=Lax',
    'preference=two; Path=/; Secure; SameSite=Lax',
  ]);
  assert.equal(response.headers.get('x-csrf-token'), 'response-csrf');
  assertPrivateNoStore(response);
});

test('disables Sites-only ChatGPT login capabilities without disabling email login', async () => {
  const fixtures = [
    {
      path: '/auth/options',
      value: {
        emailPassword: true, chatgpt: true,
        signInPath: '/signin-with-chatgpt', signOutPath: '/signout-with-chatgpt',
        capabilities: { emailPassword: true, bindEmail: true, bindChatgpt: true },
      },
      read: body => body,
    },
    {
      path: '/status',
      value: {
        version: 'v16', authMode: 'sites',
        authOptions: {
          emailPassword: true, chatgpt: true,
          signInPath: '/signin-with-chatgpt', signOutPath: '/signout-with-chatgpt',
          capabilities: { emailPassword: true, bindChatgpt: true },
        },
      },
      read: body => body.authOptions,
    },
    {
      path: '/session',
      value: {
        user: null, authMode: 'sites', authMethod: null,
        signInPath: '/signin-with-chatgpt', signOutPath: '/signout-with-chatgpt',
        capabilities: { emailPassword: true, bindEmail: true, bindChatgpt: true },
      },
      read: body => body,
    },
    {
      path: '/auth/identities',
      value: { identities: [], capabilities: { emailPassword: true, bindChatgpt: true } },
      read: body => body,
    },
  ];

  for (const fixture of fixtures) {
    const handler = createProxy(async () => jsonResponse(fixture.value));
    const response = await handler(new Request(site + '/api/platform' + fixture.path));
    const body = await response.json();
    const auth = fixture.read(body);

    assert.equal(response.status, 200, fixture.path);
    assert.equal(auth.emailPassword ?? auth.capabilities?.emailPassword, true, fixture.path + ' emailPassword');
    assert.equal(auth.chatgpt ?? false, false, fixture.path + ' chatgpt');
    assert.equal(auth.capabilities.bindEmail ?? true, true, fixture.path + ' bindEmail');
    assert.equal(auth.capabilities.bindChatgpt ?? false, false, fixture.path + ' bindChatgpt');
    assert.equal('signInPath' in auth, false, fixture.path + ' signInPath');
    assert.equal('signOutPath' in auth, false, fixture.path + ' signOutPath');
  }
});

test('blocks ChatGPT binding at the proxy while allowing email login through', async () => {
  const calls = [];
  const handler = createProxy(async request => {
    calls.push(request);
    return jsonResponse({ user: { email: 'learner@example.com' } });
  });

  const binding = await handler(new Request(site + '/api/platform/auth/bind/chatgpt', {
    method: 'POST',
    headers: {
      origin: site,
      'content-type': 'application/json',
      'x-csrf-token': 'csrf-token',
      cookie: 'platform_session=session-token',
    },
    body: '{"password":"example-password","consent":true}',
  }));
  const bindingBody = await binding.json();

  assert.equal(binding.status, 501);
  assert.equal(bindingBody.error.code, 'CHATGPT_AUTH_UNAVAILABLE');
  assert.equal(calls.length, 0);

  const emailLogin = await handler(new Request(site + '/api/platform/auth/login', {
    method: 'POST',
    headers: { origin: site, 'content-type': 'application/json' },
    body: '{"email":"learner@example.com","password":"example-password"}',
  }));

  assert.equal(emailLogin.status, 200);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, upstream + '/api/platform/auth/login');
  assert.equal(calls[0].headers.get('origin'), upstream);
});

test('returns a generic non-cacheable JSON 502 when the fixed origin cannot be reached', async () => {
  const handler = createProxy(async () => { throw new Error('private network details'); });
  const response = await handler(new Request(site + '/api/platform/status'));
  const body = await response.json();

  assert.equal(response.status, 502);
  assert.equal(body.error.code, 'UPSTREAM_UNAVAILABLE');
  assert.doesNotMatch(JSON.stringify(body), /private network details/);
  assertPrivateNoStore(response);
});

test('refuses paths outside the platform API namespace', async () => {
  let called = false;
  const handler = createProxy(async () => {
    called = true;
    return jsonResponse({ ok: true });
  });
  const response = await handler(new Request(site + '/.netlify/functions/platform-api?target=https://evil.example'));

  assert.equal(response.status, 404);
  assert.equal(called, false);
  assertPrivateNoStore(response);
});
