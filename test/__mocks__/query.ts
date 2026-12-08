import { QueryClient, VueQueryPlugin, type VueQueryPluginOptions } from '@tanstack/vue-query';
import type { Plugin } from 'vue';

export const createTestQueryClient = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } });

export const queryPlugin = (queryClient: QueryClient) =>
  [VueQueryPlugin as Plugin, { queryClient } satisfies VueQueryPluginOptions] as [Plugin, VueQueryPluginOptions];
