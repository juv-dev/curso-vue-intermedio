import { mount } from '@vue/test-utils';
import { QLayout, QPageContainer } from 'quasar';
import { h } from 'vue';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import App from 'src/App.vue';
import EssentialLink from 'components/EssentialLink.vue';
import ExampleComponent from 'components/ExampleComponent.vue';
import MainLayout from 'layouts/MainLayout.vue';
import ErrorNotFound from 'pages/ErrorNotFound.vue';
import IndexPage from 'pages/IndexPage.vue';
import LoaderSpinner from 'src/shared/components/LoaderSpinner.vue';
import FloatingButtons from 'src/issues/components/FloatingButtons.vue';
import { quasarGlobal } from '@mocks/quasar';

const global = { ...quasarGlobal };

beforeAll(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

describe('LoaderSpinner', () => {
  it('should show the spinner with the loading text by default', () => {
    const wrapper = mount(LoaderSpinner, { global });

    expect(wrapper.text()).toBe('Loading');
    expect(wrapper.findComponent({ name: 'QSpinner' }).props()).toMatchObject({
      color: 'primary',
      size: '3.5rem',
      thickness: 2,
    });
  });

  it('should honour the given size and hide the text', () => {
    const wrapper = mount(LoaderSpinner, {
      props: { color: 'white', size: '1rem', thickness: 1, showText: false },
      global,
    });

    expect(wrapper.text()).toBe('');
    expect(wrapper.findComponent({ name: 'QSpinner' }).props()).toMatchObject({
      color: 'white',
      size: '1rem',
      thickness: 1,
    });
  });
});

describe('EssentialLink', () => {
  it('should render the title, the caption, the icon and the link', () => {
    const wrapper = mount(EssentialLink, {
      props: { title: 'Docs', caption: 'quasar.dev', link: 'https://quasar.dev', icon: 'school' },
      global,
    });

    expect(wrapper.text()).toContain('Docs');
    expect(wrapper.text()).toContain('quasar.dev');
    expect(wrapper.attributes('href')).toBe('https://quasar.dev');
    expect(wrapper.findComponent({ name: 'QIcon' }).exists()).toBe(true);
  });

  it('should fall back to an empty caption, no icon and a hash link', () => {
    const wrapper = mount(EssentialLink, { props: { title: 'Home' }, global });

    expect(wrapper.attributes('href')).toBe('#');
    expect(wrapper.findComponent({ name: 'QIcon' }).exists()).toBe(false);
  });
});

describe('ExampleComponent', () => {
  const props = { title: 'Todos', meta: { totalCount: 10 }, active: true };

  it('should render the todos and the counters', () => {
    const wrapper = mount(ExampleComponent, {
      props: { ...props, todos: [{ id: 1, content: 'first' }, { id: 2, content: 'second' }] },
    });

    expect(wrapper.findAll('li').map((item) => item.text())).toEqual(['1 - first', '2 - second']);
    expect(wrapper.text()).toContain('Count: 2 / 10');
    expect(wrapper.text()).toContain('Active: yes');
  });

  it('should count the clicks on the todos', async () => {
    const wrapper = mount(ExampleComponent, {
      props: { ...props, todos: [{ id: 1, content: 'first' }] },
    });

    await wrapper.find('li').trigger('click');
    await wrapper.find('li').trigger('click');

    expect(wrapper.text()).toContain('Clicks on todos: 2');
  });

  it('should default to no todos and show an inactive state', () => {
    const wrapper = mount(ExampleComponent, { props: { ...props, active: false } });

    expect(wrapper.findAll('li')).toHaveLength(0);
    expect(wrapper.text()).toContain('Count: 0 / 10');
    expect(wrapper.text()).toContain('Active: no');
  });
});

describe('pages and layout', () => {
  it('should render the example component with five todos on the index page', () => {
    const wrapper = mount(
      { render: () => h(QLayout, () => h(QPageContainer, () => h(IndexPage))) },
      { global },
    );

    expect(wrapper.findAll('li')).toHaveLength(5);
    expect(wrapper.text()).toContain('Count: 5 / 1200');
  });

  it('should render the not found page with a way home', () => {
    const wrapper = mount(ErrorNotFound, { global });

    expect(wrapper.text()).toContain('404');
    expect(wrapper.text()).toContain('Go Home');
  });

  it('should render the app shell around the router view', () => {
    const wrapper = mount(App, { global: { stubs: { RouterView: { template: '<p>view</p>' } } } });

    expect(wrapper.text()).toBe('view');
  });

  it('should toggle the drawer with the menu button and list the links', async () => {
    const wrapper = mount(MainLayout, {
      global: { ...global, stubs: { RouterView: true, EssentialLink: true } },
    });
    const drawer = () => wrapper.findComponent({ name: 'QDrawer' });
    const before = drawer().props('modelValue');

    await wrapper.find('button[aria-label="Menu"]').trigger('click');

    expect(drawer().props('modelValue')).toBe(!before);
    expect(wrapper.text()).toContain('Issues App');
    expect(wrapper.findComponent({ name: 'EssentialLink' }).props('title')).toBe('Docs');
  });
});

describe('FloatingButtons', () => {
  it('should render a button per action with defaults and run its action', async () => {
    const action = vi.fn();
    const wrapper = mount(FloatingButtons, {
      props: {
        buttons: [
          { icon: 'add', action },
          { icon: 'remove', color: 'negative', size: 'lg', action: vi.fn() },
        ],
      },
      global,
    });
    const buttons = wrapper.findAllComponents({ name: 'QBtn' });

    await buttons[0].trigger('click');

    expect(buttons).toHaveLength(2);
    expect(buttons[0].props()).toMatchObject({ color: 'primary', size: 'md', icon: 'add' });
    expect(buttons[1].props()).toMatchObject({ color: 'negative', size: 'lg' });
    expect(action).toHaveBeenCalledOnce();
  });
});
