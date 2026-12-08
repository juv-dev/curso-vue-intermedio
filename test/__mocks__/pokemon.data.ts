export const pokemonSprite = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;

export const pokemonResponse = (id: number, name: string) => ({
  id,
  name,
  sprites: { front_default: pokemonSprite(id) },
});

export const pokemonListResponse = (names: string[]) => ({
  count: names.length,
  next: '',
  previous: null,
  results: names.map((name, index) => ({
    name,
    url: `https://pokeapi.co/api/v2/pokemon/${index + 1}/`,
  })),
});
