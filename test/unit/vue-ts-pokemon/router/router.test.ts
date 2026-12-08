import { describe, expect, it } from 'vitest';
import router from '@/router';
import { pokemonRoute } from '@/pokemons/router';

describe('pokemon routes', () => {
  it('should expose the pokemon children with their titles', () => {
    expect(pokemonRoute.children?.map(({ name }) => name)).toEqual([
      'pokemon-id',
      'pokemon-list',
      'pokemon-list-native',
      'pokemon-search',
    ]);
  });

  it('should resolve the lazy components of every pokemon route', async () => {
    const components = await Promise.all([
      (pokemonRoute.component as () => Promise<unknown>)(),
      ...(pokemonRoute.children ?? []).map((child) =>
        (child.component as () => Promise<unknown>)(),
      ),
    ]);

    expect(components).toHaveLength(5);
    expect(components.every(Boolean)).toBe(true);
  });
});

describe('app router', () => {
  it('should resolve the main routes by name', () => {
    expect(router.resolve({ name: 'home' }).path).toBe('/');
    expect(router.resolve({ name: 'about' }).path).toBe('/about');
    expect(router.resolve({ name: 'counter' }).path).toBe('/counter');
    expect(router.resolve({ name: 'pokemon-id', params: { id: 7 } }).path).toBe('/pokemons/by/7');
  });

  it('should redirect the pokemons root to the list', async () => {
    await router.push('/pokemons');

    expect(router.currentRoute.value.fullPath).toBe('/pokemons/list');
  });

  it('should redirect unknown paths to home', async () => {
    await router.push('/does-not-exist');

    expect(router.currentRoute.value.name).toBe('home');
  });

  it('should load the counter view lazily', async () => {
    await router.push('/counter');

    expect(router.currentRoute.value.name).toBe('counter');
    expect(router.currentRoute.value.matched[0].components?.default).toBeDefined();
  });
});
