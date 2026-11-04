import test from 'node:test';
import assert from 'node:assert/strict';
import { handleNewsSchedulerMcp } from '../platform/news-scheduler-mcp.mjs';

const OWNER = 'site:owner_A';
const STUDENT = 'site:ordinary_student';
const OWNER_ENV = { AUTH_MODE: 'sites', NEWS_SCHEDULER_OWNER_IDS: OWNER };
const metadata = {
  'io.modelcontextprotocol/protocolVersion': '2026-07-28',
  'io.modelcontextprotocol/clientInfo': { name: 'ExampleClient', version: '1.0.0' },
  'io.modelcontextprotocol/clientCapabilities': {},
  progressToken: 'mcp-progress-17',
  role: 'owner',
  userId: OWNER,
  identity: OWNER,
  now: '2099-01-01T00:00:00.000Z',
  env: { AUTH_MODE: 'sites', NEWS_SCHEDULER_OWNER_IDS: OWNER },
};

const rpc = (method, params, id = 'metadata-test') => ({ jsonrpc: '2.0', id, method, params });
const makeRequest = (payload, headers = {}) => new Request('https://scheduler.example/mcp', {
  method: 'POST',
  headers: { 'content-type': 'application/json', ...headers },
  body: JSON.stringify(payload),
});
async function invoke(payload, { headers = {}, env = {}, dependencies } = {}) {
  const response = await handleNewsSchedulerMcp(makeRequest(payload, headers), env, dependencies);
  const text = await response.text();
  return { response, text, body: JSON.parse(text) };
}
function assertComplete(result) {
  assert.equal(result.response.status, 200);
  assert.equal(result.body.result.resultType, 'complete');
}
function assertRpcError(result, code, status = 200) {
  assert.equal(result.response.status, status);
  assert.equal(result.body.error.code, code);
  assert.equal(Object.hasOwn(result.body, 'result'), false);
}

test('server/discover accepts protocol metadata and returns a fixed public discovery result', async () => {
  const result = await invoke(rpc('server/discover', { _meta: metadata }));

  assertComplete(result);
  assert.deepEqual(result.body.result.supportedVersions, ['2026-07-28']);
  assert.deepEqual(result.body.result.capabilities, { tools: {} });
  assert.deepEqual(result.body.result._meta, {
    'io.modelcontextprotocol/serverInfo': { name: 'first-shift-news-scheduler', version: '1.0.0' },
  });
  assert.equal(Object.hasOwn(result.body.result, 'serverInfo'), false);
  assert.equal(result.body.result.ttlMs, 0);
  assert.equal(result.body.result.cacheScope, 'public');
  assert.equal(result.response.headers.get('cache-control'), 'no-store');
  for (const value of ['mcp-progress-17', OWNER, '2099-01-01T00:00:00.000Z']) {
    assert.ok(!result.text.includes(value));
  }
});

test('tools/list accepts metadata and an empty first-page cursor with an uncached public result', async () => {
  for (const params of [{ _meta: metadata }, { _meta: metadata, cursor: '' }]) {
    const result = await invoke(rpc('tools/list', params));

    assertComplete(result);
    assert.equal(result.body.result.tools.length, 3);
    assert.equal(result.body.result.ttlMs, 0);
    assert.equal(result.body.result.cacheScope, 'public');
    assert.equal(result.response.headers.get('cache-control'), 'no-store');
    assert.ok(!result.text.includes('mcp-progress-17'));
  }
});

test('tools/call metadata cannot grant tick access or supply its clock and environment', async () => {
  let executions = 0;
  for (const [headers, env, expectedStatus, expectedCode] of [
    [{}, OWNER_ENV, 401, -32001],
    [{ 'oai-authenticated-user-id': STUDENT }, OWNER_ENV, 403, -32003],
    [{ 'oai-authenticated-user-id': OWNER }, { AUTH_MODE: 'sites', NEWS_SCHEDULER_OWNER_IDS: '  ' }, 503, -32002],
  ]) {
    const result = await invoke(rpc('tools/call', {
      name: 'news_scheduler_tick', arguments: { limit: 2 }, _meta: metadata,
    }), {
      headers,
      env,
      dependencies: { runNewsScheduler: async () => { executions++; return {}; } },
    });
    assertRpcError(result, expectedCode, expectedStatus);
  }
  assert.equal(executions, 0);

  let received;
  const before = Date.now();
  const result = await invoke(rpc('tools/call', {
    name: 'news_scheduler_tick', arguments: { limit: 2 }, _meta: metadata,
  }), {
    headers: { 'oai-authenticated-user-id': OWNER },
    env: OWNER_ENV,
    dependencies: { runNewsScheduler: async input => {
      received = input;
      return { claimed: 0, completed: 0, failed: 0, skipped: 0 };
    } },
  });
  const after = Date.now();

  assertComplete(result);
  assert.ok(received.now instanceof Date);
  assert.ok(received.now.getTime() >= before && received.now.getTime() <= after);
  assert.equal(received.limit, 2);
  assert.equal(received.env, OWNER_ENV);
  assert.deepEqual(Object.keys(received).sort(), ['env', 'limit', 'now']);
  assert.equal(result.body.result.isError, false);
  assert.ok(!result.text.includes('mcp-progress-17'));
  assert.ok(!result.text.includes('2099-01-01'));
  assert.equal(result.response.headers.get('cache-control'), 'no-store');
});

test('metadata must be an object and unsupported business parameters remain rejected', async () => {
  for (const [method, params] of [
    ['server/discover', { _meta: null }],
    ['server/discover', { _meta: [], env: {} }],
    ['server/discover', { _meta: metadata, env: {} }],
    ['tools/list', { _meta: [], cursor: '' }],
    ['tools/list', { _meta: metadata, cursor: 'next-private-cursor' }],
    ['tools/list', { _meta: metadata, cursor: '', pageSize: 1 }],
    ['tools/call', { name: 'news_scheduler_tick', arguments: {}, _meta: null }],
    ['tools/call', { name: 'news_scheduler_tick', arguments: {}, _meta: [], userId: OWNER }],
    ['tools/call', { name: 'news_scheduler_tick', arguments: { now: '2099-01-01' }, _meta: metadata }],
    ['tools/call', { name: 'news_scheduler_tick', arguments: {}, _meta: metadata, role: 'owner' }],
  ]) {
    assertRpcError(await invoke(rpc(method, params), { headers: { 'oai-authenticated-user-id': OWNER }, env: OWNER_ENV }), -32602);
  }
});
