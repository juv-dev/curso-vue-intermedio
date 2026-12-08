import { flushPromises, mount } from '@vue/test-utils';
import { QueryClient } from '@tanstack/vue-query';
import { createMemoryHistory, createRouter } from 'vue-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import PokemonCard from '@/pokemons/components/PokemonCard.vue';
import PokemonCardList from '@/pokemons/components/PokemonCardList.vue';
import { getPokemonByID } from '@/pokemons/helpers/get-pokemons';
import { createTestQueryClient, queryPlugin } from '@mocks/query';

vi.mock('@/pokemons/helpers/get-pokemons');

const pokemons = [
  { id: 1, name: 'bulbasaur', frontSprite: 'bulbasaur.png' },
  { id: 2, name: 'ivysaur', frontSprite: 'ivysaur.png' },
];

const buildRouter = () =>
  createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { path: '/pokemons/by/:id', name: 'pokemon-id', component: { template: '<div />' } },
    ],
  });

describe('PokemonCard', () => {
  let queryClient: QueryClient;
  let router: ReturnType<typeof buildRouter>;

  const mountCard = (component: typeof PokemonCard | typeof PokemonCardList, props: object) =>
    mount(component as typeof PokemonCard, {
      props: props as { pokemon: (typeof pokemons)[number] },
      global: { plugins: [router, queryPlugin(queryClient)] },
    });

  beforeEach(async () => {
    queryClient = createTestQueryClient();
    router = buildRouter();
    await router.push('/');
    vi.mocked(getPokemonByID).mockReset();
  });

  it('should render the name and the sprite', () => {
    const wrapper = mountCard(PokemonCard, { pokemon: pokemons[0] });

    expect(wrapper.find('h3').text()).toBe('bulbasaur');
    expect(wrapper.find('img').attributes()).toMatchObject({
      src: 'bulbasaur.png',
      alt: 'bulbasaur',
    });
  });

  it('should navigate to the pokemon page on click', async () => {
    const wrapper = mountCard(PokemonCard, { pokemon: pokemons[1] });

    await wrapper.trigger('click');
    await flushPromises();

    expect(router.currentRoute.value.fullPath).toBe('/pokemons/by/2');
  });

  it('should prefetch the pokemon when the mouse enters', async () => {
    vi.mocked(getPokemonByID).mockResolvedValue(pokemons[0]);
    const wrapper = mountCard(PokemonCard, { pokemon: pokemons[0] });

    await wrapper.trigger('mouseenter');
    await flushPromises();

    expect(getPokemonByID).toHaveBeenCalledWith('1');
    expect(queryClient.getQueryData(['pokemon', '1'])).toEqual(pokemons[0]);
  });

  it('should render one card per pokemon in the list', () => {
    const wrapper = mountCard(PokemonCardList, { pokemons });

    expect(wrapper.findAll('.pokemon-card')).toHaveLength(2);
    expect(wrapper.text()).toContain('ivysaur');
  });
});
