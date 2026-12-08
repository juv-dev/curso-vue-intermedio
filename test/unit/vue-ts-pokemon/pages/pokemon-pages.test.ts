import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils';
import { createMemoryHistory, createRouter } from 'vue-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '@/App.vue';
import PokemonLayout from '@/pokemons/layouts/PokemonLayout.vue';
import PokemonById from '@/pokemons/pages/PokemonById.vue';
import PokemonList from '@/pokemons/pages/PokemonList.vue';
import PokemonListNative from '@/pokemons/pages/PokemonListNative.vue';
import { getPokemonByID, getPokemons } from '@/pokemons/helpers/get-pokemons';
import store from '@/store/store';
import { createTestQueryClient, queryPlugin } from '@mocks/query';

vi.mock('@/pokemons/helpers/get-pokemons');

const pokemons = [
  { id: 1, name: 'bulbasaur', frontSprite: 'bulbasaur.png' },
  { id: 2, name: 'ivysaur', frontSprite: 'ivysaur.png' },
];

const stubs = { RouterLink: RouterLinkStub, PokemonCardList: true };

const memoryRouter = (path = '/') =>
  createRouter({
    history: createMemoryHistory(),
    routes: [
      { path, component: { template: '<div />' } },
      { path: '/pokemons/by/:id', name: 'pokemon-id', component: { template: '<div />' } },
    ],
  });

describe('pokemon pages', () => {
  beforeEach(() => {
    vi.mocked(getPokemons).mockReset();
    vi.mocked(getPokemonByID).mockReset();
  });

  describe('PokemonById', () => {
    const mountPage = async (id: string) => {
      const queryClient = createTestQueryClient();
      const router = memoryRouter('/pokemons/by/:id');
      await router.push(`/pokemons/by/${id}`);
      const wrapper = mount(PokemonById, {
        global: { plugins: [router, queryPlugin(queryClient)] },
      });
      return { wrapper, queryClient };
    };

    it('should show the loading state and then the pokemon', async () => {
      vi.mocked(getPokemonByID).mockResolvedValue(pokemons[0]);
      const { wrapper } = await mountPage('1');

      expect(wrapper.find('h1').text()).toBe('Loading..');
      await vi.waitFor(() => expect(wrapper.find('h1').text()).toBe('bulbasaur'));

      expect(wrapper.find('img').attributes('src')).toBe('bulbasaur.png');
    });

    it('should show the error message when the request fails', async () => {
      vi.mocked(getPokemonByID).mockRejectedValue(new Error('not found'));
      const { wrapper } = await mountPage('999');

      await vi.waitFor(() => expect(wrapper.find('h1').text()).toContain('not found'));
    });

    it('should invalidate the pokemon query from the button', async () => {
      vi.mocked(getPokemonByID).mockResolvedValue(pokemons[0]);
      const { wrapper, queryClient } = await mountPage('1');
      await vi.waitFor(() => expect(wrapper.find('h1').text()).toBe('bulbasaur'));
      const invalidate = vi.spyOn(queryClient, 'invalidateQueries');

      await wrapper.find('button').trigger('click');

      expect(invalidate).toHaveBeenCalledWith({ queryKey: ['pokemon', '1'] });
    });
  });

  describe('PokemonList', () => {
    const mountPage = () =>
      mount(PokemonList, {
        global: { plugins: [queryPlugin(createTestQueryClient())], stubs },
      });

    it('should show the count of the fetched pokemons', async () => {
      vi.mocked(getPokemons).mockResolvedValue(pokemons);
      const wrapper = mountPage();

      await vi.waitFor(() => expect(wrapper.find('h1').text()).toBe('Pokemon List - (2)'));

      expect(wrapper.findComponent({ name: 'PokemonCardList' }).props('pokemons')).toEqual(pokemons);
    });

    it('should show the error when the request fails', async () => {
      vi.mocked(getPokemons).mockRejectedValue(new Error('boom'));
      const wrapper = mountPage();

      await vi.waitFor(() => expect(wrapper.text()).toContain('boom'));
    });
  });

  describe('PokemonListNative', () => {
    const mountPage = () =>
      mount(PokemonListNative, {
        global: { plugins: [queryPlugin(createTestQueryClient())], stubs },
      });

    it('should render the pokemons loaded into the store', async () => {
      vi.mocked(getPokemons).mockResolvedValue(pokemons);
      const wrapper = mountPage();

      await vi.waitFor(() =>
        expect(wrapper.find('h1').text()).toBe('Pokemon List Native - (2)'),
      );
    });

    it('should show the loading state', async () => {
      vi.mocked(getPokemons).mockResolvedValue([]);
      store.startLoadingPokemons();
      const wrapper = mountPage();

      expect(wrapper.find('h1').text()).toBe('Loading..');
      await flushPromises();
    });

    it('should show the store error message', async () => {
      vi.mocked(getPokemons).mockResolvedValue([]);
      const wrapper = mountPage();
      await flushPromises();

      store.loadPokemonFailed('store failure');
      await flushPromises();

      expect(wrapper.text()).toContain('store failure');
    });
  });

  describe('PokemonLayout and App', () => {
    it('should list only the visible child routes as secondary links', () => {
      const wrapper = mount(PokemonLayout, {
        global: { stubs: { RouterLink: RouterLinkStub, RouterView: true } },
      });

      expect(wrapper.findAllComponents(RouterLinkStub).map((link) => link.text())).toEqual([
        'Listado',
        'Listado Nativo',
        'Búsqueda',
      ]);
      expect(wrapper.find('img').exists()).toBe(false);
    });

    it('should render the app header with the main navigation', () => {
      const wrapper = mount(App, {
        global: { stubs: { RouterLink: RouterLinkStub, RouterView: true } },
      });

      expect(wrapper.find('span').text()).toBe('PokémonApp');
      expect(wrapper.findAllComponents(RouterLinkStub)).toHaveLength(4);
    });
  });
});
