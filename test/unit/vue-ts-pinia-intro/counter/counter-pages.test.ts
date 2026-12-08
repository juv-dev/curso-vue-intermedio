import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import CounterOptionsValue from '@/counter/components/CounterOptionsValue.vue';
import CounterSetupValue from '@/counter/components/CounterSetupValue.vue';
import Counter1Page from '@/counter/pages/Counter1Page.vue';
import CounterSetupPage from '@/counter/pages/CounterSetupPage.vue';
import router from '@/router';

describe.each([
  ['Pinia Options', Counter1Page, CounterOptionsValue],
  ['Pinia Setup', CounterSetupPage, CounterSetupValue],
])('%s page', (title, Page, Value) => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  const mountPage = () => mount(Page, { global: { plugins: [createPinia()] } });

  it('should render the title and a zeroed counter', () => {
    const wrapper = mountPage();

    expect(wrapper.find('h1').text()).toBe(title);
    expect(wrapper.text()).toContain('Counter: 0');
    expect(wrapper.text()).toContain('Square: 0');
  });

  it('should add 1, 2 and 5 with their buttons and share the value with the child', async () => {
    const wrapper = mountPage();
    const [plusOne, plusTwo, plusFive] = wrapper.findAll('button');

    await plusOne.trigger('click');
    await plusTwo.trigger('click');
    await plusFive.trigger('click');

    expect(wrapper.text()).toContain('Counter: 8');
    expect(wrapper.text()).toContain('Square: 64');
    expect(wrapper.findComponent(Value).text()).toContain('El valor es: 8');
  });
});

describe('Pinia Options reset', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('should reset the counter', async () => {
    const wrapper = mount(Counter1Page, { global: { plugins: [createPinia()] } });
    const buttons = wrapper.findAll('button');
    await buttons[0].trigger('click');

    await buttons[3].trigger('click');

    expect(wrapper.text()).toContain('Counter: 0');
  });
});

describe('pinia intro router', () => {
  it('should resolve the counters and the clients routes', () => {
    expect(router.resolve({ name: 'counter-1' }).path).toBe('/');
    expect(router.resolve({ name: 'counter-2' }).path).toBe('/counter-2');
    expect(router.resolve({ name: 'client-id', params: { id: 3 } }).path).toBe('/clients/3');
  });

  it('should redirect the clients root to the list', async () => {
    await router.push('/clients');

    expect(router.currentRoute.value.name).toBe('list');
  });
});
