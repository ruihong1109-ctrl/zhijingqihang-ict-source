const MAX_BODY_BYTES = 8192;
const MAX_LIMIT = 5;
const SITE_SUBJECT = /^[a-zA-Z0-9:_-]{1,200}$/;
const DIAGNOSTIC_RPC_METHODS = new Set([
  'server/discover', 'tools/list', 'tools/call', 'initialize', 'ping', 'notifications/initialized',
]);
const HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
};
const TOOLS = [
  {
    name: 'news_scheduler_tick',
    description: 'Site owner only: scan confirmed, due news tasks using the server clock. Returns counts only.',
    inputSchema: { type: 'object', properties: { limit: { type: 'integer', minimum: 1, maximum: MAX_LIMIT, default: MAX_LIMIT } }, additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
  },
  {
    name: 'news_scheduler_status',
    description: 'Site owner only: read aggregate persisted scheduled run counts without learner content.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'news_scheduler_identity',
    description: 'Read only your own authenticated Site subject. Does not grant scheduler access or register an owner.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
];

// news_runs is declared in news-schema.sql, not the separate training DDL.
// Fixed aggregate SQL: no identifiers, briefs, errors or client-supplied SQL.
const STATUS_SQL = `SELECT COUNT(*) AS total,
  COALESCE(SUM(CASE WHEN status = 'running' THEN 1 ELSE 0 END), 0) AS running,
  COALESCE(SUM(CASE WHEN status = 'succeeded' THEN 1 ELSE 0 END), 0) AS succeeded,
  COALESCE(SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END), 0) AS failed,
  COALESCE(SUM(CASE WHEN status = 'skipped' THEN 1 ELSE 0 END), 0) AS skipped,
  COALESCE(SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END), 0) AS cancelled
  FROM news_runs WHERE trigger = 'scheduled'`;

class RpcFault extends Error {
  constructor(code, message, status = 200) {
    super(message);
    this.code = code;
    this.status = status;
  }
}
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const onlyKeys = (value, allowed) => Object.keys(value).every(key => allowed.includes(key));
const nonnegativeCount = value => Number.isSafeInteger(value) && value >= 0;
function diagnosticRpcMethod(payload) {
  if (!object(payload) || typeof payload.method !== 'string') return 'unparsed';
  return DIAGNOSTIC_RPC_METHODS.has(payload.method) ? payload.method : 'unknown';
}

function rpcResponse(id, result) {
  return Response.json({ jsonrpc: '2.0', id, result: { ...result, resultType: 'complete' } }, { headers: HEADERS });
}
function rpcError(id, fault, headers = {}) {
  return Response.json({ jsonrpc: '2.0', id, error: { code: fault.code, message: fault.message } }, {
    status: fault.status, headers: { ...HEADERS, ...headers },
  });
}
function toolResult(data, isError = false) {
  return { content: [{ type: 'text', text: JSON.stringify(data) }], structuredContent: data, isError };
}
function invalidParams() { throw new RpcFault(-32602, 'Invalid params'); }
function metadataParams(params, allowedKeys, { firstPageCursor = false } = {}) {
  if (!object(params) || !onlyKeys(params, allowedKeys) ||
    (Object.hasOwn(params, '_meta') && !object(params._meta)) ||
    (Object.hasOwn(params, 'cursor') && (!firstPageCursor || params.cursor !== ''))) invalidParams();
}

async function readBoundedJson(request) {
  const contentType = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  const encoding = request.headers.get('content-encoding');
  if (contentType !== 'application/json' || (encoding && encoding !== 'identity')) {
    throw new RpcFault(-32600, 'JSON body required', 415);
  }
  const length = request.headers.get('content-length');
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > MAX_BODY_BYTES)) {
    throw new RpcFault(-32000, 'Request body too large', 413);
  }
  if (!request.body) throw new RpcFault(-32700, 'Parse error', 400);
  const reader = request.body.getReader();
  const bytes = new Uint8Array(MAX_BODY_BYTES);
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel().catch(() => {});
        throw new RpcFault(-32000, 'Request body too large', 413);
      }
      bytes.set(value, size - value.byteLength);
    }
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, size)));
  } catch (error) {
    if (error instanceof RpcFault) throw error;
    throw new RpcFault(-32700, 'Parse error', 400);
  } finally { reader.releaseLock(); }
}
function validateEnvelope(payload) {
  const validId = !Object.hasOwn(payload ?? {}, 'id') || payload.id === null ||
    (typeof payload.id === 'string' && payload.id.length <= 128) || Number.isSafeInteger(payload.id);
  if (!object(payload) || payload.jsonrpc !== '2.0' || typeof payload.method !== 'string' ||
    !payload.method || payload.method.length > 80 || !validId ||
    !onlyKeys(payload, ['jsonrpc', 'id', 'method', 'params'])) {
    throw new RpcFault(-32600, 'Invalid Request', 400);
  }
}
function siteIdentity(request, env) {
  // Trusted ONLY behind Sites dispatch. This function never treats email as authority.
  if (env?.AUTH_MODE !== 'sites') throw new RpcFault(-32002, 'Scheduler authorization unavailable', 503);
  const subject = request.headers.get('oai-authenticated-user-id');
  if (!subject || !SITE_SUBJECT.test(subject)) throw new RpcFault(-32001, 'Authentication required', 401);
  return subject;
}
function requireOwner(subject, env) {
  const configured = env.NEWS_SCHEDULER_OWNER_IDS;
  if (typeof configured !== 'string' || !configured.trim()) {
    throw new RpcFault(-32002, 'Scheduler authorization unavailable', 503);
  }
  const owners = configured.split(',').map(value => value.trim());
  if (owners.some(value => !SITE_SUBJECT.test(value))) {
    throw new RpcFault(-32002, 'Scheduler authorization unavailable', 503);
  }
  if (!owners.includes(subject)) throw new RpcFault(-32003, 'Forbidden', 403);
}
function callParams(params) {
  if (!object(params) || !onlyKeys(params, ['name', 'arguments', '_meta']) ||
    (Object.hasOwn(params, '_meta') && !object(params._meta)) ||
    !TOOLS.some(tool => tool.name === params.name)) invalidParams();
  const args = Object.hasOwn(params, 'arguments') ? params.arguments : {};
  if (!object(args)) invalidParams();
  if (params.name !== 'news_scheduler_tick') {
    if (Object.keys(args).length !== 0) invalidParams();
    return { name: params.name };
  }
  if (!onlyKeys(args, ['limit'])) invalidParams();
  const limit = Object.hasOwn(args, 'limit') ? args.limit : MAX_LIMIT;
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) invalidParams();
  return { name: params.name, limit };
}
async function callTool(request, env, params, dependencies) {
  const { name, limit } = callParams(params);
  const subject = siteIdentity(request, env);
  if (name === 'news_scheduler_identity') return toolResult({ subject });
  requireOwner(subject, env);
  const now = new Date();
  const serverTime = now.toISOString();
  if (name === 'news_scheduler_status') {
    try {
      const row = await env.DB.prepare(STATUS_SQL).first();
      const runs = {};
      for (const key of ['total', 'running', 'succeeded', 'failed', 'skipped', 'cancelled']) {
        if (!nonnegativeCount(row?.[key])) throw new Error('Invalid aggregate');
        runs[key] = row[key];
      }
      return toolResult({ runs, serverTime });
    } catch {
      return toolResult({ code: 'STATUS_UNAVAILABLE', serverTime }, true);
    }
  }
  try {
    // Import the case module only after authorization and validation. No copied scheduler.
    const run = dependencies?.runNewsScheduler ?? (await import('./news-scheduler.mjs')).runNewsScheduler;
    const result = await run({ env, now, limit });
    const counts = {};
    for (const key of ['claimed', 'completed', 'failed', 'skipped']) {
      if (!nonnegativeCount(result?.[key]) || result[key] > limit) throw new Error('Invalid scheduler counts');
      counts[key] = result[key];
    }
    if (counts.claimed !== counts.completed + counts.failed + counts.skipped) throw new Error('Invalid scheduler totals');
    return toolResult({ ...counts, serverTime });
  } catch {
    // No exception messages, traces, user data, model results or environment values.
    return toolResult({ code: 'SCHEDULER_FAILED', serverTime }, true);
  }
}

