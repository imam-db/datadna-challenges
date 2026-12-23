import { act, renderHook } from '@testing-library/react';

/** A page whose font arrives when the test says so. */
async function page() {
  let arrive!: (faces: unknown[]) => void;
  Object.defineProperty(document, 'fonts', { configurable: true, value: { load: () => new Promise((done) => { arrive = done; }) } });
  vi.resetModules();
  const font = await import('./font');
  return { ...font, arrive: (faces: unknown[] = [{}]) => act(async () => arrive(faces)) };
}

describe('late font', () => {
  afterEach(() => { Reflect.deleteProperty(document, 'fonts'); });

  it('draws once when the font is in time', async () => {
    const p = await page();
    const ready = p.fontOrLimit(10_000);
    const { result } = renderHook(() => p.useLateFont());
    await p.arrive();
    await ready;
    expect(result.current).toBeUndefined();
  });

  it('draws after the limit, and again when the font arrives', async () => {
    const p = await page();
    await p.fontOrLimit(5);
    const { result } = renderHook(() => p.useLateFont());
    expect(result.current).toBeUndefined();
    await p.arrive();
    expect(result.current).toMatch(/^'DM Sans',/);
  });

  it('keeps the first drawing when the font never comes', async () => {
    const p = await page();
    await p.fontOrLimit(5);
    const { result } = renderHook(() => p.useLateFont());
    await p.arrive([]);
    expect(result.current).toBeUndefined();
  });
});
