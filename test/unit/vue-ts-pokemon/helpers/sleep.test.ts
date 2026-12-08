import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sleep } from '@/pokemons/helpers/sleep';

describe('sleep', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should resolve to true after the given seconds', async () => {
    const onResolved = vi.fn();
    sleep(2).then(onResolved);

    await vi.advanceTimersByTimeAsync(1999);
    expect(onResolved).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    expect(onResolved).toHaveBeenCalledWith(true);
  });
});
