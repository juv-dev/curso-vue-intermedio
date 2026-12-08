import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import CounterView from '@/counter/views/CounterView.vue';
import counterViewDefinition from '@/counter/views/CounterView';

describe('CounterView', () => {
  it('should start at five and add one per click', async () => {
    const wrapper = mount(CounterView);
    expect(wrapper.find('h1').text()).toBe('Counter View: 5');

    await wrapper.find('button').trigger('click');
    await wrapper.find('button').trigger('click');

    expect(wrapper.find('h1').text()).toBe('Counter View: 7');
  });

  it('should expose an increase action in its setup', () => {
    const setup = (
      counterViewDefinition as unknown as {
        setup: () => { counter: { value: number }; increase: () => void };
      }
    ).setup;
    const state = setup();

    state.increase();

    expect(state.counter.value).toBe(6);
  });
});
