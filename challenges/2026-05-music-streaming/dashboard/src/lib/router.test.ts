import * as fc from 'fast-check';
import { TAB_IDS, TAB_LABELS, hashForTab, isTabId, tabFromHash } from './router';

describe('tabs', () => {
  it('has the seven tabs in display order, each with a label', () => {
    expect([...TAB_IDS]).toEqual(['executive', 'revenue', 'listening', 'content', 'segments', 'opportunities', 'fraud']);
    for (const id of TAB_IDS) expect(TAB_LABELS[id]).toBeTruthy();
  });

  it('property: tab id -> hash -> tab id round-trips', () => {
    fc.assert(fc.property(fc.constantFrom(...TAB_IDS), (id) => { expect(tabFromHash(hashForTab(id))).toBe(id); }));
  });

  it('falls back to executive for empty or unknown hashes', () => {
    expect(tabFromHash('')).toBe('executive');
    expect(tabFromHash('#')).toBe('executive');
    expect(tabFromHash('#nope')).toBe('executive');
  });

  it('is case-insensitive and accepts a hash without the #', () => {
    expect(tabFromHash('#FRAUD')).toBe('fraud');
    expect(tabFromHash('revenue')).toBe('revenue');
  });

  it('isTabId rejects non-tabs', () => {
    expect(isTabId('fraud')).toBe(true);
    expect(isTabId('home')).toBe(false);
  });

  it('property: any string yields a valid tab', () => {
    fc.assert(fc.property(fc.string(), (s) => { expect(isTabId(tabFromHash(s))).toBe(true); }));
  });
});
