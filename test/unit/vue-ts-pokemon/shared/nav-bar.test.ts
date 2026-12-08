import { mount, RouterLinkStub } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import NavBar from '@/shared/components/NavBar.vue';
import AboutView from '@/shared/views/AboutView.vue';
import HomeView from '@/shared/views/HomeView.vue';
import PokemonSearch from '@/pokemons/pages/PokemonSearch.vue';

const links = [
  { name: 'home', path: '/', title: 'Home', visible: true },
  { name: 'hidden', path: '/hidden', title: 'Hidden', visible: false },
  { name: 'about', path: '/about', title: 'About', visible: true },
];

const mountNav = (props: object) =>
  mount(NavBar, {
    props: { links, ...props },
    global: { stubs: { RouterLink: RouterLinkStub } },
  });

describe('NavBar', () => {
  it('should render the default title, the logo and only the visible links', () => {
    const wrapper = mountNav({});

    expect(wrapper.find('span').text()).toBe('CompoApp');
    expect(wrapper.find('img.logo').exists()).toBe(true);
    expect(wrapper.findAllComponents(RouterLinkStub).map((link) => link.text())).toEqual([
      'Home',
      'About',
    ]);
  });

  it('should render a custom title', () => {
    expect(mountNav({ title: 'PokémonApp' }).find('span').text()).toBe('PokémonApp');
  });

  it('should hide the logo and the title when it is secondary', () => {
    const wrapper = mountNav({ isSecondary: true });

    expect(wrapper.find('img').exists()).toBe(false);
    expect(wrapper.find('span').exists()).toBe(false);
    expect(wrapper.findAllComponents(RouterLinkStub)).toHaveLength(2);
  });

  it('should render the static views', () => {
    expect(mount(HomeView).text()).toContain('Hola Mundo');
    expect(mount(AboutView).text()).toContain('This is an about page');
    expect(mount(PokemonSearch).text()).toContain('Pokemon Search');
  });
});
