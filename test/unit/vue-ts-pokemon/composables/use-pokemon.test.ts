import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { usePokemon } from '@/pokemons/composables/usePokemon';
import { usePokemons } from '@/pokemons/composables/usePokemons';
import { usePokemons as useLocalPokemons } from '@/pokemons/composables/usePokemons.old';
import { getPokemonByID, getPokemons } from '@/pokemons/helpers/get-pokemons';
import { createTestQueryClient, queryPlugin } from '@mocks/query';

vi.mock('@/pokemons/helpers/get-pokemons');

const pokemon = { id: 25, name: 'pikachu', frontSprite: 'pikachu.png' };

const run = <T>(composable: () => T) => {
  let result!: T;
  const wrapper = mount(
    defineComponent({
      setup() {
        result = composable();
        return () => null;
      },
    }),
    { global: { plugins: [queryPlugin(createTestQueryClient())] } },
  );
  return { result, wrapper };
};

describe('pokemon composables', () => {
  beforeEach(() => {
    vi.mocked(getPokemons).mockReset();
    vi.mocked(getPokemonByID).mockReset();
  });

  it('should load a pokemon by id', async () => {
    vi.mocked(getPokemonByID).mockResolvedValue(pokemon);
    const { result } = run(() => usePokemon('25'));

    expect(result.isLoading.value).toBe(true);
    await vi.waitFor(() => expect(result.pokemon.value).toEqual(pokemon));

    expect(getPokemonByID).toHaveBeenCalledWith('25');
    expect(result.isError.value).toBe(false);
  });

  it('should expose the error when loading a pokemon fails', async () => {
    vi.mocked(getPokemonByID).mockRejectedValue(new Error('not found'));
    const { result } = run(() => usePokemon('0'));

    await vi.waitFor(() => expect(result.isError.value).toBe(true));

    expect(result.errorMessage.value?.message).toBe('not found');
  });

  it('should start with the initial pokemons and replace them with the fetched ones', async () => {
    vi.mocked(getPokemons).mockResolvedValue([pokemon]);
    const { result } = run(() => usePokemons());

    expect(result.count.value).toBe(3);
    await vi.waitFor(() => expect(result.pokemons.value).toEqual([pokemon]));

    expect(result.count.value).toBe(1);
  });

  it('should keep the initial pokemons and flag the error when the list fails', async () => {
    vi.mocked(getPokemons).mockRejectedValue(new Error('boom'));
    const { result } = run(() => usePokemons());

    await vi.waitFor(() => expect(result.isError.value).toBe(true));

    expect(result.count.value).toBe(3);
    expect(result.error.value?.message).toBe('boom');
  });

  it('should fill the shared list when the legacy composable is mounted', async () => {
    vi.mocked(getPokemons).mockResolvedValue([pokemon, { ...pokemon, id: 26 }]);
    const { result } = run(() => useLocalPokemons());

    expect(result.isLoading.value).toBe(true);
    await flushPromises();

    expect(result.isLoading.value).toBe(false);
    expect(result.count.value).toBe(2);
  });
});
