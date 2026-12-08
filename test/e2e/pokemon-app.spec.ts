import { expect, test } from '@playwright/test';
import { pokemonListResponse, pokemonResponse } from '../__mocks__/pokemon.data';

const names = ['bulbasaur', 'ivysaur'];

test.beforeEach(async ({ page }) => {
  await page.route('**/pokeapi.co/api/v2/pokemon?limit=45', (route) =>
    route.fulfill({ json: pokemonListResponse(names) }),
  );
  await page.route(/pokeapi\.co\/api\/v2\/pokemon\/\d+\/?$/, (route) => {
    const id = Number(route.request().url().match(/pokemon\/(\d+)/)?.[1]);
    return route.fulfill({ json: pokemonResponse(id, names[id - 1] ?? `pokemon-${id}`) });
  });
  await page.route(/raw\.githubusercontent\.com/, (route) => route.abort());
});

test('should greet on the home page and list the main links', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Hola Mundo' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Counter' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Pokémons' })).toBeVisible();
});

test('should add one to the counter on every click', async ({ page }) => {
  await page.goto('/counter');
  await expect(page.getByRole('heading', { name: 'Counter View: 5' })).toBeVisible();

  await page.getByRole('button', { name: '+1' }).click();
  await page.getByRole('button', { name: '+1' }).click();

  await expect(page.getByRole('heading', { name: 'Counter View: 7' })).toBeVisible();
});

test('should replace the initial pokemons with the fetched list', async ({ page }) => {
  await page.goto('/pokemons');

  await expect(page).toHaveURL(/\/pokemons\/list$/);
  await expect(page.getByRole('heading', { name: 'Pokemon List - (3)' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Pokemon List - (2)' })).toBeVisible({
    timeout: 15_000,
  });
  await expect(page.locator('.pokemon-card')).toHaveCount(2);
});

test('should open the detail of a pokemon from its card', async ({ page }) => {
  await page.goto('/pokemons/list');

  await page.locator('.pokemon-card', { hasText: 'bulbasaur' }).click();

  await expect(page).toHaveURL(/\/pokemons\/by\/1$/);
  await expect(page.getByRole('heading', { name: 'bulbasaur' })).toBeVisible();
});

test('should send unknown routes back home', async ({ page }) => {
  await page.goto('/this-route-does-not-exist');

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'Hola Mundo' })).toBeVisible();
});
