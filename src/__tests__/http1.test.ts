import { beforeEach, describe, expect, it, vi } from 'vitest';

const { agents, fetchMock } = vi.hoisted(() => ({
  agents: [] as Record<string, unknown>[],
  fetchMock: vi.fn(async (_url: string, _init: { dispatcher?: unknown }) => new Response('{}', { status: 200 })),
}));
vi.mock('undici', () => ({
  Agent: class {
    options: Record<string, unknown>;
    constructor(options: Record<string, unknown>) {
      this.options = options;
      agents.push(options);
    }
  },
  fetch: fetchMock,
}));

describe('the connection to PRTG', () => {
  beforeEach(() => {
    vi.resetModules();
    agents.length = 0;
    fetchMock.mockClear();
  });

  it.each([
    [true, { allowH2: false, connect: { rejectUnauthorized: false } }],
    [false, { allowH2: false }],
  ])('stays on HTTP/1.1 (accept self-signed: %s)', async (acceptSelfSigned, expected) => {
    const { request } = await import('../client.js');
    await request({ base: 'https://prtg.example.local', token: 'test-token', acceptSelfSigned, timeZone: 'UTC' }, 'status.json');
    await request({ base: 'https://prtg.example.local', token: 'test-token', acceptSelfSigned, timeZone: 'UTC' }, 'status.json');
    expect(agents).toEqual([expected]);
    expect(fetchMock.mock.calls[0][1].dispatcher).toMatchObject({ options: expected });
  });
});
