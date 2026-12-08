import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { timeSince } from 'src/shared/helpers/time-since';

const now = new Date('2026-06-15T12:00:00Z');

const ago = (seconds: number) => new Date(now.getTime() - seconds * 1000).toISOString();

describe('timeSince', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(now);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    [0, '0 seconds'],
    [1, '1 second'],
    [45, '45 seconds'],
    [90, '1 minute'],
    [150, '2 minutes'],
    [3700, '1 hour'],
    [3600 * 5, '5 hours'],
    [86400 * 1.5, '1 day'],
    [86400 * 3, '3 days'],
    [2592000 * 1.5, '1 month'],
    [2592000 * 4, '4 months'],
    [31536000 * 1.5, '1 year'],
    [31536000 * 3, '3 years'],
  ])('should describe %s seconds ago as %s', (seconds, expected) => {
    expect(timeSince(ago(seconds))).toBe(expected);
  });
});
