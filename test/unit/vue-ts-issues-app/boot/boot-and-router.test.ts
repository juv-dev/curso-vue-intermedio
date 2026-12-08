import { QueryClient, useQueryClient } from '@tanstack/vue-query';
import { createApp } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import boot from 'boot/vue-query';
import routes from 'src/router/routes';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('vue-query boot file', () => {
  it('should provide a query client to the app', async () => {
    let client: unknown;
    const app = createApp({
      setup() {
        client = useQueryClient();
        return () => null;
      },
    });

    await (boot as unknown as (ctx: { app: typeof app }) => Promise<void>)({ app });
    app.mount(document.createElement('div'));

    expect(client).toBeInstanceOf(QueryClient);
  });
});

describe('routes', () => {
  it('should nest the list and the issue pages in the main layout', () => {
    const [layout, notFound] = routes;

    expect(layout.path).toBe('/');
    expect(layout.children?.map(({ path }) => path)).toEqual(['', '/issue/:id']);
    expect(notFound.path).toBe('/:catchAll(.*)*');
  });

  it('should lazy load every page and layout', async () => {
    const loaders = [
      routes[0].component,
      ...(routes[0].children ?? []).map(({ component }) => component),
      routes[1].component,
    ] as Array<() => Promise<unknown>>;

    const modules = await Promise.all(loaders.map((load) => load()));

    expect(modules).toHaveLength(4);
    expect(modules.every(Boolean)).toBe(true);
  });
});

describe('router factory', () => {
  const createRouterFor = async () => {
    const { default: factory } = await import('src/router/index');
    return (factory as unknown as (ctx: object) => Promise<{ options: { history: { base: string } } }>)({});
  };

  it('should use hash history by default', async () => {
    const router = await createRouterFor();

    expect(router.options.history.base).toContain('#');
  });

  it('should use web history when configured', async () => {
    vi.stubEnv('VUE_ROUTER_MODE', 'history');

    const router = await createRouterFor();

    expect(router.options.history.base).not.toContain('#');
  });

  it('should use memory history on the server', async () => {
    vi.stubEnv('SERVER', 'true');

    const router = await createRouterFor();

    expect(router.options.history.base).toBe('');
  });

  it('should scroll to the top on navigation', async () => {
    const router = await createRouterFor();
    const scrollBehavior = (router.options as unknown as { scrollBehavior: () => unknown })
      .scrollBehavior;

    expect(scrollBehavior()).toEqual({ left: 0, top: 0 });
  });
});
