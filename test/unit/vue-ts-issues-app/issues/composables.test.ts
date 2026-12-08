import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { githubApi } from 'src/api/githubApi';
import { State } from 'src/issues/interfaces/issue';
import useIssue from 'src/issues/composables/useIssue';
import useIssueMutation from 'src/issues/composables/useIssueMutation';
import useIssues from 'src/issues/composables/useIssues';
import useLabels from 'src/issues/composables/useLabels';
import useStore from 'src/issues/composables/useStore';
import { useIssuesStore } from 'src/stores/issues';
import { buildIssue, labelsData } from '@mocks/issues.data';
import { createTestQueryClient, queryPlugin } from '@mocks/query';

vi.mock('src/api/githubApi', async () => (await import('@mocks/github-api')).githubApiMock());

const api = vi.mocked(githubApi);

const run = <T>(composable: () => T, queryClient = createTestQueryClient()) => {
  let result!: T;
  mount(
    defineComponent({
      setup() {
        result = composable();
        return () => null;
      },
    }),
    { global: { plugins: [createPinia(), queryPlugin(queryClient)] } },
  );
  return { result, queryClient };
};

describe('issue composables', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    api.mockReset();
    api.get.mockReset();
    api.post.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('useStore', () => {
    it('should expose the labels and state of the issues store as refs', () => {
      const { result } = run(() => useStore());

      expect(result.labels.value).toEqual([]);
      expect(result.state.value).toBe(State.All);
    });
  });

  describe('useIssues', () => {
    it('should list the issues without filters, asking for ten per page', async () => {
      api.get.mockResolvedValue({ data: [buildIssue()] });
      const { result } = run(() => useIssues());

      await vi.waitFor(() => expect(result.issuesQuery.data.value).toHaveLength(1));

      const [url, config] = api.get.mock.calls[0] as [string, { params: URLSearchParams }];
      expect(url).toBe('/issues');
      expect(config.params.toString()).toBe('per_page=10');
    });

    it('should send the selected state and labels', async () => {
      api.get.mockResolvedValue({ data: [] });
      const { result } = run(() => {
        const store = useIssuesStore();
        store.state = State.Closed;
        store.labels = ['bug', 'docs'];
        return useIssues();
      });

      await vi.waitFor(() => expect(result.issuesQuery.isSuccess.value).toBe(true));

      expect((api.get.mock.calls[0][1] as { params: URLSearchParams }).params.toString()).toBe(
        'state=closed&labels=bug%2Cdocs&per_page=10',
      );
    });
  });

  describe('useLabels', () => {
    it('should fetch the labels and expose the selection', async () => {
      api.mockResolvedValue({ data: labelsData });
      const { result } = run(() => useLabels());

      await vi.waitFor(() => expect(result.labelsQuery.data.value).toHaveLength(2));

      expect(api).toHaveBeenCalledWith('/labels?per_page=100', expect.anything());
      result.toggleLabel('bug');
      expect(result.selectedLabels.value).toEqual(['bug']);
    });
  });

  describe('useIssue', () => {
    it('should load the issue and its comments after the artificial delay', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout'] });
      api.get.mockImplementation(async (url: string) => ({
        data: url.endsWith('/comments') ? [buildIssue({ id: 5 })] : buildIssue(),
      }));
      const { result } = run(() => useIssue(7));

      await vi.advanceTimersByTimeAsync(2000);
      await vi.waitFor(() => expect(result.issueQuery.data.value?.number).toBe(7));
      await vi.waitFor(() => expect(result.issueCommentsQuery.data.value).toHaveLength(1));

      expect(api.get).toHaveBeenCalledWith('/issues/7');
      expect(api.get).toHaveBeenCalledWith('/issues/7/comments');
    });

    it('should not fetch anything when autoload is off', async () => {
      const { result } = run(() => useIssue(7, { autoload: false }));

      await Promise.resolve();

      expect(api.get).not.toHaveBeenCalled();
      expect(result.issueQuery.fetchStatus.value).toBe('idle');
    });

    it('should prefetch the issue and its comments', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout'] });
      api.get.mockResolvedValue({ data: buildIssue() });
      const { result, queryClient } = run(() => useIssue(7, { autoload: false }));

      result.prefetchIssue(9);
      await vi.advanceTimersByTimeAsync(2000);

      expect(api.get).toHaveBeenCalledWith('/issues/9');
      expect(api.get).toHaveBeenCalledWith('/issues/9/comments');
      expect(queryClient.getQueryData(['issue', 9])).toBeDefined();
    });

    it('should seed the cache with a known issue', () => {
      const { result, queryClient } = run(() => useIssue(7, { autoload: false }));
      const issue = buildIssue({ number: 11 });

      result.setIssueCacheData(issue);

      expect(queryClient.getQueryData(['issue', 11])).toBe(issue);
    });
  });

  describe('useIssueMutation', () => {
    it('should create the issue with defaults and cache the result', async () => {
      const created = buildIssue({ number: 21 });
      api.post.mockResolvedValue({ data: created });
      const { result, queryClient } = run(() => useIssueMutation());
      const invalidate = vi.spyOn(queryClient, 'invalidateQueries');

      result.issueMutation.mutate({ title: 'New one' });
      await vi.waitFor(() => expect(result.issueMutation.isSuccess.value).toBe(true));

      expect(api.post).toHaveBeenCalledWith('/issues', { title: 'New one', body: '', labels: [] });
      expect(invalidate).toHaveBeenCalledWith({ queryKey: ['issues'], exact: false });
      expect(queryClient.getQueryData(['issue', 21])).toEqual(created);
    });

    it('should send the given body and labels', async () => {
      api.post.mockResolvedValue({ data: buildIssue() });
      const { result } = run(() => useIssueMutation());

      result.issueMutation.mutate({ title: 'T', body: 'B', labels: ['bug'] });
      await vi.waitFor(() => expect(result.issueMutation.isSuccess.value).toBe(true));

      expect(api.post).toHaveBeenCalledWith('/issues', { title: 'T', body: 'B', labels: ['bug'] });
    });

    it('should report the failure and not cache anything', async () => {
      api.post.mockRejectedValue(new Error('forbidden'));
      const { result, queryClient } = run(() => useIssueMutation());

      result.issueMutation.mutate({ title: 'T' });
      await vi.waitFor(() => expect(result.issueMutation.isError.value).toBe(true));

      expect(queryClient.getQueryData(['issue', 7])).toBeUndefined();
    });
  });
});
