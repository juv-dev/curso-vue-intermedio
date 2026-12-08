import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { createMemoryHistory, createRouter } from 'vue-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import clientsApi from '@/api/clients-api';
import ClientList from '@/clients/components/ClientList.vue';
import PaginationNumbers from '@/clients/components/PaginationNumbers.vue';
import ClientsLayout from '@/clients/layout/ClientsLayout.vue';
import ClientPage from '@/clients/pages/ClientPage.vue';
import ListPage from '@/clients/pages/ListPage.vue';
import LoadingModal from '@/shared/components/LoadingModal.vue';
import IconPinia from '@/shared/components/icons/IconPinia.vue';
import App from '@/App.vue';
import { clientsData } from '@mocks/clients.data';
import { createTestQueryClient, queryPlugin } from '@mocks/query';

const clients = [...clientsData] as never;

describe('PaginationNumbers', () => {
  const mountPagination = (currentPage: number, totalPages = 3) =>
    mount(PaginationNumbers, { props: { currentPage, totalPages } });

  it('should render previous, one button per page and next', () => {
    const buttons = mountPagination(2).findAll('button');

    expect(buttons.map((button) => button.text())).toEqual([
      'Anterior',
      '1',
      '2',
      '3',
      'Siguiente',
    ]);
  });

  it('should highlight the current page', () => {
    const active = mountPagination(2).findAll('button.active');

    expect(active.map((button) => button.text())).toEqual(['2']);
  });

  it('should emit the page of the clicked number', async () => {
    const wrapper = mountPagination(1);

    await wrapper.findAll('button')[3].trigger('click');

    expect(wrapper.emitted('pageChanged')).toEqual([[3]]);
  });

  it('should emit the previous and next pages', async () => {
    const wrapper = mountPagination(2);
    const buttons = wrapper.findAll('button');

    await buttons[0].trigger('click');
    await buttons[buttons.length - 1].trigger('click');

    expect(wrapper.emitted('pageChanged')).toEqual([[1], [3]]);
  });

  it('should disable previous on the first page and next on the last', () => {
    const first = mountPagination(1).findAll('button');
    const last = mountPagination(3).findAll('button');

    expect(first[0].attributes('disabled')).toBeDefined();
    expect(first[first.length - 1].attributes('disabled')).toBeUndefined();
    expect(last[last.length - 1].attributes('disabled')).toBeDefined();
  });

  it('should rebuild the numbers when the total changes', async () => {
    const wrapper = mountPagination(1, 2);

    await wrapper.setProps({ totalPages: 4 });

    expect(wrapper.findAll('button')).toHaveLength(6);
  });
});

describe('static client components', () => {
  it('should link every client to its detail route', () => {
    const wrapper = mount(ClientList, {
      props: { clients },
      global: { stubs: { RouterLink: RouterLinkStub } },
    });

    const links = wrapper.findAllComponents(RouterLinkStub);
    expect(links.map((link) => link.text())).toEqual(['Ada Lovelace', 'Alan Turing']);
    expect(links[1].props('to')).toEqual({ name: 'client-id', params: { id: 2 } });
  });

  it('should render the layout title with its nested view', () => {
    const wrapper = mount(ClientsLayout, { global: { stubs: { RouterView: true } } });

    expect(wrapper.find('h1').text()).toBe('Clientes');
    expect(wrapper.findComponent({ name: 'RouterView' }).exists()).toBe(true);
  });

  it('should render the loading modal and the pinia logo', () => {
    expect(mount(LoadingModal).text()).toContain('Loading...');
    expect(mount(IconPinia).find('svg.pinia-container').exists()).toBe(true);
  });

  it('should render the app navigation', () => {
    const wrapper = mount(App, {
      global: { stubs: { RouterLink: RouterLinkStub, RouterView: true } },
    });

    expect(wrapper.findAllComponents(RouterLinkStub).map((link) => link.text())).toEqual([
      'Counter Options',
      'Counter Setup',
      'Clientes',
    ]);
  });
});

describe('client pages', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('should list the clients of the first page and hide the loader afterwards', async () => {
    vi.spyOn(clientsApi, 'get').mockResolvedValue({ data: clientsData });
    const wrapper = mount(ListPage, {
      global: {
        plugins: [createPinia(), queryPlugin(createTestQueryClient())],
        stubs: { RouterLink: RouterLinkStub },
      },
    });

    expect(wrapper.findComponent(LoadingModal).exists()).toBe(true);
    await vi.waitFor(() => expect(wrapper.findAll('li')).toHaveLength(2));

    expect(wrapper.findComponent(LoadingModal).exists()).toBe(false);
  });

  it('should request another page from the pagination', async () => {
    const get = vi.spyOn(clientsApi, 'get').mockResolvedValue({ data: clientsData });
    const wrapper = mount(ListPage, {
      global: {
        plugins: [createPinia(), queryPlugin(createTestQueryClient())],
        stubs: { RouterLink: RouterLinkStub },
      },
    });
    await flushPromises();

    await wrapper.findComponent(PaginationNumbers).vm.$emit('pageChanged', 2);

    await vi.waitFor(() => expect(get).toHaveBeenCalledWith('/clients?_page=2'));
  });

  describe('ClientPage', () => {
    const mountPage = async () => {
      const router = createRouter({
        history: createMemoryHistory(),
        routes: [
          { path: '/clients', component: { template: '<div />' } },
          { path: '/clients/:id', component: ClientPage },
        ],
      });
      await router.push('/clients/1');
      const wrapper = mount(ClientPage, {
        global: { plugins: [router, queryPlugin(createTestQueryClient())] },
      });
      return { wrapper, router };
    };

    it('should show the client and save the edited values', async () => {
      vi.spyOn(clientsApi, 'get').mockResolvedValue({ data: clientsData[0] });
      const put = vi.spyOn(clientsApi, 'put').mockResolvedValue({ data: clientsData[0] });
      const { wrapper } = await mountPage();
      await vi.waitFor(() => expect(wrapper.find('h1').text()).toBe('Ada Lovelace'));

      await wrapper.find('input[placeholder="Nombre"]').setValue('Ada Byron');
      await wrapper.find('input[placeholder="Dirección"]').setValue('10 Downing');
      await wrapper.find('form').trigger('submit');

      await vi.waitFor(() => expect(wrapper.text()).toContain('Guardado'));
      expect(put).toHaveBeenCalledWith(
        '/clients/1',
        expect.objectContaining({ name: 'Ada Byron', address: '10 Downing' }),
      );
    });

    it('should clear the saved message after two seconds', async () => {
      vi.spyOn(clientsApi, 'get').mockResolvedValue({ data: clientsData[0] });
      vi.spyOn(clientsApi, 'put').mockResolvedValue({ data: clientsData[0] });
      const { wrapper } = await mountPage();
      await vi.waitFor(() => expect(wrapper.find('form').exists()).toBe(true));
      vi.useFakeTimers({ toFake: ['setTimeout'] });

      await wrapper.find('form').trigger('submit');
      await vi.waitFor(() => expect(wrapper.text()).toContain('Guardado'));
      await vi.advanceTimersByTimeAsync(2000);
      vi.useRealTimers();

      await vi.waitFor(() => expect(wrapper.text()).not.toContain('Guardado'));
    });

    it('should go back to the list when the client cannot be loaded', async () => {
      vi.spyOn(clientsApi, 'get').mockRejectedValue(new Error('404'));
      const { router } = await mountPage();

      await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/clients'));
    });
  });
});
