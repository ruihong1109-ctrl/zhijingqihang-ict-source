import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { createPlatformServer } from '../server-platform.mjs';

test('serve images with byte-exact GET, bodyless HEAD and early disconnects', async t => {
  const server = await createPlatformServer({env:{DB:{}}});
  server.listen(0, '127.0.0.1');
  await once(server,'listening');
  t.after(() => { server.close(); server.closeAllConnections(); });
  const url = 'http://127.0.0.1:' + server.address().port + '/assets/story/design.png';
  const expected = await readFile(new URL('../dist/assets/story/design.png',import.meta.url));
  const head = await fetch(url,{method:'HEAD'});
  assert.equal(head.status,200);
  assert.equal(head.headers.get('content-type'),'image/png');
  assert.equal(head.headers.get('content-length'),String(expected.length));
  assert.equal((await head.arrayBuffer()).byteLength,0);
  const partial = await fetch(url);
  await partial.body.cancel();
  const full = await fetch(url);
  assert.equal(full.status,200);
  assert.equal(full.headers.get('cache-control'),'no-cache');
  assert.equal(full.headers.get('x-content-type-options'),'nosniff');
  assert.deepEqual(Buffer.from(await full.arrayBuffer()),expected);
  const missing = await fetch(url + '.missing');
  assert.equal(missing.status,404);
  await missing.text();
});
