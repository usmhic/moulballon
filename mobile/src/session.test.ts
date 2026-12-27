import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Session, type SessionStorage } from './session';

const NOW = Date.parse('2026-12-18T20:00:00Z');
const user = { id: 'u1', displayName: 'Yassine' } as never;
const tokens = (n: number, minutes = 15) => ({
  accessToken: `access-${n}`,
  refreshToken: `refresh-${n}`,
  expiresAt: new Date(NOW + minutes * 60_000).toISOString(),
  user,
});
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const get = { url: 'http://api.test/v1/me', method: 'GET', headers: new Headers() };

let kept: Map<string, string>;
let storage: SessionStorage;
const send = vi.fn<typeof fetch>();
const create = () =>
  new Session({ baseUrl: 'http://api.test', storage, fetch: send, now: () => NOW });
const bearer = (call: number) =>
  new Headers(send.mock.calls[call]![1]!.headers).get('Authorization');
const refreshes = () => send.mock.calls.filter(([url]) => String(url).endsWith('/auth/refresh'));

beforeEach(() => {
  send.mockReset();
  kept = new Map();
  storage = {
    get: async (key) => kept.get(key) ?? null,
    set: async (key, value) => void kept.set(key, value),
    remove: async (key) => void kept.delete(key),
  };
});

describe('Session', () => {
  it('remembers the player after the app was closed, without a connection', async () => {
    await create().start(tokens(1));
    const next = create();
    await next.restore();
    expect(next.user).toEqual(user);
    expect(send).not.toHaveBeenCalled();
  });

  it('sends the token along, and nothing for a visitor', async () => {
    send.mockImplementation(async () => json(200, {}));
    const session = create();
    await session.fetch(get);
    expect(bearer(0)).toBeNull();
    await session.start(tokens(1));
    await session.fetch(get);
    expect(bearer(1)).toBe('Bearer access-1');
  });

  it('renews a token that ran out once, however many requests are waiting', async () => {
    send.mockImplementation(async (url) =>
      String(url).endsWith('/auth/refresh') ? json(200, tokens(2)) : json(200, {}),
    );
    const session = create();
    await session.start(tokens(1, 0));
    await Promise.all([session.fetch(get), session.fetch(get), session.fetch(get)]);
    expect(refreshes()).toHaveLength(1);
    expect(send.mock.calls.slice(1).map((_, i) => bearer(i + 1))).toEqual(
      Array(3).fill('Bearer access-2'),
    );
    expect(kept.get('moulballon_tokens')).toContain('refresh-2');
  });

  it('renews and sends again when the server refuses the token', async () => {
    send.mockImplementation(async (url, init) => {
      if (String(url).endsWith('/auth/refresh')) return json(200, tokens(2));
      return new Headers(init!.headers).get('Authorization') === 'Bearer access-2'
        ? json(200, { ok: true })
        : json(401, {});
    });
    const session = create();
    await session.start(tokens(1));
    const [a, b] = await Promise.all([session.fetch(get), session.fetch(get)]);
    expect([a.status, b.status]).toEqual([200, 200]);
    expect(refreshes()).toHaveLength(1);
  });

  it('signs the player out only when the server no longer knows the session', async () => {
    const session = create();
    await session.start(tokens(1, 0));
    send.mockRejectedValueOnce(new TypeError('Network request failed'));
    await expect(session.fetch(get)).rejects.toThrow();
    expect(session.user).toEqual(user);

    send.mockImplementation(async () => json(503, {}));
    await session.fetch(get);
    expect(session.user).toEqual(user);

    send.mockImplementation(async () => json(401, {}));
    await session.fetch(get);
    expect(session.user).toBeNull();
    expect(kept.size).toBe(0);
  });

  it('gives up on a server that never answers', async () => {
    send.mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) =>
          init!.signal!.addEventListener('abort', () => reject(new Error('aborted'))),
        ),
    );
    const session = new Session({ baseUrl: '', storage, fetch: send, timeout: 5 });
    await expect(session.fetch(get)).rejects.toThrow('aborted');
  });

  it('signs out on this phone even when the server is out of reach', async () => {
    send.mockRejectedValue(new TypeError('Network request failed'));
    const session = create();
    await session.start(tokens(1));
    await session.end();
    expect(session.user).toBeNull();
    expect(kept.size).toBe(0);
    expect(String(send.mock.calls[0]![0])).toBe('http://api.test/v1/auth/logout');
  });
});