/** Stateless Sites MCP. dependencies.runNewsScheduler is a server-only test seam.
 * The hosting wrapper must force sites auth and prevent direct identity-header bypass.
 */
export async function handleNewsSchedulerMcp(request, env, dependencies = {}) {
  const diagnostic = {
    rpcMethod: 'unparsed',
    paramsHasMeta: false,
    paramsHasCursor: false,
    rpcErrorCode: null,
    toolCount: null,
  };
  const finish = response => {
    try {
      const callback = dependencies?.onDiagnostic;
      if (typeof callback === 'function') {
        Promise.resolve(callback({
          rpcMethod: diagnostic.rpcMethod,
          paramsHasMeta: diagnostic.paramsHasMeta,
          paramsHasCursor: diagnostic.paramsHasCursor,
          httpStatus: response.status,
          rpcErrorCode: diagnostic.rpcErrorCode,
          toolCount: diagnostic.toolCount,
        })).catch(() => {});
      }
    } catch {}
    return response;
  };
  if (request.method !== 'POST') {
    const fault = new RpcFault(-32600, 'POST required', 405);
    diagnostic.rpcErrorCode = fault.code;
    return finish(rpcError(null, fault, { allow: 'POST' }));
  }
  let id = null;
  try {
    const payload = await readBoundedJson(request);
    diagnostic.rpcMethod = diagnosticRpcMethod(payload);
    if (object(payload) && object(payload.params)) {
      diagnostic.paramsHasMeta = Object.hasOwn(payload.params, '_meta');
      diagnostic.paramsHasCursor = Object.hasOwn(payload.params, 'cursor');
    }
    validateEnvelope(payload);
    // Notifications are ignored: a scan needs an id for an observable execution reply.
    if (!Object.hasOwn(payload, 'id')) return finish(new Response(null, { status: 204, headers: HEADERS }));
    id = payload.id;
    const params = Object.hasOwn(payload, 'params') ? payload.params : {};
    if (payload.method === 'server/discover') {
      metadataParams(params, ['_meta']);
      return finish(rpcResponse(id, {
        supportedVersions: ['2026-07-28'],
        capabilities: { tools: {} },
        _meta: {
          'io.modelcontextprotocol/serverInfo': { name: 'first-shift-news-scheduler', version: '1.0.0' },
        },
        ttlMs: 0,
        cacheScope: 'public',
      }));
    }
    if (payload.method === 'tools/list') {
      metadataParams(params, ['_meta', 'cursor'], { firstPageCursor: true });
      diagnostic.toolCount = TOOLS.length;
      return finish(rpcResponse(id, { tools: TOOLS, ttlMs: 0, cacheScope: 'public' }));
    }
    if (payload.method === 'tools/call') {
      return finish(rpcResponse(id, await callTool(request, env, params, dependencies)));
    }
    throw new RpcFault(-32601, 'Method not found');
  } catch (error) {
    const fault = error instanceof RpcFault ? error : new RpcFault(-32603, 'Internal error', 500);
    diagnostic.rpcErrorCode = fault.code;
    return finish(rpcError(id, fault));
  }
}
