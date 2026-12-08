import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('githubApi', () => {
  it('should target the configured repository with the token', async () => {
    vi.stubEnv('GITHUB_USER', 'octocat');
    vi.stubEnv('GITHUB_REPO', 'hello-world');
    vi.stubEnv('GITHUB_TOKEN', 'secret');

    const { githubApi } = await import('src/api/githubApi');

    expect(githubApi.defaults.baseURL).toBe('https://api.github.com/repos/octocat/hello-world');
    expect(githubApi.defaults.headers.Authorization).toBe('token secret');
  });
});
