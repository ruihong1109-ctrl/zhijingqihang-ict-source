const HUAWEI_MODELS = new Set([
  'deepseek-v4.1-flash', 'deepseek-v4.1-flash-1017', 'deepseek-v4-flash',
  'glm-5.1', 'glm-5.2', 'glm-5.3',
]);

const HUAWEI_ENDPOINTS = new Set([
  'https://api.modelarts-maas.com/v2/chat/completions',
  'https://api-ap-southeast-1.modelarts-maas.com/v2/chat/completions',
]);

const failure = (code, status, message) => Object.assign(new Error(message), {code, status});
const nonempty = (value, max = 4096) => typeof value === 'string' && value.trim().length > 0 && value.length <= max;

export function isModelConfigured(env = {}) {
  return nonempty(env?.HUAWEI_MAAS_API_KEY) || nonempty(env?.DEEPSEEK_API_KEY);
}

export function modelProviderSecrets(env = {}) {
  return [...new Set([env?.HUAWEI_MAAS_API_KEY, env?.DEEPSEEK_API_KEY].filter(key => nonempty(key)))];
}

export function redactModelKey(value, env = {}) {
  if (typeof value !== 'string') return value;
  return modelProviderSecrets(env).reduce((text, key) => text.split(key).join('[REDACTED]'), value);
}

export function modelProviderSettings(env = {}) {
  if (nonempty(env?.HUAWEI_MAAS_API_KEY)) {
    const model = env.HUAWEI_MAAS_MODEL || 'deepseek-v4.1-flash-1017';
    if (!HUAWEI_MODELS.has(model)) throw failure('MODEL_UNSUPPORTED', 422, '华为云 MaaS 配置的模型不在当前支持列表。');

    let endpoint = env.HUAWEI_MAAS_ENDPOINT || '';
    if (!endpoint && env.HUAWEI_MAAS_BASE_URL) {
      let base;
      try { base = new URL(env.HUAWEI_MAAS_BASE_URL); }
      catch { throw failure('MODEL_ENDPOINT_INVALID', 422, '华为云 MaaS 服务地址无效。'); }
      const allowedHosts = new Set(['api.modelarts-maas.com', 'api-ap-southeast-1.modelarts-maas.com']);
      if (base.protocol !== 'https:' || !allowedHosts.has(base.hostname) || base.port || base.username || base.password || base.search || base.hash || !['', '/', '/v2', '/v2/'].includes(base.pathname)) {
        throw failure('MODEL_ENDPOINT_INVALID', 422, '华为云 MaaS 基础地址无效。');
      }
      endpoint = `${base.origin}/v2/chat/completions`;
    }
    endpoint ||= 'https://api.modelarts-maas.com/v2/chat/completions';

    let url;
    try { url = new URL(endpoint); }
    catch { throw failure('MODEL_ENDPOINT_INVALID', 422, '华为云 MaaS 服务地址无效。'); }
    if (url.protocol !== 'https:' || url.port || url.username || url.password || url.search || url.hash || !HUAWEI_ENDPOINTS.has(url.toString())) {
      throw failure('MODEL_ENDPOINT_INVALID', 422, '华为云 MaaS 地址须为已支持区域的官方 HTTPS V2 接口。');
    }
    return {provider: 'huawei-maas', key: env.HUAWEI_MAAS_API_KEY, model, endpoint: url.toString()};
  }

  if (!nonempty(env?.DEEPSEEK_API_KEY)) throw failure('MODEL_NOT_CONFIGURED', 503, '尚未配置服务端模型密钥。');
  const model = env.DEEPSEEK_MODEL === undefined || env.DEEPSEEK_MODEL === '' ? 'deepseek-flash' : env.DEEPSEEK_MODEL;
  if (!['deepseek-flash', 'deepseek-v4-pro'].includes(model)) throw failure('MODEL_UNSUPPORTED', 422, '配置的模型不受支持。');

  let url;
  try { url = new URL(env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com'); }
  catch { throw failure('MODEL_ENDPOINT_INVALID', 422, '模型服务地址无效。'); }
  if (url.protocol !== 'https:' || url.hostname !== 'api.deepseek.com' || url.port || url.username || url.password || url.search || url.hash || !['', '/', '/v1', '/v1/', '/beta', '/beta/'].includes(url.pathname)) {
    throw failure('MODEL_ENDPOINT_INVALID', 422, '模型地址必须为 DeepSeek 官方 HTTPS 服务端点。');
  }
  return {provider: 'deepseek', key: env.DEEPSEEK_API_KEY, model, endpoint: `${url.origin}${url.pathname.replace(/\/$/, '')}/chat/completions`};
}
