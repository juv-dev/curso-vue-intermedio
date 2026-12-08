import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { createMemoryHistory, createRouter } from 'vue-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { githubApi } from 'src/api/githubApi';
import FilterSelector from 'src/issues/components/filter-selector/FilterSelector.vue';
import LabelSelector from 'src/issues/components/filter-selector/LabelSelector.vue';
import StateSelector from 'src/issues/components/filter-selector/StateSelector.vue';
import IssueCard from 'src/issues/components/issue-list/IssueCard.vue';
import IssueList from 'src/issues/components/issue-list/IssueList.vue';
import NewIssueDialog from 'src/issues/components/NewIssueDialog.vue';
import { State } from 'src/issues/interfaces/issue';
import { useIssuesStore } from 'src/stores/issues';
import { buildIssue, labelsData } from '@mocks/issues.data';
import { createTestQueryClient, queryPlugin } from '@mocks/query';
import { quasarGlobal } from '@mocks/quasar';

vi.mock('src/api/githubApi', async () => (await import('@mocks/github-api')).githubApiMock());
vi.mock('md-editor-v3', async () => {
  const { defineComponent, h } = await import('vue');
  return {
    MdEditor: defineComponent({
      props: { modelValue: { type: String, default: '' } },
      emits: ['update:modelValue'],
      setup: (props, { emit }) => () =>
        h('textarea', {
          class: 'md-editor',
          value: props.modelValue,
          onInput: (event: Event) => emit('update:modelValue', (event.target as HTMLTextAreaElement).value),
        }),
    }),
  };
});

const api = vi.mocked(githubApi);

const mountWith = (component: object, options: Record<string, unknown> = {}) => {
  const queryClient = createTestQueryClient();
  const pinia = createPinia();
  setActivePinia(pinia);
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:pathMatch(.*)*', component: { template: '<div />' } }],
  });
  const wrapper = mount(component, {
    ...options,
    global: {
      components: quasarGlobal.components,
      directives: quasarGlobal.directives,
      plugins: [...quasarGlobal.plugins, pinia, router, queryPlugin(queryClient)],
    },
  });
  return { wrapper: wrapper as unknown as VueWrapper, queryClient };
};

