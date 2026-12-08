import { describe, expect, it } from 'vitest';
import pokemonApi from '@/pokemons/api/pokemonApi';
import { intialPokemons } from '@/pokemons/data/initial-pokemons';
import { routerLinks } from '@/router/list-routes';

describe('pokemon static configuration', () => {
  it('should point the api client at the pokeapi base url', () => {
    expect(pokemonApi.defaults.baseURL).toBe('https://pokeapi.co/api/v2');
  });

  it('should ship three initial pokemons with sprites', () => {
    expect(intialPokemons.map(({ name }) => name)).toEqual(['bulbasaur', 'ivysaur', 'venusaur']);
    expect(intialPokemons.every(({ frontSprite }) => frontSprite.endsWith('.png'))).toBe(true);
  });

  it('should list the main navigation links as visible', () => {
    expect(routerLinks.map(({ path }) => path)).toEqual(['/', '/about', '/counter', '/pokemons']);
    expect(routerLinks.every(({ visible }) => visible)).toBe(true);
  });
});
