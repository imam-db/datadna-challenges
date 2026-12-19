import { describe, it, expect } from 'vitest';

describe('Project setup', () => {
  it('vitest runs with jsdom environment', () => {
    expect(typeof document).toBe('object');
    expect(typeof window).toBe('object');
  });

  it('fast-check is available', async () => {
    const fc = await import('fast-check');
    expect(fc.assert).toBeDefined();
    expect(fc.property).toBeDefined();
  });
});