describe('issue components', () => {
  beforeEach(() => {
    api.mockReset();
    api.get.mockReset();
    api.post.mockReset();
  });

  describe('StateSelector', () => {
    it('should change the state of the store from the toggle', async () => {
      const { wrapper } = mountWith(StateSelector);
      const store = useIssuesStore();
      expect(store.state).toBe(State.All);

      const buttons = wrapper.findAll('button');
      await buttons[2].trigger('click');

      expect(buttons.map((button) => button.text())).toEqual(['All', 'Open', 'Closed']);
      expect(store.state).toBe(State.Closed);
    });
  });

  describe('LabelSelector', () => {
    it('should show the spinner while the labels load', () => {
      api.mockReturnValue(new Promise(() => undefined));
      const { wrapper } = mountWith(LabelSelector);

      expect(wrapper.findComponent({ name: 'LoaderSpinner' }).exists()).toBe(true);
    });

    it('should list the labels and toggle the clicked one', async () => {
      api.mockResolvedValue({ data: labelsData });
      const { wrapper } = mountWith(LabelSelector);
      await vi.waitFor(() => expect(wrapper.findAllComponents({ name: 'QChip' })).toHaveLength(2));
      const chips = wrapper.findAllComponents({ name: 'QChip' });

      expect(chips[0].props('outline')).toBe(true);
      await chips[0].trigger('click');

      expect(useIssuesStore().labels).toEqual(['bug']);
      expect(wrapper.findAllComponents({ name: 'QChip' })[0].props('outline')).toBe(false);
    });
  });

  describe('FilterSelector', () => {
    it('should combine the state and label selectors', () => {
      api.mockReturnValue(new Promise(() => undefined));
      const { wrapper } = mountWith(FilterSelector);

      expect(wrapper.findComponent(StateSelector).exists()).toBe(true);
      expect(wrapper.findComponent(LabelSelector).exists()).toBe(true);
    });
  });

  describe('IssueCard and IssueList', () => {
    it('should render an open issue with its author, labels and markdown body', () => {
      const { wrapper } = mountWith(IssueCard, { props: { issue: buildIssue() } });

      expect(wrapper.text()).toContain('Fix the login bug');
      expect(wrapper.text()).toContain('Open');
      expect(wrapper.text()).toContain('years ago');
      expect(wrapper.find('img').attributes('src')).toBe('https://example.com/avatar.png');
      expect(wrapper.find('strong').text()).toBe('bold');
      const chips = wrapper.findAllComponents({ name: 'QChip' }).map((chip) => chip.text());
      expect(chips[0]).toContain('Open');
      expect(chips.slice(1)).toEqual(['bug', 'docs']);
    });

    it('should render a closed issue without body', () => {
      const { wrapper } = mountWith(IssueCard, {
        props: { issue: buildIssue({ state: State.Closed, body: null, labels: [] }) },
      });

      expect(wrapper.text()).toContain('Closed');
      expect(wrapper.text()).not.toContain('Open');
    });

    it('should seed the issue cache when the mouse enters the card', async () => {
      const { wrapper, queryClient } = mountWith(IssueCard, {
        props: { issue: buildIssue({ number: 33 }) },
      });

      await wrapper.findComponent({ name: 'QCard' }).trigger('mouseenter');

      expect(queryClient.getQueryData(['issue', 33])).toMatchObject({ number: 33 });
    });

    it('should render one card per issue', () => {
      const { wrapper } = mountWith(IssueList, {
        props: { issues: [buildIssue({ id: 1, number: 1 }), buildIssue({ id: 2, number: 2 })] },
      });

      expect(wrapper.findAllComponents(IssueCard)).toHaveLength(2);
    });
  });

  describe('NewIssueDialog', () => {
    const mountDialog = async (isOpen = true) => {
      const mounted = mountWith(NewIssueDialog, {
        props: { isOpen: false, labels: ['bug', 'docs'] },
        attachTo: document.body,
      });
      if (isOpen) await mounted.wrapper.setProps({ isOpen: true });
      return mounted;
    };

    it('should open the dialog from the prop', async () => {
      const { wrapper } = await mountDialog(false);
      const dialog = () => wrapper.findComponent({ name: 'QDialog' });
      expect(dialog().props('modelValue')).toBe(false);

      await wrapper.setProps({ isOpen: true });

      expect(dialog().props('modelValue')).toBe(true);
      wrapper.unmount();
    });

    it('should create the issue, reset the form and close', async () => {
      api.post.mockResolvedValue({ data: buildIssue() });
      const { wrapper } = await mountDialog();
      await flushPromises();

      const title = document.body.querySelector<HTMLInputElement>('input[placeholder="Title"]')!;
      title.value = 'Brand new';
      title.dispatchEvent(new Event('input'));
      const body = document.body.querySelector<HTMLTextAreaElement>('.md-editor')!;
      body.value = 'Details';
      body.dispatchEvent(new Event('input'));
      await flushPromises();
      document.body.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();

      await vi.waitFor(() => expect(wrapper.emitted('onClose')).toHaveLength(1));
      expect(api.post).toHaveBeenCalledWith('/issues', {
        title: 'Brand new',
        body: 'Details',
        labels: [],
      });
      await flushPromises();
      expect(title.value).toBe('');
      wrapper.unmount();
    });

    it('should not create the issue without a title', async () => {
      const { wrapper } = await mountDialog();
      await flushPromises();

      document.body.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
      await flushPromises();

      expect(api.post).not.toHaveBeenCalled();
      expect(document.body.textContent).toContain('Field is required');
      wrapper.unmount();
    });

    it('should close from the cancel button', async () => {
      const { wrapper } = await mountDialog();
      await flushPromises();
      const cancel = [...document.body.querySelectorAll('button')].find(
        (button) => button.textContent?.includes('Cancel'),
      )!;

      cancel.click();
      await flushPromises();

      expect(wrapper.emitted('onClose')).toHaveLength(1);
      wrapper.unmount();
    });
  });
});
