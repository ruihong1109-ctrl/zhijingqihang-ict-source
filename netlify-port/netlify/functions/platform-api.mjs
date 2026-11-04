const UPSTREAM_ORIGIN = 'https://first-shift-academy.ruihong1109.chatgpt.site';
const PLATFORM_PREFIX = '/api/platform';

const REQUEST_HEADERS = new Set([
  'accept',
  'accept-language',
  'content-type',
  'x-csrf-token',
]);

const RESPONSE_HEADERS = new Set([
  'allow',
  'content-disposition',
  'content-language',
  'content-type',
  'retry-after',
  'x-csrf-token',
]);

const AUTH_METADATA_PATHS = new Set([
  '/api/platform/auth/options',
  '/api/platform/auth/identities',
  '/api/platform/session',
  '/api/platform/status',
  '/api/platform/auth/login',
  '/api/platform/auth/register',
  '/api/platform/auth/logout',
  '/api/platform/auth/bind/email',
]);

function privateHeaders(source) {
  const headers = new Headers();

  if (source) {
    for (const name of RESPONSE_HEADERS) {
      const value = source.get(name);
      if (value !== null) headers.set(name, value);
    }

    if (typeof source.getSetCookie === 'function') {
      for (const cookie of source.getSetCookie()) headers.append('set-cookie', cookie);
    } else {
      const cookie = source.get('set-cookie');
      if (cookie !== null) headers.set('set-cookie', cookie);
    }
  }

  headers.set('cache-control', 'private, no-store, max-age=0');
  headers.set('cdn-cache-control', 'no-store');
  headers.set('netlify-cdn-cache-control', 'no-store');
  headers.set('pragma', 'no-cache');
  headers.set('expires', '0');
  headers.set('x-content-type-options', 'nosniff');
  return headers;
}

function jsonResponse(value, status, sourceHeaders) {
  const headers = privateHeaders(sourceHeaders);
  headers.set('content-type', 'application/json; charset=utf-8');
  return new Response(JSON.stringify(value), { status, headers });
}

function errorResponse(status, code, message) {
  return jsonResponse({ error: { code, message } }, status);
}

function isPlatformPath(pathname) {
  return pathname === PLATFORM_PREFIX || pathname.startsWith(PLATFORM_PREFIX + '/');
}

function originMatchesRequest(origin, requestUrl) {
  if (!origin) return false;
  try {
    const parsed = new URL(origin);
    return origin === parsed.origin
      && parsed.origin === requestUrl.origin
      && parsed.username === ''
      && parsed.password === ''
      && parsed.pathname === '/'
      && parsed.search === ''
      && parsed.hash === '';
  } catch {
    return false;
  }
}

function platformSessionCookie(cookieHeader) {
  if (!cookieHeader) return { value: null, ambiguous: false };

  let value = null;
  for (const part of cookieHeader.split(';')) {
    const separator = part.indexOf('=');
    if (separator < 0 || part.slice(0, separator).trim() !== 'platform_session') continue;
    if (value !== null) return { value: null, ambiguous: true };
    value = `platform_session=${part.slice(separator + 1).trim()}`;
  }
  return { value, ambiguous: false };
}

function withoutSitesAuth(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
  const result = { ...value };
  if ('chatgpt' in result) result.chatgpt = false;
  delete result.signInPath;
  delete result.signOutPath;
  if (result.capabilities && typeof result.capabilities === 'object' && !Array.isArray(result.capabilities)) {
    result.capabilities = { ...result.capabilities, bindChatgpt: false };
  }
  return result;
}

function adaptAuthMetadata(pathname, value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
  if (pathname === '/api/platform/status' && value.authOptions) {
    return { ...value, authOptions: withoutSitesAuth(value.authOptions) };
  }
  return withoutSitesAuth(value);
}

function isBlockedHtml(response) {
  const contentType = response.headers.get('content-type') || '';
  if (/text\s*\/\s*html|application\s*\/\s*xhtml\+xml/i.test(contentType)) return true;
  return response.status === 403 && !/\bjson\b/i.test(contentType);
}

function isRedirect(status) {
  return status >= 300 && status < 400 && status !== 304;
}

function passThrough(response) {
  const body = [204, 205, 304].includes(response.status) ? null : response.body;
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers: privateHeaders(response.headers),
  });
}

async function adaptResponse(response, pathname) {
  if (isRedirect(response.status)) {
    return errorResponse(502, 'UPSTREAM_REDIRECT', '固定上游接口返回了重定向，代理未跟随该跳转。');
  }
  if (isBlockedHtml(response)) {
    return errorResponse(502, 'UPSTREAM_BLOCKED', '固定上游返回了 HTML 或访问拦截页；本适配器不会绕过来源站保护。');
  }

  const contentType = response.headers.get('content-type') || '';
  if (AUTH_METADATA_PATHS.has(pathname) && /\bjson\b/i.test(contentType)) {
    try {
      const body = adaptAuthMetadata(pathname, await response.clone().json());
      return jsonResponse(body, response.status, response.headers);
    } catch {
      // Keep malformed or non-JSON upstream responses intact for clear diagnosis.
    }
  }

  return passThrough(response);
}

export function createPlatformProxy({ fetchImpl = globalThis.fetch } = {}) {
  return async function platformApi(request) {
    const requestUrl = new URL(request.url);
    if (!isPlatformPath(requestUrl.pathname)) {
      return errorResponse(404, 'NOT_FOUND', '接口不存在。');
    }

    const fetchSite = request.headers.get('sec-fetch-site') || '';
    if (fetchSite.trim().toLowerCase() === 'cross-site') {
      return errorResponse(403, 'CROSS_SITE_REQUEST', '拒绝跨站请求。');
    }

    const method = request.method.toUpperCase();
    const mutation = !['GET', 'HEAD', 'OPTIONS'].includes(method);
    if (mutation && !originMatchesRequest(request.headers.get('origin'), requestUrl)) {
      return errorResponse(403, 'ORIGIN_INVALID', '请求来源与当前站点不匹配。');
    }

    const cookies = platformSessionCookie(request.headers.get('cookie'));
    if (cookies.ambiguous) {
      return errorResponse(400, 'COOKIE_AMBIGUOUS', '请求包含多个 platform_session Cookie，已拒绝转发。');
    }

    if (requestUrl.pathname === '/api/platform/auth/bind/chatgpt') {
      return errorResponse(501, 'CHATGPT_AUTH_UNAVAILABLE', '此部署不支持 ChatGPT 账号绑定；请使用邮箱登录。');
    }

    const target = new URL(requestUrl.pathname + requestUrl.search, UPSTREAM_ORIGIN);
    const headers = new Headers();
    for (const [name, value] of request.headers) {
      if (REQUEST_HEADERS.has(name)) headers.set(name, value);
    }
    if (cookies.value !== null) headers.set('cookie', cookies.value);
    if (mutation) headers.set('origin', UPSTREAM_ORIGIN);

    const init = {
      method,
      headers,
      redirect: 'manual',
      signal: request.signal,
    };
    if (request.body && !['GET', 'HEAD'].includes(method)) {
      init.body = request.body;
      init.duplex = 'half';
    }

    let upstream;
    try {
      upstream = await fetchImpl(new Request(target, init));
    } catch {
      return errorResponse(502, 'UPSTREAM_UNAVAILABLE', '无法连接固定上游接口；若来源站拒绝此请求，请由站点维护者核实访问策略。');
    }

    return adaptResponse(upstream, requestUrl.pathname);
  };
}

export default createPlatformProxy();

export const config = {
  path: ['/api/platform', '/api/platform/*'],
};
