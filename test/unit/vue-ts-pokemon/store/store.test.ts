import { describe, expect, it } from 'vitest';
import store from '@/store/store';

const pokemon = { id: 1, name: 'bulbasaur', frontSprite: 'sprite.png' };

describe('pokemon store', () => {
  it('should start loading while keeping the current list and clearing errors', async () => {
    store.loadPokemonFailed('boom');

    await store.startLoadingPokemons();

    expect(store.pokemons.isLoading).toBe(true);
    expect(store.pokemons.hasError).toBe(false);
    expect(store.pokemons.errorMessage).toBeUndefined();
  });

  it('should store the loaded pokemons and their count', () => {
    store.loadedPokemons([pokemon, { ...pokemon, id: 2 }]);

    expect(store.pokemons).toEqual({
      list: [pokemon, { ...pokemon, id: 2 }],
      count: 2,
      isLoading: false,
      hasError: false,
      errorMessage: undefined,
    });
  });

  it('should flag the failure with its message', () => {
    store.loadPokemonFailed('network down');

    expect(store.pokemons.hasError).toBe(true);
    expect(store.pokemons.isLoading).toBe(false);
    expect(store.pokemons.errorMessage).toBe('network down');
  });
});
