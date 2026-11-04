import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import {readFile} from 'node:fs/promises';
import { openLocalDatabase } from '../platform/local-db.mjs';

const moduleUrl = new URL('../platform/news-scheduler-mcp.mjs', import.meta.url);
let handleNewsSchedulerMcp;
try {
  ({ handleNewsSchedulerMcp } = await import(moduleUrl));
} catch (error) {
  if (error.code !== 'ERR_MODULE_NOT_FOUND' || error.url !== moduleUrl.href) throw error;
}
test('exports the scheduler MCP Request to Response boundary', () => {
  assert.equal(typeof handleNewsSchedulerMcp, 'function');
});
const behavior = (name, fn) => test(name, { skip: !handleNewsSchedulerMcp }, fn);
const owner = 'site:owner_A';
const env = { AUTH_MODE: 'sites', NEWS_SCHEDULER_OWNER_IDS: owner };
const identity = { 'oai-authenticated-user-id': owner };
const rpc = (method, params, id = 7) => ({ jsonrpc: '2.0', id, method, ...(params === undefined ? {} : { params }) });
const tool = (name = 'news_scheduler_tick', args = {}) => rpc('tools/call', { name, arguments: args });

function request(payload, headers = identity, options = {}) {
  const method = options.method ?? 'POST';
  return new Request(options.url ?? 'https://scheduler.example/mcp', {
    method,
    headers: { 'content-type': 'application/json', ...headers },
    ...(method === 'GET' || method === 'HEAD' ? {} : { body: options.raw ?? JSON.stringify(payload) }),
  });
}
async function invoke(payload, options = {}) {
  const response = await handleNewsSchedulerMcp(
    request(payload, options.headers ?? identity, options), options.env ?? env, options.dependencies,
  );
  const text = await response.text();
  return { response, body: text ? JSON.parse(text) : null, text };
}
function errorIs(result, status, code, id = 7) {
  assert.equal(result.response.status, status);
  assert.equal(result.body.jsonrpc, '2.0');
  assert.equal(result.body.id, id);
  assert.equal(result.body.error.code, code);
  assert.equal(Object.hasOwn(result.body, 'result'), false);
  assert.equal(Object.hasOwn(result.body.error, 'data'), false);
}
function dataOf(result) {
  assert.equal(result.response.status, 200);
  assert.equal(result.body.result.isError, false);
  const content = result.body.result.content;
  assert.equal(content.length, 1);
  assert.equal(content[0].type, 'text');
  const data = JSON.parse(content[0].text);
  assert.deepEqual(data, result.body.result.structuredContent);
  assert.equal(new Date(data.serverTime).toISOString(), data.serverTime);
  return data;
}
function mustNotRun() {
  let calls = 0;
  return {
    dependencies: { runNewsScheduler: async () => { calls++; throw new Error('unexpected scheduler execution'); } },
    assertUnused() { assert.equal(calls, 0); },
  };
}

behavior('discovery and listing work without identity, configuration or business access', async () => {
  const forbidden = mustNotRun();
  const noBusinessEnv = { get DB() { assert.fail('metadata touched the database'); } };
  const discovery = await invoke(rpc('server/discover'), { headers: {}, env: noBusinessEnv, ...forbidden });
  assert.equal(discovery.response.status, 200);
  assert.deepEqual(discovery.body.result.supportedVersions, ['2026-07-28']);
  assert.deepEqual(discovery.body.result.capabilities, { tools: {} });
  const listing = await invoke(rpc('tools/list', {}), { headers: {}, env: noBusinessEnv, ...forbidden });
  assert.equal(listing.response.status, 200);
  assert.deepEqual(listing.body.result.tools.map(item => item.name).sort(), [
    'news_scheduler_identity', 'news_scheduler_status', 'news_scheduler_tick',
  ]);
  for (const item of listing.body.result.tools) {
    assert.equal(item.inputSchema.type, 'object');
    assert.equal(item.inputSchema.additionalProperties, false);
  }
  assert.equal(listing.body.result.tools.find(item => item.name === 'news_scheduler_tick').inputSchema.properties.limit.maximum, 5);
  forbidden.assertUnused();
});

