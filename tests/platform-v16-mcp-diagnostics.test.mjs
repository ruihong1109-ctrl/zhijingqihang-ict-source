import test from 'node:test';
import assert from 'node:assert/strict';
import { handleNewsSchedulerMcp } from '../platform/news-scheduler-mcp.mjs';

const rpc = (method, params = {}, id = 'diagnostic-test') => ({ jsonrpc: '2.0', id, method, params });
const makeRequest = (payload, headers = {}) => new Request('https://scheduler.example/mcp', {
  method: 'POST',
  headers: { 'content-type': 'application/json', ...headers },
  body: JSON.stringify(payload),
});
const expectedDiagnostic = ({
  rpcMethod,
  paramsHasMeta = false,
  paramsHasCursor = false,
  httpStatus,
  rpcErrorCode = null,
  toolCount = null,
}) => ({ rpcMethod, paramsHasMeta, paramsHasCursor, httpStatus, rpcErrorCode, toolCount });

test('logs a fixed diagnostic for anonymous tool discovery without changing its response', async () => {
  const diagnostics = [];
  const response = await handleNewsSchedulerMcp(
    makeRequest(rpc('tools/list')),
    { get DB() { assert.fail('discovery must not access the database'); } },
    { onDiagnostic: entry => diagnostics.push(entry) },
  );

  assert.equal(response.status, 200);
  assert.equal((await response.json()).result.tools.length, 3);
  assert.deepEqual(diagnostics, [expectedDiagnostic({ rpcMethod: 'tools/list', httpStatus: 200, toolCount: 3 })]);
});

test('records accepted metadata and unsupported cursors while excluding request values', async () => {
  const diagnostics = [];
  const privateValues = [
    'private-rpc-id-431', 'private-header-value-872', 'private-meta-value-163', 'private-cursor-value-594',
  ];
  const onDiagnostic = entry => diagnostics.push(entry);
  const headers = { 'x-private-header': privateValues[1] };

  const initialize = await handleNewsSchedulerMcp(
    makeRequest(rpc('initialize', {}, privateValues[0]), headers),
    {},
    { onDiagnostic },
  );
  assert.equal(initialize.status, 200);
  assert.equal((await initialize.json()).error.code, -32601);

  const metadataList = await handleNewsSchedulerMcp(
    makeRequest(rpc('tools/list', { _meta: { token: privateValues[2] } }), headers),
    {},
    { onDiagnostic },
  );
  assert.equal(metadataList.status, 200);
  assert.equal((await metadataList.json()).result.resultType, 'complete');

  const invalidCursor = await handleNewsSchedulerMcp(
    makeRequest(rpc('tools/list', { _meta: { token: privateValues[2] }, cursor: privateValues[3] }), headers),
    {},
    { onDiagnostic },
  );
  assert.equal(invalidCursor.status, 200);
  assert.equal((await invalidCursor.json()).error.code, -32602);
  assert.deepEqual(diagnostics, [
    expectedDiagnostic({ rpcMethod: 'initialize', httpStatus: 200, rpcErrorCode: -32601 }),
    expectedDiagnostic({
      rpcMethod: 'tools/list', paramsHasMeta: true, httpStatus: 200, toolCount: 3,
    }),
    expectedDiagnostic({
      rpcMethod: 'tools/list', paramsHasMeta: true, paramsHasCursor: true,
      httpStatus: 200, rpcErrorCode: -32602,
    }),
  ]);
  const diagnosticText = JSON.stringify(diagnostics);
  for (const value of privateValues) assert.ok(!diagnosticText.includes(value));
  assert.deepEqual(Object.keys(diagnostics[0]).sort(), [
    'httpStatus', 'paramsHasCursor', 'paramsHasMeta', 'rpcErrorCode', 'rpcMethod', 'toolCount',
  ]);
});

test('uses only the fixed diagnostic method labels for ping, notifications, unknown and unparsed requests', async () => {
  const diagnostics = [];
  const onDiagnostic = entry => diagnostics.push(entry);
  const requests = [
    { request: makeRequest(rpc('ping')), expected: expectedDiagnostic({ rpcMethod: 'ping', httpStatus: 200, rpcErrorCode: -32601 }) },
    {
      request: makeRequest({ jsonrpc: '2.0', method: 'notifications/initialized' }),
      expected: expectedDiagnostic({ rpcMethod: 'notifications/initialized', httpStatus: 204 }),
    },
    {
      request: makeRequest(rpc('plugin/refresh/private-method', { token: 'private unknown parameter' })),
      expected: expectedDiagnostic({ rpcMethod: 'unknown', httpStatus: 200, rpcErrorCode: -32601 }),
    },
    {
      request: new Request('https://scheduler.example/mcp', {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: '{private malformed body',
      }),
      expected: expectedDiagnostic({ rpcMethod: 'unparsed', httpStatus: 400, rpcErrorCode: -32700 }),
    },
  ];

  for (const { request, expected } of requests) {
    const response = await handleNewsSchedulerMcp(request, {}, { onDiagnostic });
    assert.equal(response.status, expected.httpStatus);
  }
  assert.deepEqual(diagnostics, requests.map(({ expected }) => expected));
  for (const diagnostic of diagnostics) {
    assert.ok(['server/discover', 'tools/list', 'tools/call', 'initialize', 'ping',
      'notifications/initialized', 'unknown', 'unparsed'].includes(diagnostic.rpcMethod));
  }
});

test('swallows diagnostic callback failures without changing successful or error responses', async () => {
  for (const payload of [
    rpc('tools/list', { _meta: { token: 'private metadata' }, cursor: '' }),
    rpc('tools/list', { cursor: 'private cursor' }),
  ]) {
    const baseline = await handleNewsSchedulerMcp(makeRequest(payload), {});
    const expectedStatus = baseline.status;
    const expectedText = await baseline.text();
    let calls = 0;
    const response = await handleNewsSchedulerMcp(makeRequest(payload), {}, {
      onDiagnostic() { calls++; throw new Error('private callback failure'); },
    });

    assert.equal(calls, 1);
    assert.equal(response.status, expectedStatus);
    assert.equal(await response.text(), expectedText);
  }
});
