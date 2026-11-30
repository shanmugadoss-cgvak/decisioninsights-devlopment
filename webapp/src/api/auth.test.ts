import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createRealAuthService } from './auth';
import { createHttpClient } from './client';
import { clearAccessToken, getAccessToken, setAccessToken } from './token';

const ORIGIN = 'https://api.test.example';
const BASE = `${ORIGIN}/api/v1/adjudicator`;

const adjudicator = {
  id: 'usr-1',
  name: 'Sarah Johnson',
  initials: 'SJ',
  email: 'sarah.johnson@example.com',
  roles: ['adjudicator'],
  time_zone: 'America/New_York',
};

const seen: { url: string; headers: Headers; body: unknown }[] = [];
const server = setupServer();

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
});
afterEach(() => {
  server.resetHandlers();
  seen.length = 0;
});
afterAll(() => {
  server.close();
});
beforeEach(() => {
  clearAccessToken();
});

function services() {
  let auth: ReturnType<typeof createRealAuthService> | null = null;
  const client = createHttpClient(ORIGIN, () => () => auth?.refresh() ?? Promise.resolve(false));
  auth = createRealAuthService(client);
  return { client, auth };
}

describe('real auth service (PROVISIONAL contract, docs/06 §4.1)', () => {
  it('signs in, keeps the token in memory and maps the user', async () => {
    server.use(
      http.post(`${BASE}/auth/login`, async ({ request }) => {
        seen.push({ url: request.url, headers: request.headers, body: await request.json() });
        return HttpResponse.json({ access_token: 'tok-1', user: adjudicator });
      }),
    );
    const { auth } = services();
    const user = await auth.signIn({ email: ' sarah.johnson@example.com ', password: 'pw' });
    expect(user).toEqual({
      id: 'usr-1',
      name: 'Sarah Johnson',
      initials: 'SJ',
      email: 'sarah.johnson@example.com',
      roles: ['adjudicator'],
      timeZone: 'America/New_York',
    });
    expect(getAccessToken()).toBe('tok-1');
    expect(seen[0]?.body).toEqual({ email: 'sarah.johnson@example.com', password: 'pw' });
    expect(seen[0]?.headers.get('X-Request-Id')).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('turns 401 into an unauthenticated error', async () => {
    server.use(http.post(`${BASE}/auth/login`, () => HttpResponse.json(null, { status: 401 })));
    const { auth } = services();
    await expect(auth.signIn({ email: 'a@b.c', password: 'x' })).rejects.toMatchObject({
      kind: 'unauthenticated',
    });
    expect(getAccessToken()).toBeNull();
  });

  it('rejects a response that breaks the contract', async () => {
    server.use(
      http.post(`${BASE}/auth/login`, () => HttpResponse.json({ access_token: 'x', user: {} })),
    );
    const { auth } = services();
    await expect(auth.signIn({ email: 'a@b.c', password: 'x' })).rejects.toMatchObject({
      kind: 'contract',
    });
  });

  it('restores a session with the refresh cookie, or returns null', async () => {
    server.use(
      http.post(`${BASE}/auth/refresh`, () => HttpResponse.json({ access_token: 'tok-2' })),
      http.get(`${BASE}/me`, ({ request }) => {
        seen.push({ url: request.url, headers: request.headers, body: null });
        return HttpResponse.json(adjudicator);
      }),
    );
    const { auth } = services();
    const user = await auth.restoreSession();
    expect(user?.name).toBe('Sarah Johnson');
    expect(seen[0]?.headers.get('Authorization')).toBe('Bearer tok-2');

    server.use(http.post(`${BASE}/auth/refresh`, () => HttpResponse.json(null, { status: 401 })));
    expect(await auth.restoreSession()).toBeNull();
    expect(getAccessToken()).toBeNull();
  });

  it('clears the token on sign-out even when the call fails', async () => {
    setAccessToken('tok-3');
    server.use(http.post(`${BASE}/auth/logout`, () => HttpResponse.json(null, { status: 500 })));
    const { auth } = services();
    await expect(auth.signOut()).rejects.toMatchObject({ kind: 'server' });
    expect(getAccessToken()).toBeNull();
  });
});

describe('HTTP client 401 handling (FedRAMP IA-11)', () => {
  it('refreshes once and replays the request', async () => {
    setAccessToken('expired');
    let calls = 0;
    server.use(
      http.get(`${BASE}/me`, ({ request }) => {
        calls += 1;
        return request.headers.get('Authorization') === 'Bearer fresh'
          ? HttpResponse.json(adjudicator)
          : HttpResponse.json(null, { status: 401 });
      }),
      http.post(`${BASE}/auth/refresh`, () => HttpResponse.json({ access_token: 'fresh' })),
    );
    const { client } = services();
    const response = await client.get('/me');
    expect(response.status).toBe(200);
    expect(calls).toBe(2);
  });

  it('gives up after one failed refresh', async () => {
    let calls = 0;
    server.use(
      http.get(`${BASE}/me`, () => {
        calls += 1;
        return HttpResponse.json(null, { status: 401 });
      }),
      http.post(`${BASE}/auth/refresh`, () => HttpResponse.json(null, { status: 401 })),
    );
    const { client } = services();
    await expect(client.get('/me')).rejects.toMatchObject({ kind: 'unauthenticated' });
    expect(calls).toBe(1);
  });

  it('never refreshes for /auth/* calls', async () => {
    let refreshes = 0;
    server.use(
      http.post(`${BASE}/auth/login`, () => HttpResponse.json(null, { status: 401 })),
      http.post(`${BASE}/auth/refresh`, () => {
        refreshes += 1;
        return HttpResponse.json({ access_token: 'x' });
      }),
    );
    const { client } = services();
    await expect(client.post('/auth/login', {})).rejects.toMatchObject({
      kind: 'unauthenticated',
    });
    expect(refreshes).toBe(0);
  });
});
