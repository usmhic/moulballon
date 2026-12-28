import type { Session as Tokens, User } from '#lib/api/types.js';

/** What the session needs from the phone, so tests can stand in for it. */
export interface SessionStorage {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

export interface SessionOptions {
  baseUrl: string;
  storage: SessionStorage;
  fetch?: typeof globalThis.fetch;
  now?: () => number;
  /** How long to wait for an answer, in milliseconds. */
  timeout?: number;
}

/** A request as openapi-fetch prepares it, kept plain so it can be sent a second time. */
export interface PlainRequest {
  url: string;
  method: string;
  headers: Headers;
  body?: BodyInit | null;
}

type Saved = Pick<Tokens, 'accessToken' | 'refreshToken' | 'expiresAt'>;

const TOKENS = 'moulballon_tokens';
const USER = 'moulballon_user';
/** Renew a little early, so a token does not run out on its way to the server. */
const EARLY = 30_000;

/**
 * The player's sign-in on this phone. The API's access tokens last minutes and each refresh token
 * works once, so requests that need a new token at the same time share one refresh.
 */
export class Session {
  user: User | null = null;
  private tokens: Saved | null = null;
  private refreshing: Promise<void> | null = null;
  private readonly listeners = new Set<() => void>();
  private readonly send: typeof globalThis.fetch;
  private readonly now: () => number;

  constructor(private readonly options: SessionOptions) {
    this.send = options.fetch ?? ((input, init) => globalThis.fetch(input, init));
    this.now = options.now ?? Date.now;
  }

  /** Reads what the phone kept. Works without a connection. */
  async restore(): Promise<void> {
    const { storage } = this.options;
    try {
      const [tokens, user] = await Promise.all([storage.get(TOKENS), storage.get(USER)]);
      if (tokens && user) {
        this.tokens = JSON.parse(tokens) as Saved;
        this.user = JSON.parse(user) as User;
      }
    } catch {
      // Unreadable, for example after a phone was restored from a backup: sign in again.
      this.tokens = null;
      this.user = null;
    }
    this.changed();
  }

  async start(session: Tokens): Promise<void> {
    await this.keep(session);
  }

  /** The profile changed. */
  async setUser(user: User): Promise<void> {
    if (!this.tokens) return;
    this.user = user;
    this.changed();
    await this.options.storage.set(USER, JSON.stringify(user));
  }

  /** Forgets the player here, then tells the server, which may be out of reach. */
  async end(): Promise<void> {
    const token = this.tokens?.refreshToken;
    await this.forget();
    if (!token) return;
    await this.request({
      url: `${this.options.baseUrl}/v1/auth/logout`,
      method: 'POST',
      headers: new Headers({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ refreshToken: token }),
    }).catch(() => undefined);
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getUser = (): User | null => this.user;

  /** Sends a request as the player, renewing the token first when it ran out. */
  async fetch(request: PlainRequest): Promise<Response> {
    if (this.tokens && Date.parse(this.tokens.expiresAt) - EARLY <= this.now())
      await this.refresh();
    const token = this.tokens?.accessToken;
    const response = await this.request(request, token);
    if (response.status !== 401 || !token) return response;
    // Refused all the same, for example because the phone's clock is wrong. Another request may
    // have renewed the token while this one was on its way.
    if (this.tokens?.accessToken === token) await this.refresh();
    const renewed = (this.tokens as Saved | null)?.accessToken;
    return renewed && renewed !== token ? this.request(request, renewed) : response;
  }

  private refresh(): Promise<void> {
    this.refreshing ??= this.renew().finally(() => {
      this.refreshing = null;
    });
    return this.refreshing;
  }

  private async renew(): Promise<void> {
    const before = this.tokens;
    if (!before) return;
    const response = await this.request({
      url: `${this.options.baseUrl}/v1/auth/refresh`,
      method: 'POST',
      headers: new Headers({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ refreshToken: before.refreshToken }),
    });
    // Signed out, or in again, in the meantime.
    if (this.tokens !== before) return;
    if (response.ok) await this.keep((await response.json()) as Tokens);
    else if (response.status === 401 || response.status === 403) await this.forget();
    // Any other answer is the server's trouble, not a reason to sign someone out.
  }

  private async request(request: PlainRequest, token?: string): Promise<Response> {
    const headers = new Headers(request.headers);
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), this.options.timeout ?? 20_000);
    try {
      return await this.send(request.url, {
        method: request.method,
        headers,
        body: request.body ?? undefined,
        signal: abort.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  private async keep({ accessToken, refreshToken, expiresAt, user }: Tokens): Promise<void> {
    this.tokens = { accessToken, refreshToken, expiresAt };
    this.user = user;
    this.changed();
    await this.options.storage.set(TOKENS, JSON.stringify(this.tokens));
    await this.options.storage.set(USER, JSON.stringify(user));
  }

  private async forget(): Promise<void> {
    this.tokens = null;
    this.user = null;
    this.changed();
    await this.options.storage.remove(TOKENS);
    await this.options.storage.remove(USER);
  }

  private changed(): void {
    for (const listener of this.listeners) listener();
  }
}