for (const name of ['news_scheduler_tick', 'news_scheduler_status']) {
  behavior(`${name} rejects anonymous, email-only, ordinary and near-match identities before business access`, async () => {
    const forbidden = mustNotRun();
    const protectedEnv = { ...env, get DB() { assert.fail('unauthorized database access'); } };
    const cases = [
      [{}, 401, -32001],
      [{ 'oai-authenticated-user-email': 'owner@example.test' }, 401, -32001],
      [{ 'oai-authenticated-user-id': 'student', 'oai-authenticated-user-email': 'owner@example.test' }, 403, -32003],
      [{ 'oai-authenticated-user-id': owner.toUpperCase() }, 403, -32003],
      [{ 'oai-authenticated-user-id': `${owner}_extra` }, 403, -32003],
      [{ 'oai-authenticated-user-id': 'owner_A' }, 403, -32003],
      [{ 'oai-authenticated-user-id': `${owner},student` }, 401, -32001],
    ];
    for (const [headers, status, code] of cases) {
      errorIs(await invoke(tool(name), { headers, env: protectedEnv, ...forbidden }), status, code);
    }
    forbidden.assertUnused();
  });
  behavior(`${name} denies unconfigured or malformed owner lists and never falls back to staff or email`, async () => {
    const forbidden = mustNotRun();
    for (const owners of [undefined, '', '  ', '*', 'owner@example.test', [owner], `${owner},*`, `${owner},`]) {
      const unconfigured = { AUTH_MODE: 'sites', NEWS_SCHEDULER_OWNER_IDS: owners, ADMIN_USER_IDS: owner, ADMIN_EMAILS: 'owner@example.test' };
      errorIs(await invoke(tool(name), { env: unconfigured, ...forbidden }), 503, -32002);
    }
    forbidden.assertUnused();
  });
}

for (const name of ['news_scheduler_tick', 'news_scheduler_status', 'news_scheduler_identity']) {
  behavior(`${name} requires exactly AUTH_MODE sites even when identity headers are present`, async () => {
    const forbidden = mustNotRun();
    for (const mode of [undefined, 'local', 'disabled', 'Sites', 'sites ']) {
      errorIs(await invoke(tool(name), { env: { ...env, AUTH_MODE: mode }, ...forbidden }), 503, -32002);
    }
    forbidden.assertUnused();
  });
}

behavior('identity returns only the authenticated caller subject without DB access or owner registration', async () => {
  const forbidden = mustNotRun();
  const noOwners = Object.freeze({ AUTH_MODE: 'sites', get DB() { assert.fail('identity touched database'); } });
  for (const subject of [owner, 'site:ordinary_student']) {
    const result = await invoke(tool('news_scheduler_identity'), {
      env: noOwners,
      headers: { 'oai-authenticated-user-id': subject, 'oai-authenticated-user-email': 'private@example.test' },
      ...forbidden,
    });
    assert.equal(result.response.status, 200);
    assert.deepEqual(result.body.result.structuredContent, { subject });
    assert.deepEqual(JSON.parse(result.body.result.content[0].text), { subject });
    assert.equal(result.body.result.isError, false);
    assert.ok(!result.text.includes('private@example.test'));
    errorIs(await invoke(tool(), { env: noOwners, headers: { 'oai-authenticated-user-id': subject }, ...forbidden }), 503, -32002);
  }
  errorIs(await invoke(tool(), { headers: { 'oai-authenticated-user-id': 'site:ordinary_student' }, ...forbidden }), 403, -32003);
  forbidden.assertUnused();
});
behavior('identity rejects anonymous and malformed subjects', async () => {
  for (const headers of [{}, { 'oai-authenticated-user-email': 'private@example.test' },
    { 'oai-authenticated-user-id': 'bad/subject' }, { 'oai-authenticated-user-id': 'x'.repeat(201) }]) {
    errorIs(await invoke(tool('news_scheduler_identity'), { headers }), 401, -32001);
  }
});

