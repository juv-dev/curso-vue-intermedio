import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { createMemoryHistory, createRouter } from 'vue-router';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { githubApi } from 'src/api/githubApi';
import IssuePage from 'src/issues/pages/IssuePage.vue';
import ListPage from 'src/issues/pages/ListPage.vue';
import { buildIssue, labelsData } from '@mocks/issues.data';
import { createTestQueryClient, queryPlugin } from '@mocks/query';
import { quasarGlobal } from '@mocks/quasar';

vi.mock('src/api/githubApi', async () => (await import('@mocks/github-api')).githubApiMock());
vi.mock('md-editor-v3', () => ({ MdEditor: { render: () => null } }));

const api = vi.mocked(githubApi);

const mountPage = async (component: object, path = '/') => {
  const pinia = createPinia();
  setActivePinia(pinia);
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/issue/:id', component }, { path: '/', component }],
  });
  await router.push(path);
  return mount(component, {
    global: {
      components: quasarGlobal.components,
      directives: quasarGlobal.directives,
      plugins: [...quasarGlobal.plugins, pinia, router, queryPlugin(createTestQueryClient())],
    },
  });
};

describe('issue pages', () => {
  beforeAll(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
  });

  beforeEach(() => {
    api.mockReset();
    api.get.mockReset();
    api.mockResolvedValue({ data: labelsData });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('ListPage', () => {
    it('should show a loader and then the fetched issues', async () => {
      api.get.mockResolvedValue({
        data: [buildIssue({ id: 1, number: 1, title: 'First' }), buildIssue({ id: 2, number: 2, title: 'Second' })],
      });
      const wrapper = await mountPage(ListPage);

      expect(wrapper.text()).toContain('GitHub Issues');
      expect(wrapper.findAllComponents({ name: 'LoaderSpinner' }).length).toBeGreaterThan(0);
      await vi.waitFor(() => expect(wrapper.findAllComponents({ name: 'IssueCard' })).toHaveLength(2));

      expect(wrapper.text()).toContain('First');
      expect(wrapper.text()).toContain('Second');
    });

    it('should open the new issue dialog from the floating button', async () => {
      api.get.mockResolvedValue({ data: [] });
      const wrapper = await mountPage(ListPage);
      await vi.waitFor(() => expect(wrapper.findComponent({ name: 'NewIssueDialog' }).exists()).toBe(true));
      const dialog = () => wrapper.findComponent({ name: 'NewIssueDialog' });
      expect(dialog().props('isOpen')).toBe(false);

      await wrapper.findComponent({ name: 'FloatingButtons' }).find('button').trigger('click');

      expect(dialog().props('isOpen')).toBe(true);
      await vi.waitFor(() => expect(dialog().props('labels')).toEqual(['bug', 'docs']));
    });

    it('should close the dialog when it asks to', async () => {
      api.get.mockResolvedValue({ data: [] });
      const wrapper = await mountPage(ListPage);
      await vi.waitFor(() => expect(wrapper.findComponent({ name: 'NewIssueDialog' }).exists()).toBe(true));
      await wrapper.findComponent({ name: 'FloatingButtons' }).find('button').trigger('click');

      wrapper.findComponent({ name: 'NewIssueDialog' }).vm.$emit('onClose');
      await wrapper.vm.$nextTick();

      expect(wrapper.findComponent({ name: 'NewIssueDialog' }).props('isOpen')).toBe(false);
    });
  });

  describe('IssuePage', () => {
    it('should show the issue and its comments once loaded', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout'] });
      api.get.mockImplementation(async (url: string) => ({
        data: url.endsWith('/comments')
          ? [buildIssue({ id: 50, number: 50, title: 'A comment' })]
          : buildIssue({ title: 'Main issue' }),
      }));
      const wrapper = await mountPage(IssuePage, '/issue/7');

      expect(wrapper.findAllComponents({ name: 'LoaderSpinner' })).toHaveLength(2);
      await vi.advanceTimersByTimeAsync(2000);
      await vi.waitFor(() => expect(wrapper.text()).toContain('Comments (1)'));

      expect(wrapper.text()).toContain('Main issue');
      expect(wrapper.text()).toContain('A comment');
      expect(api.get).toHaveBeenCalledWith('/issues/7');
    });

    it('should say the issue was not found when it is empty', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout'] });
      api.get.mockResolvedValue({ data: null });
      const wrapper = await mountPage(IssuePage, '/issue/404');

      await vi.advanceTimersByTimeAsync(2000);

      await vi.waitFor(() => expect(wrapper.text()).toContain('Issue with ID 404 not found'));
    });
  });
});
