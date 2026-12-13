import { vi } from 'vitest';

export interface Call {
  method: string;
  path: string;
  query: URLSearchParams;
  body: unknown;
  token: string | null;
}

type Reply = { status?: number; body?: unknown };
type Handler = Reply | ((call: Call) => Reply);

/** Replaces `fetch` with an in-memory API keyed by "METHOD /path". */
export function fakeApi(routes: Record<string, Handler>) {
  const calls: Call[] = [];

  vi.stubGlobal('fetch', async (input: string, init: RequestInit = {}) => {
    const url = new URL(input, 'http://localhost');
    const headers = new Headers(init.headers);
    const call: Call = {
      method: init.method ?? 'GET',
      path: url.pathname,
      query: url.searchParams,
      body: init.body ? JSON.parse(init.body as string) : undefined,
      token: headers.get('Authorization'),
    };
    calls.push(call);

    const handler = routes[`${call.method} ${call.path}`];
    if (!handler) throw new Error(`Unexpected request: ${call.method} ${call.path}`);
    const { status = 200, body } = typeof handler === 'function' ? handler(call) : handler;
    return new Response(status === 204 ? null : JSON.stringify(body), { status });
  });

  return {
    calls,
    find: (method: string, path: string) =>
      calls.filter((c) => c.method === method && c.path === path),
  };
}
