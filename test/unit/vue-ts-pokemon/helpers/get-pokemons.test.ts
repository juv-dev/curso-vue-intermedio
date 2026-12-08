import axios from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import pokemonApi from '@/pokemons/api/pokemonApi';
import { getPokemonByID, getPokemons } from '@/pokemons/helpers/get-pokemons';
import { pokemonListResponse, pokemonResponse, pokemonSprite } from '@mocks/pokemon.data';

describe('get-pokemons', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should map every listed pokemon to id, name and sprite', async () => {
    const listSpy = vi
      .spyOn(pokemonApi, 'get')
      .mockResolvedValue({ data: pokemonListResponse(['bulbasaur', 'ivysaur']) });
    const detailSpy = vi
      .spyOn(axios, 'get')
      .mockImplementation(async (url: string) => ({
        data: url.endsWith('/1/') ? pokemonResponse(1, 'bulbasaur') : pokemonResponse(2, 'ivysaur'),
      }));

    const pending = getPokemons();
    await vi.advanceTimersByTimeAsync(4000);
    const pokemons = await pending;

    expect(listSpy).toHaveBeenCalledWith('/pokemon?limit=45');
    expect(detailSpy).toHaveBeenCalledTimes(2);
    expect(pokemons).toEqual([
      { id: 1, name: 'bulbasaur', frontSprite: pokemonSprite(1) },
      { id: 2, name: 'ivysaur', frontSprite: pokemonSprite(2) },
    ]);
  });

  it('should reject when the list request fails', async () => {
    vi.spyOn(pokemonApi, 'get').mockRejectedValue(new Error('offline'));

    const pending = getPokemons();
    const assertion = expect(pending).rejects.toThrow('offline');
    await vi.advanceTimersByTimeAsync(4000);

    await assertion;
  });

  it('should fetch a single pokemon by id', async () => {
    const spy = vi
      .spyOn(pokemonApi, 'get')
      .mockResolvedValue({ data: pokemonResponse(25, 'pikachu') });

    const pokemon = await getPokemonByID('25');

    expect(spy).toHaveBeenCalledWith('/pokemon/25');
    expect(pokemon).toEqual({ id: 25, name: 'pikachu', frontSprite: pokemonSprite(25) });
  });
});
