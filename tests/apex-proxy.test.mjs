import assert from 'node:assert/strict';
import test from 'node:test';
import proxy from '../workers/cnfs-apex/proxy.mjs';

const origin = 'https://cnfs-website.pages.dev';

test('forwards public GET paths and queries and preserves upstream errors and cache headers', async (t) => {
  let forwarded;
  const fetchMock = t.mock.method(globalThis, 'fetch', async (input, options) => {
    forwarded = new Request(input, options);
    return new Response('Page not found', {
      status: 404,
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=60' },
    });
  });

  const response = await proxy.fetch(new Request('https://cnfs.racing/missing-page?tag=race%20day&page=2', {
    headers: { Accept: 'text/html', 'If-None-Match': '"page-version"' },
  }));

  assert.equal(fetchMock.mock.callCount(), 1);
  assert.equal(forwarded.url, `${origin}/missing-page?tag=race%20day&page=2`);
  assert.equal(forwarded.method, 'GET');
  assert.equal(forwarded.headers.get('Accept'), 'text/html');
  assert.equal(forwarded.headers.get('If-None-Match'), '"page-version"');
  assert.equal(response.status, 404);
  assert.equal(response.headers.get('Content-Type'), 'text/html; charset=utf-8');
  assert.equal(response.headers.get('Cache-Control'), 'public, max-age=60');
  assert.equal(await response.text(), 'Page not found');
});

test('preserves login POST bodies, authentication headers and secure session cookies', async (t) => {
  const body = JSON.stringify({ email: 'editor@example.test', password: 'dummy-test-password' });
  const cookie = 'cnfs_session=new-test-session; Path=/; HttpOnly; Secure; SameSite=Strict';
  let forwarded;
  let forwardedBody;
  t.mock.method(globalThis, 'fetch', async (input, options) => {
    forwarded = new Request(input, options);
    forwardedBody = await forwarded.text();
    return new Response('{"ok":true}', {
      status: 200,
      headers: { 'Content-Type': 'application/json', 'Set-Cookie': cookie, 'Cache-Control': 'no-store' },
    });
  });

  const response = await proxy.fetch(new Request('https://cnfs.racing/api/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-CNFS-Admin': '1',
      Cookie: 'cnfs_session=old-test-session',
      Origin: 'https://cnfs.racing',
    },
    body,
  }));

  assert.equal(forwarded.url, `${origin}/api/auth/login`);
  assert.equal(forwarded.method, 'POST');
  assert.equal(forwarded.redirect, 'manual');
  assert.equal(forwardedBody, body);
  assert.equal(forwarded.headers.get('Content-Type'), 'application/json');
  assert.equal(forwarded.headers.get('X-CNFS-Admin'), '1');
  assert.equal(forwarded.headers.get('Cookie'), 'cnfs_session=old-test-session');
  assert.equal(forwarded.headers.get('Origin'), 'https://cnfs.racing');
  assert.equal(response.headers.get('Set-Cookie'), cookie);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.deepEqual(await response.json(), { ok: true });
});

test('keeps upstream login redirects on the original hostname without changing cookies', async (t) => {
  const cookie = 'cnfs_session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0';
  t.mock.method(globalThis, 'fetch', async (input, options) => {
    assert.equal(new Request(input, options).redirect, 'manual');
    return new Response(null, {
      status: 302,
      headers: {
        Location: `${origin}/admin/login?next=%2Fadmin%2F#sign-in`,
        'Set-Cookie': cookie,
        'Cache-Control': 'no-store',
      },
    });
  });

  const response = await proxy.fetch(new Request('https://cnfs.racing/admin/'));

  assert.equal(response.status, 302);
  assert.equal(response.headers.get('Location'), 'https://cnfs.racing/admin/login?next=%2Fadmin%2F#sign-in');
  assert.equal(response.headers.get('Set-Cookie'), cookie);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
});

test('leaves external redirect destinations unchanged even when they mention the Pages hostname', async (t) => {
  const location = 'https://identity.example/continue/cnfs-website.pages.dev?return_to=https%3A%2F%2Fcnfs-website.pages.dev%2Fadmin';
  t.mock.method(globalThis, 'fetch', async () => new Response(null, {
    status: 307,
    headers: { Location: location },
  }));

  const response = await proxy.fetch(new Request('https://cnfs.racing/partners'));

  assert.equal(response.status, 307);
  assert.equal(response.headers.get('Location'), location);
});

test('preserves relative redirects so the browser resolves them on the public domain', async (t) => {
  const location = '/admin/login?next=%2Fadmin%2F';
  t.mock.method(globalThis, 'fetch', async () => new Response(null, {
    status: 303,
    headers: { Location: location },
  }));

  const response = await proxy.fetch(new Request('https://cnfs.racing/admin/'));

  assert.equal(response.status, 303);
  assert.equal(response.headers.get('Location'), location);
});
