export const labelsData = [
  { id: 1, node_id: 'L1', url: 'u1', name: 'bug', color: 'd73a4a', default: true },
  { id: 2, node_id: 'L2', url: 'u2', name: 'docs', color: '0075ca', default: false },
];

export const buildIssue = (overrides: Record<string, unknown> = {}) =>
  ({
    id: 100,
    number: 7,
    title: 'Fix the login bug',
    state: 'open',
    comments: 3,
    created_at: '2020-01-01T00:00:00Z',
    body: '**bold** text',
    labels: labelsData,
    user: { id: 1, login: 'octocat', avatar_url: 'https://example.com/avatar.png' },
    ...overrides,
  }) as never;
