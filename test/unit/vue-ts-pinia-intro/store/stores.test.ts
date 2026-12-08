import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { useClientsStore } from '@/store/clients';
import { useCounterOptionsStore } from '@/store/counter-options';
import { useCounterSetupStore } from '@/store/counter-setup';
import { clientsData } from '@mocks/clients.data';

describe('pinia stores', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  describe.each([
    ['options', useCounterOptionsStore],
    ['setup', useCounterSetupStore],
  ])('counter %s store', (_name, useStore) => {
    it('should start at zero without a last change', () => {
      const store = useStore();

      expect(store.count).toBe(0);
      expect(store.lastChanged).toBeUndefined();
      expect(store.squareCount).toBe(0);
    });

    it('should increment and stamp the change date', () => {
      const store = useStore();

      store.increment();
      store.incrementBy(4);

      expect(store.count).toBe(5);
      expect(store.squareCount).toBe(25);
      expect(store.lastChanged).toBeInstanceOf(Date);
    });
  });

  it('should reset the options counter', () => {
    const store = useCounterOptionsStore();
    store.incrementBy(3);

    store.$reset();

    expect(store.count).toBe(0);
  });

  describe('clients store', () => {
    it('should start on the first of five pages', () => {
      const store = useClientsStore();

      expect(store.currentPage).toBe(1);
      expect(store.totalPages).toBe(5);
      expect(store.clients).toEqual([]);
    });

    it('should replace the clients', () => {
      const store = useClientsStore();
      store.setClients([...clientsData] as never);

      expect(store.clients).toHaveLength(2);
    });

    it('should change to a valid page only', () => {
      const store = useClientsStore();

      store.setPage(3);
      expect(store.currentPage).toBe(3);

      store.setPage(3);
      store.setPage(0);
      store.setPage(-2);
      expect(store.currentPage).toBe(3);
    });
  });
});
