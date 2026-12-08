import { vi } from 'vitest';

export const githubApiMock = () => ({
  githubApi: Object.assign(vi.fn(), { get: vi.fn(), post: vi.fn() }),
});