behavior('only POST is accepted, including through the hosting route', async () => {
  const forbidden = mustNotRun();
  for (const method of ['GET', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD']) {
    const result = await invoke(tool(), { method, ...forbidden });
    errorIs(result, 405, -32600, null);
    assert.equal(result.response.headers.get('allow'), 'POST');
  }
  forbidden.assertUnused();
});

behavior('malformed JSON, invalid envelopes and unsupported batches produce bounded RPC errors', async () => {
  errorIs(await invoke(null, { raw: '{broken private request' }), 400, -32700, null);
  for (const payload of [null, true, [], [tool()], { id: 7, method: 'tools/call' },
    { ...tool(), jsonrpc: '1.0' }, { ...tool(), method: 42 }, { ...tool(), id: {} },
    { ...tool(), id: 'x'.repeat(129) }, { ...tool(), id: 1.5 }, { ...tool(), id: 1e100 }]) {
    errorIs(await invoke(payload), 400, -32600, null);
  }
  errorIs(await invoke({ ...tool(), userId: 'victim' }), 400, -32600, null);
});
behavior('only the declared methods and tool names are callable', async () => {
  const forbidden = mustNotRun();
  for (const method of ['sql/run', 'runNewsScheduler', 'initialize', 'private tool content']) {
    errorIs(await invoke(rpc(method, {}), forbidden), 200, -32601);
  }
  for (const name of ['sql', 'run_shell', '../news-scheduler.mjs', 'private tool content']) {
    const result = await invoke(tool(name), forbidden);
    errorIs(result, 200, -32602);
    assert.ok(!result.text.includes(name));
  }
  forbidden.assertUnused();
});

behavior('caller parameters cannot select identity, time, model, environment, SQL or extra tool fields', async () => {
  const forbidden = mustNotRun();
  for (const args of [null, [], 'content', { userId: 'victim' }, { user_id: 'victim' },
    { now: '2099-01-01T00:00:00Z' }, { model: 'external' }, { env: { AUTH_MODE: 'sites' } },
    { sql: 'DROP TABLE users' }, { limit: 1, extra: true }, JSON.parse('{"__proto__":{"owner":true}}')]) {
    errorIs(await invoke(tool('news_scheduler_tick', args), forbidden), 200, -32602);
  }
  for (const name of ['news_scheduler_status', 'news_scheduler_identity']) {
    for (const args of [{ limit: 1 }, { userId: owner }, null, []]) {
      errorIs(await invoke(tool(name, args), forbidden), 200, -32602);
    }
  }
  for (const params of [null, [], { name: 'news_scheduler_tick', userId: owner },
    { name: 'news_scheduler_tick', arguments: {}, now: '2099' }]) {
    errorIs(await invoke(rpc('tools/call', params), forbidden), 200, -32602);
  }
  for (const method of ['server/discover', 'tools/list']) {
    errorIs(await invoke(rpc(method, { env: {} }), forbidden), 200, -32602);
    errorIs(await invoke(rpc(method, []), forbidden), 200, -32602);
  }
  forbidden.assertUnused();
});
behavior('limit must be an integer from one to five before any scheduler is loaded', async () => {
  const forbidden = mustNotRun();
  for (const limit of [0, -1, 6, 1000000, 1.1, '5', true, null]) {
    errorIs(await invoke(tool('news_scheduler_tick', { limit }), forbidden), 200, -32602);
  }
  forbidden.assertUnused();
});

behavior('oversized bodies are rejected even without or with a dishonest Content-Length', async () => {
  const forbidden = mustNotRun();
  for (const length of [undefined, '1', '9000']) {
    const result = await invoke(tool(), {
      raw: 'x'.repeat(9000), headers: { ...identity, ...(length ? { 'content-length': length } : {}) }, ...forbidden,
    });
    errorIs(result, 413, -32000, null);
  }
  let cancelled = false;
  const body = new ReadableStream({
    start(controller) { controller.enqueue(new TextEncoder().encode('字'.repeat(3000))); },
    cancel() { cancelled = true; },
  });
  const streamed = new Request('https://scheduler.example/mcp', {
    method: 'POST', headers: { ...identity, 'content-type': 'application/json' }, body, duplex: 'half',
  });
  const response = await handleNewsSchedulerMcp(streamed, env, forbidden.dependencies);
  errorIs({ response, body: await response.json() }, 413, -32000, null);
  assert.equal(cancelled, true);
  forbidden.assertUnused();
});
behavior('non-JSON or compressed request bodies are rejected before business execution', async () => {
  const forbidden = mustNotRun();
  for (const headers of [{ ...identity, 'content-type': 'text/plain' }, { ...identity, 'content-encoding': 'gzip' }]) {
    errorIs(await invoke(tool(), { headers, ...forbidden }), 415, -32600, null);
  }
  forbidden.assertUnused();
});
behavior('body stream failures do not leak the original error', async () => {
  const body = new ReadableStream({ start(controller) { controller.error(new Error('private stream failure')); } });
  const response = await handleNewsSchedulerMcp(new Request('https://scheduler.example/mcp', {
    method: 'POST', headers: { ...identity, 'content-type': 'application/json' }, body, duplex: 'half',
  }), env);
  const text = await response.text();
  errorIs({ response, body: JSON.parse(text) }, 400, -32700, null);
  assert.ok(!text.includes('private stream failure'));
});
behavior('stream cancellation failure still reports the body limit without leaking stream details', async () => {
  const body = new ReadableStream({
    start(controller) { controller.enqueue(new Uint8Array(8193)); },
    cancel() { throw new Error('private cancellation error'); },
  });
  const response = await handleNewsSchedulerMcp(new Request('https://scheduler.example/mcp', {
    method: 'POST', headers: { ...identity, 'content-type': 'application/json' }, body, duplex: 'half',
  }), env);
  const text = await response.text();
  errorIs({ response, body: JSON.parse(text) }, 413, -32000, null);
  assert.ok(!text.includes('private cancellation error'));
});

behavior('owner execution uses the server Date, original env, bounded limit and only projected counts', async () => {
  for (const [args, expectedLimit] of [[{}, 5], [{ limit: 1 }, 1], [{ limit: 5 }, 5]]) {
    const before = Date.now();
    let received;
    const runtimeEnv = { ...env, NEWS_SCHEDULER_OWNER_IDS: `another_owner, ${owner}` };
    const result = await invoke(tool('news_scheduler_tick', args), {
      env: runtimeEnv,
      dependencies: { runNewsScheduler: async (input) => {
        received = input;
        return { claimed: 1, completed: 1, failed: 0, skipped: 0,
          brief: 'private learner brief', token: 'private runtime secret', userId: owner };
      } },
    });
    const after = Date.now();
    assert.ok(received.now instanceof Date);
    assert.ok(received.now.getTime() >= before && received.now.getTime() <= after);
    assert.equal(received.limit, expectedLimit);
    assert.equal(received.env, runtimeEnv);
    assert.deepEqual(Object.keys(received).sort(), ['env', 'limit', 'now']);
    const data = dataOf(result);
    assert.deepEqual(data, { claimed: 1, completed: 1, failed: 0, skipped: 0, serverTime: received.now.toISOString() });
    for (const secret of ['private learner brief', 'private runtime secret', owner]) assert.ok(!result.text.includes(secret));
    assert.match(result.response.headers.get('cache-control'), /no-store/);
    assert.equal(result.response.headers.get('access-control-allow-origin'), null);
  }
});
behavior('tool call arguments may be omitted and RPC ids are preserved', async () => {
  for (const id of [null, 0, 'scan-1']) {
    const result = await invoke(rpc('tools/call', { name: 'news_scheduler_tick' }, id), {
      dependencies: { runNewsScheduler: async ({ limit }) => {
        assert.equal(limit, 5);
        return { claimed: 0, completed: 0, failed: 0, skipped: 0 };
      } },
    });
    assert.equal(result.body.id, id);
    assert.equal(dataOf(result).claimed, 0);
  }
});
behavior('notifications never execute an unacknowledged scan and have no JSON-RPC reply', async () => {
  const forbidden = mustNotRun();
  for (const method of ['server/discover', 'tools/list', 'tools/call', 'unknown']) {
    const payload = { jsonrpc: '2.0', method, params: { name: 'news_scheduler_tick', arguments: {} } };
    const result = await invoke(payload, forbidden);
    assert.equal(result.response.status, 204);
    assert.equal(result.text, '');
  }
  forbidden.assertUnused();
});
behavior('scheduler exceptions and invalid scheduler results are MCP failures without leaking content', async () => {
  const invalidResults = [null, {}, { claimed: 6, completed: 6, failed: 0, skipped: 0 },
    { claimed: 1, completed: 0, failed: 0, skipped: 0 },
    { claimed: 1, completed: 'private learner brief', failed: 0, skipped: 0 }];
  const implementations = [async () => { throw new Error('private runtime secret; SELECT user_id; private learner brief'); },
    ...invalidResults.map(value => async () => value)];
  for (const runNewsScheduler of implementations) {
    const result = await invoke(tool(), { dependencies: { runNewsScheduler } });
    assert.equal(result.response.status, 200);
    assert.equal(result.body.result.isError, true);
    assert.equal(JSON.parse(result.body.result.content[0].text).code, 'SCHEDULER_FAILED');
    assert.ok(!result.text.includes('private'));
    assert.ok(!result.text.includes('SELECT'));
  }
});
behavior('the default scheduler import fails safely until the case module and storage are integrated', async () => {
  // No DB binding: this cannot execute a model even after the real module is integrated.
  const result = await invoke(tool());
  assert.equal(result.response.status, 200);
  assert.equal(result.body.result.isError, true);
  assert.equal(JSON.parse(result.body.result.content[0].text).code, 'SCHEDULER_FAILED');
  assert.ok(!result.text.includes('ERR_MODULE_NOT_FOUND'));
  assert.ok(!result.text.includes('news-scheduler.mjs'));
});

behavior('status aggregates scheduled runs with actual SQL without returning or changing learner rows', async () => {
  const db = await openLocalDatabase(':memory:', { migrate: false });
  try {
    // These columns mirror news-schema.sql; training DDL has separate training tables.
    await db.exec(`CREATE TABLE news_runs (
      id TEXT PRIMARY KEY, task_id TEXT NOT NULL, user_id TEXT NOT NULL,
      trigger TEXT NOT NULL CHECK(trigger IN ('manual','scheduled')),
      occurrence_at TEXT NOT NULL, status TEXT NOT NULL, task_revision INTEGER NOT NULL,
      started_at TEXT NOT NULL, finished_at TEXT, error_json TEXT, trace_json TEXT NOT NULL DEFAULT '[]', brief_id TEXT,
      UNIQUE(task_id,trigger,occurrence_at)
    );`);
    const fixtures = [['scheduled', 'running'], ['scheduled', 'succeeded'], ['scheduled', 'succeeded'],
      ['scheduled', 'failed'], ['scheduled', 'skipped'], ['scheduled', 'cancelled'], ['manual', 'succeeded']];
    for (const [index, [trigger, status]] of fixtures.entries()) {
      await db.prepare(`INSERT INTO news_runs(id,task_id,user_id,trigger,occurrence_at,status,task_revision,started_at,error_json)
        VALUES(?,?,?,?,?,?,0,?,?)`).bind(`run-${index}`, `task-${index}`, 'private learner', trigger,
        '2026-10-14T00:00:00.000Z', status, '2026-10-14T00:00:01.000Z', 'private error content').run();
    }
    const before = await db.prepare('SELECT * FROM news_runs ORDER BY id').all();
    const forbidden = mustNotRun();
    const result = await invoke(tool('news_scheduler_status'), { env: { ...env, DB: db }, ...forbidden });
    const data = dataOf(result);
    assert.deepEqual(data.runs, { total: 6, running: 1, succeeded: 2, failed: 1, skipped: 1, cancelled: 1 });
    assert.deepEqual(Object.keys(data).sort(), ['runs', 'serverTime']);
    assert.ok(!result.text.includes('private'));
    assert.deepEqual((await db.prepare('SELECT * FROM news_runs ORDER BY id').all()).results, before.results);
    await db.exec('DELETE FROM news_runs');
    const empty = dataOf(await invoke(tool('news_scheduler_status'), { env: { ...env, DB: db }, ...forbidden }));
    assert.deepEqual(empty.runs, { total: 0, running: 0, succeeded: 0, failed: 0, skipped: 0, cancelled: 0 });
    forbidden.assertUnused();
  } finally { db.close(); }
});
behavior('status missing storage, missing migrations or DB errors are safe MCP tool failures', async () => {
  const db = await openLocalDatabase(':memory:', { migrate: false });
  try {
    for (const DB of [undefined, db, { prepare() { throw new Error('private DB credential SELECT user_id'); } }]) {
      const result = await invoke(tool('news_scheduler_status'), { env: { ...env, DB } });
      assert.equal(result.response.status, 200);
      assert.equal(result.body.result.isError, true);
      assert.equal(JSON.parse(result.body.result.content[0].text).code, 'STATUS_UNAVAILABLE');
      assert.ok(!result.text.includes('private'));
      assert.ok(!result.text.includes('SELECT'));
    }
  } finally { db.close(); }
});

behavior('hosting route gets Cloudflare env, forces Sites mode and rejects other HTTP methods', async () => {
  const routeUrl = new URL('../hosting/app/mcp/route.ts', import.meta.url);
  const source = await readFile(routeUrl, 'utf8');
  const runtimeImport = source.match(/from ["']([^"']+news-scheduler-mcp\.mjs)["']/)?.[1];
  assert.ok(runtimeImport, 'route declares its runtime import');
  assert.equal(new URL(runtimeImport, routeUrl).href, new URL('../hosting/runtime/platform/news-scheduler-mcp.mjs', import.meta.url).href, 'real runtime import resolves inside hosting/runtime');
  const envUrl = 'data:text/javascript,' + encodeURIComponent(`export const env = ${JSON.stringify({ ...env, AUTH_MODE: 'local' })};`);
  const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (context.parentURL === routeUrl.href && specifier === 'cloudflare:workers') {
        return { url: envUrl, shortCircuit: true };
      }
      if (context.parentURL === routeUrl.href && specifier === runtimeImport) {
        return { url: moduleUrl.href, shortCircuit: true };
      }
      return nextResolve(specifier, context);
    },
  });
  try {
    const route = await import(routeUrl);
    const result = await route.POST(request(tool('news_scheduler_identity')));
    assert.equal(result.status, 200);
    assert.deepEqual((await result.json()).result.structuredContent, { subject: owner });
    const denied = await route.POST(request(tool(), { 'oai-authenticated-user-id': 'student' }));
    assert.equal(denied.status, 403);
    for (const method of ['GET', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD']) {
      const response = await route[method](request(tool(), identity, { method }));
      assert.equal(response.status, 405);
      assert.equal(response.headers.get('allow'), 'POST');
    }
  } finally { hooks.deregister(); }
});
