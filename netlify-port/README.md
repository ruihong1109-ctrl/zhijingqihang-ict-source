# Netlify feasibility adapter

This directory packages the existing first-shift v16 frontend for an isolated Netlify deployment. It does not change the application API, provision a database, migrate data, configure site authentication, or deploy the site.

## Build

From this directory, run:

```sh
node build.mjs
```

The build reads only Git-tracked files under the project `dist/` directory, copies public frontend file types into `publish/`, and writes a root `index.html` that opens `/platform.html#/welcome`. It omits the source `dist/index.html`, untracked files, hidden files, credential-like filenames, symlinks, and unsupported file types. The generated `publish/` directory is ignored by Git.

## Netlify setup

The repository root is the first-shift project. Set the Netlify site's base directory to `netlify-port` so this directory's `netlify.toml`, build command, publish directory, and functions directory are used. The parent task owns Netlify account/site setup and deployment.

`netlify/functions/platform-api.mjs` uses Netlify's modern web `Request`/`Response` handler and routes `/api/platform` requests directly to the fixed upstream API at `https://first-shift-academy.ruihong1109.chatgpt.site`. It never accepts an upstream URL from a request or an environment variable.

The function validates same-origin mutations against the incoming request URL, rejects malformed Origins and `Sec-Fetch-Site: cross-site`, and forwards only `Accept`, `Accept-Language`, `Content-Type`, `X-CSRF-Token`, and the `platform_session` cookie. Other cookies, duplicate platform-session cookies, authorization headers, platform-auth headers, `oai-authenticated-*`, and arbitrary headers are not forwarded. It rewrites a validated mutation's `Origin` to the fixed upstream origin. Upstream `Set-Cookie` and CSRF response headers are preserved, and API responses are marked `private, no-store` for browsers, Netlify's CDN, and other CDNs.

The upstream Sites identity is not portable to this adapter. The function strips its identity headers and rewrites auth metadata so ChatGPT sign-in and binding are disabled while email/password login stays available. It does not create or accept substitute identity headers. If the upstream returns a redirect, HTML challenge, access-block page, or connection failure, the function returns a non-cacheable JSON `502`; it does not follow redirects or work around source-site protection.

Netlify documents a 60-second synchronous function execution limit with no per-function timeout setting. This adapter does not add a timeout override; an upstream API operation that exceeds the platform limit can still time out.

## Tests

From this directory, run:

```sh
node --test test/proxy.test.mjs
```

The tests exercise the proxy handler with a controlled fetch response; they make no live requests to the upstream site.
