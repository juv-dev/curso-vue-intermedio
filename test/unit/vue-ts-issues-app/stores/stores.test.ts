import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { State } from 'src/issues/interfaces/issue';
import { useCounterStore } from 'src/stores/example-store';
import createStore from 'src/stores/index';
import { useIssuesStore } from 'src/stores/issues';

describe('issues stores', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('should start showing all the issues without labels', () => {
    const store = useIssuesStore();

    expect(store.state).toBe(State.All);
    expect(store.labels).toEqual([]);
  });

  it('should toggle a label on and off', () => {
    const store = useIssuesStore();

    store.toggleLabel('bug');
    store.toggleLabel('docs');
    expect(store.labels).toEqual(['bug', 'docs']);

    store.toggleLabel('bug');
    expect(store.labels).toEqual(['docs']);
  });

  it('should keep the example counter store working', () => {
    const store = useCounterStore();

    store.increment();
    store.increment();

    expect(store.counter).toBe(2);
    expect(store.doubleCount).toBe(4);
  });

  it('should create the pinia instance from the quasar store wrapper', async () => {
    const pinia = await (createStore as unknown as (ctx: object) => unknown)({});

    expect(pinia).toHaveProperty('install');
  });
});
