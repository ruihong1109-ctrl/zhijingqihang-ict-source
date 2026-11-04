import test from 'node:test';
import assert from 'node:assert/strict';
import {runProductAgent} from '../platform/agent.mjs';
import {handlePlatform} from '../platform/api.mjs';
import {callNewsModel, newsModelSettings} from '../platform/news-agent.mjs';

const HUAWEI_KEY = 'synthetic-huawei-key-for-tests-only';
const DEEPSEEK_KEY = 'synthetic-deepseek-key-for-tests-only';
const usage = {prompt_tokens: 8, completion_tokens: 4, total_tokens: 12};
const response = (model, content) => Response.json({
  model,
  usage,
  choices: [{finish_reason: 'stop', message: {role: 'assistant', content}}],
});

test('Huawei MaaS takes precedence and the product agent keeps both configured keys out of output', async () => {
  let request;
  const result = await runProductAgent({
    env: {HUAWEI_MAAS_API_KEY: HUAWEI_KEY, DEEPSEEK_API_KEY: DEEPSEEK_KEY},
    mode: 'baseline',
    input: '请简短回应。',
    fetchImpl: async (url, init) => {
      request = {url, init, body: JSON.parse(init.body)};
      return response('deepseek-v4.1-flash-1017', `已连接 ${HUAWEI_KEY} ${DEEPSEEK_KEY}`);
    },
  });

  assert.equal(result.status, 'succeeded');
  assert.equal(request.url, 'https://api.modelarts-maas.com/v2/chat/completions');
  assert.equal(request.init.headers.authorization, `Bearer ${HUAWEI_KEY}`);
  assert.equal(request.body.model, 'deepseek-v4.1-flash-1017');
  assert.ok(!JSON.stringify(result).includes(HUAWEI_KEY));
  assert.ok(!JSON.stringify(result).includes(DEEPSEEK_KEY));
  assert.match(result.output, /\[REDACTED\]/);
});

test('Huawei MaaS rejects a non-official endpoint before sending a request', async () => {
  let calls = 0;
  await assert.rejects(
    runProductAgent({
      env: {HUAWEI_MAAS_API_KEY: HUAWEI_KEY, HUAWEI_MAAS_ENDPOINT: 'https://example.org/v2/chat/completions'},
      mode: 'baseline', input: '测试',
      fetchImpl: async () => { calls++; throw new Error('must not fetch'); },
    }),
    error => error.code === 'MODEL_ENDPOINT_INVALID' && error.status === 422,
  );
  assert.equal(calls, 0);
});

test('missing model keys fail before any network request', async () => {
  let calls = 0;
  await assert.rejects(
    runProductAgent({
      env: {}, mode: 'baseline', input: '测试',
      fetchImpl: async () => { calls++; throw new Error('must not fetch'); },
    }),
    error => error.code === 'MODEL_NOT_CONFIGURED' && error.status === 503,
  );
  assert.equal(calls, 0);
});

test('existing DeepSeek configuration keeps its official endpoint and request format', async () => {
  let request;
  const result = await runProductAgent({
    env: {DEEPSEEK_API_KEY: DEEPSEEK_KEY, DEEPSEEK_MODEL: 'deepseek-flash', DEEPSEEK_BASE_URL: 'https://api.deepseek.com/v1'},
    mode: 'baseline', input: '请简短回应。',
    fetchImpl: async (url, init) => {
      request = {url, init, body: JSON.parse(init.body)};
      return response('deepseek-flash', '已连接');
    },
  });

  assert.equal(result.status, 'succeeded');
  assert.equal(request.url, 'https://api.deepseek.com/v1/chat/completions');
  assert.equal(request.init.headers.authorization, `Bearer ${DEEPSEEK_KEY}`);
  assert.equal(request.body.model, 'deepseek-flash');
});

test('news model calls share the Huawei endpoint and redact both configured keys', async () => {
  const env = {HUAWEI_MAAS_API_KEY: HUAWEI_KEY, DEEPSEEK_API_KEY: DEEPSEEK_KEY};
  assert.equal(newsModelSettings(env).provider, 'huawei-maas');
  let request;
  const result = await callNewsModel({
    env,
    messages: [{role: 'user', content: '请简短回应。'}],
    fetchImpl: async (url, init) => {
      request = {url, init, body: JSON.parse(init.body)};
      return response('deepseek-v4.1-flash-1017', `结果 ${HUAWEI_KEY} ${DEEPSEEK_KEY}`);
    },
  });

  assert.equal(result.provider, 'huawei-maas');
  assert.equal(request.url, 'https://api.modelarts-maas.com/v2/chat/completions');
  assert.equal(request.init.headers.authorization, `Bearer ${HUAWEI_KEY}`);
  assert.equal(request.body.model, 'deepseek-v4.1-flash-1017');
  assert.ok(!JSON.stringify(result).includes(HUAWEI_KEY));
  assert.ok(!JSON.stringify(result).includes(DEEPSEEK_KEY));
});

test('platform status reports Huawei MaaS as configured without exposing the key', async () => {
  const res = await handlePlatform(new Request('https://example.test/api/platform/status'), {
    HUAWEI_MAAS_API_KEY: HUAWEI_KEY,
  });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).modelConfigured, true);
});
