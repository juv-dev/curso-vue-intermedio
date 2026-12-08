import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import clientsApi from '@/api/clients-api';
import useClient from '@/clients/composables/useClient';
import { useClients } from '@/clients/composables/useClients';
import { useClientsStore } from '@/store/clients';
import { clientsData } from '@mocks/clients.data';
import { createTestQueryClient, queryPlugin } from '@mocks/query';

const run = <T>(composable: () => T) => {
  let result!: T;
  mount(
    defineComponent({
      setup() {
        result = composable();
        return () => null;
      },
    }),
    { global: { plugins: [createPinia(), queryPlugin(createTestQueryClient())] } },
  );
  return result;
};

describe('clients composables', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('should fetch the current page and store the clients', async () => {
    const get = vi.spyOn(clientsApi, 'get').mockResolvedValue({ data: clientsData });
    const result = run(() => useClients());

    await vi.waitFor(() => expect(result.clients.value).toHaveLength(2));

    expect(get).toHaveBeenCalledWith('/clients?_page=1');
    expect(result.isLoading.value).toBe(false);
    expect(result.totalPages.value).toBe(5);
  });

  it('should fetch another page when it changes', async () => {
    const get = vi.spyOn(clientsApi, 'get').mockResolvedValue({ data: clientsData });
    const result = run(() => useClients());
    await flushPromises();

    result.getPage(2);

    await vi.waitFor(() => expect(get).toHaveBeenCalledWith('/clients?_page=2'));
    expect(result.currentPage.value).toBe(2);
  });

  it('should load a client and let it be edited without touching the cache', async () => {
    vi.spyOn(clientsApi, 'get').mockResolvedValue({ data: clientsData[0] });
    const result = run(() => useClient(1));

    await vi.waitFor(() => expect(result.client.value?.name).toBe('Ada Lovelace'));

    result.client.value!.name = 'Changed';
    expect(result.isError.value).toBe(false);
    expect(result.isUpdating.value).toBe(false);
  });

  it('should update the client without sending its id in the body', async () => {
    vi.spyOn(clientsApi, 'get').mockResolvedValue({ data: clientsData[0] });
    const put = vi.spyOn(clientsApi, 'put').mockResolvedValue({ data: clientsData[0] });
    const result = run(() => useClient(1));
    await vi.waitFor(() => expect(result.client.value).toBeDefined());

    result.updateClient({ ...clientsData[0], name: 'New name' } as never);
    await vi.waitFor(() => expect(result.isUpdatingSuccess.value).toBe(true));

    const [url, body] = put.mock.calls[0];
    expect(url).toBe('/clients/1');
    expect(body).toMatchObject({ name: 'New name' });
    expect(body).not.toHaveProperty('id');
    expect(result.isErrorUpdating.value).toBe(false);
  });

  it('should flag the error when the update fails', async () => {
    vi.spyOn(clientsApi, 'get').mockResolvedValue({ data: clientsData[0] });
    vi.spyOn(clientsApi, 'put').mockRejectedValue(new Error('denied'));
    const result = run(() => useClient(1));
    await vi.waitFor(() => expect(result.client.value).toBeDefined());

    result.updateClient(clientsData[0] as never);

    await vi.waitFor(() => expect(result.isErrorUpdating.value).toBe(true));
  });

  it('should flag an error when the client does not exist', async () => {
    vi.spyOn(clientsApi, 'get').mockRejectedValue(new Error('404'));
    const result = run(() => useClient(99));

    await vi.waitFor(() => expect(result.isError.value).toBe(true));

    expect(result.client.value).toBeUndefined();
    expect(useClientsStore().clients).toEqual([]);
  });
});
