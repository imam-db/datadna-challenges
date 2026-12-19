import { describe, it, expect, vi } from 'vitest';
import { createFilterStateManager } from '../src/state.js';

describe('createFilterStateManager', () => {
  it('returns a manager with all expected methods', () => {
    const manager = createFilterStateManager();
    expect(manager.getState).toBeTypeOf('function');
    expect(manager.setCountries).toBeTypeOf('function');
    expect(manager.toggleCountry).toBeTypeOf('function');
    expect(manager.setTiers).toBeTypeOf('function');
    expect(manager.toggleTier).toBeTypeOf('function');
    expect(manager.setDateRange).toBeTypeOf('function');
    expect(manager.reset).toBeTypeOf('function');
    expect(manager.subscribe).toBeTypeOf('function');
  });

  it('initial state is canonical empty state', () => {
    const manager = createFilterStateManager();
    expect(manager.getState()).toEqual({
      countries: [],
      tiers: [],
      dateRange: null,
    });
  });
});

describe('getState', () => {
  it('returns a copy, not a reference to internal state', () => {
    const manager = createFilterStateManager();
    const state1 = manager.getState();
    const state2 = manager.getState();
    expect(state1).toEqual(state2);
    expect(state1).not.toBe(state2);
    expect(state1.countries).not.toBe(state2.countries);
    expect(state1.tiers).not.toBe(state2.tiers);
  });

  it('mutations to returned state do not affect internal state', () => {
    const manager = createFilterStateManager();
    const state = manager.getState();
    state.countries.push('US');
    state.tiers.push('Premium');
    expect(manager.getState().countries).toEqual([]);
    expect(manager.getState().tiers).toEqual([]);
  });
});

describe('setCountries', () => {
  it('sets countries to the given array', () => {
    const manager = createFilterStateManager();
    manager.setCountries(['US', 'UK', 'DE']);
    expect(manager.getState().countries).toEqual(['US', 'UK', 'DE']);
  });

  it('replaces existing countries', () => {
    const manager = createFilterStateManager();
    manager.setCountries(['US', 'UK']);
    manager.setCountries(['FR']);
    expect(manager.getState().countries).toEqual(['FR']);
  });

  it('does not share reference with input array', () => {
    const manager = createFilterStateManager();
    const input = ['US', 'UK'];
    manager.setCountries(input);
    input.push('DE');
    expect(manager.getState().countries).toEqual(['US', 'UK']);
  });
});

describe('toggleCountry', () => {
  it('adds a country when not present', () => {
    const manager = createFilterStateManager();
    manager.toggleCountry('US');
    expect(manager.getState().countries).toEqual(['US']);
  });

  it('removes a country when already present', () => {
    const manager = createFilterStateManager();
    manager.setCountries(['US', 'UK', 'DE']);
    manager.toggleCountry('UK');
    expect(manager.getState().countries).toEqual(['US', 'DE']);
  });

  it('toggle is self-inverse: toggling twice returns to original', () => {
    const manager = createFilterStateManager();
    manager.setCountries(['US', 'UK']);
    manager.toggleCountry('DE');
    manager.toggleCountry('DE');
    expect(manager.getState().countries).toEqual(['US', 'UK']);
  });

  it('toggling the only country results in empty array', () => {
    const manager = createFilterStateManager();
    manager.setCountries(['US']);
    manager.toggleCountry('US');
    expect(manager.getState().countries).toEqual([]);
  });
});

describe('setTiers', () => {
  it('sets tiers to the given array', () => {
    const manager = createFilterStateManager();
    manager.setTiers(['Free', 'Premium']);
    expect(manager.getState().tiers).toEqual(['Free', 'Premium']);
  });

  it('replaces existing tiers', () => {
    const manager = createFilterStateManager();
    manager.setTiers(['Free']);
    manager.setTiers(['Premium', 'Family']);
    expect(manager.getState().tiers).toEqual(['Premium', 'Family']);
  });
});

describe('toggleTier', () => {
  it('adds a tier when not present', () => {
    const manager = createFilterStateManager();
    manager.toggleTier('Premium');
    expect(manager.getState().tiers).toEqual(['Premium']);
  });

  it('removes a tier when already present', () => {
    const manager = createFilterStateManager();
    manager.setTiers(['Free', 'Premium', 'Family']);
    manager.toggleTier('Premium');
    expect(manager.getState().tiers).toEqual(['Free', 'Family']);
  });

  it('toggle is self-inverse: toggling twice returns to original', () => {
    const manager = createFilterStateManager();
    manager.setTiers(['Free']);
    manager.toggleTier('Premium');
    manager.toggleTier('Premium');
    expect(manager.getState().tiers).toEqual(['Free']);
  });
});

describe('setDateRange', () => {
  it('sets date range to the given start and end', () => {
    const manager = createFilterStateManager();
    manager.setDateRange('2021-01-01', '2024-12-31');
    expect(manager.getState().dateRange).toEqual(['2021-01-01', '2024-12-31']);
  });

  it('replaces existing date range', () => {
    const manager = createFilterStateManager();
    manager.setDateRange('2021-01-01', '2021-06-30');
    manager.setDateRange('2022-01-01', '2022-12-31');
    expect(manager.getState().dateRange).toEqual(['2022-01-01', '2022-12-31']);
  });

  it('returned dateRange is a copy', () => {
    const manager = createFilterStateManager();
    manager.setDateRange('2021-01-01', '2024-12-31');
    const state = manager.getState();
    state.dateRange[0] = '2000-01-01';
    expect(manager.getState().dateRange).toEqual(['2021-01-01', '2024-12-31']);
  });
});

describe('reset', () => {
  it('resets to canonical empty state from any state', () => {
    const manager = createFilterStateManager();
    manager.setCountries(['US', 'UK', 'DE']);
    manager.setTiers(['Premium', 'Family']);
    manager.setDateRange('2021-01-01', '2024-12-31');
    manager.reset();
    expect(manager.getState()).toEqual({
      countries: [],
      tiers: [],
      dateRange: null,
    });
  });

  it('reset from empty state still produces empty state', () => {
    const manager = createFilterStateManager();
    manager.reset();
    expect(manager.getState()).toEqual({
      countries: [],
      tiers: [],
      dateRange: null,
    });
  });
});

describe('subscribe', () => {
  it('returns an unsubscribe function', () => {
    const manager = createFilterStateManager();
    const unsub = manager.subscribe(() => {});
    expect(unsub).toBeTypeOf('function');
  });

  it('notifies subscriber on setCountries', () => {
    const manager = createFilterStateManager();
    const callback = vi.fn();
    manager.subscribe(callback);
    manager.setCountries(['US']);
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith({
      countries: ['US'],
      tiers: [],
      dateRange: null,
    });
  });

  it('notifies subscriber on toggleCountry', () => {
    const manager = createFilterStateManager();
    const callback = vi.fn();
    manager.subscribe(callback);
    manager.toggleCountry('UK');
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith({
      countries: ['UK'],
      tiers: [],
      dateRange: null,
    });
  });

  it('notifies subscriber on setTiers', () => {
    const manager = createFilterStateManager();
    const callback = vi.fn();
    manager.subscribe(callback);
    manager.setTiers(['Premium']);
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith({
      countries: [],
      tiers: ['Premium'],
      dateRange: null,
    });
  });

  it('notifies subscriber on toggleTier', () => {
    const manager = createFilterStateManager();
    const callback = vi.fn();
    manager.subscribe(callback);
    manager.toggleTier('Family');
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('notifies subscriber on setDateRange', () => {
    const manager = createFilterStateManager();
    const callback = vi.fn();
    manager.subscribe(callback);
    manager.setDateRange('2021-01-01', '2024-12-31');
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith({
      countries: [],
      tiers: [],
      dateRange: ['2021-01-01', '2024-12-31'],
    });
  });

  it('notifies subscriber on reset', () => {
    const manager = createFilterStateManager();
    manager.setCountries(['US']);
    const callback = vi.fn();
    manager.subscribe(callback);
    manager.reset();
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith({
      countries: [],
      tiers: [],
      dateRange: null,
    });
  });

  it('notifies multiple subscribers', () => {
    const manager = createFilterStateManager();
    const cb1 = vi.fn();
    const cb2 = vi.fn();
    manager.subscribe(cb1);
    manager.subscribe(cb2);
    manager.toggleCountry('US');
    expect(cb1).toHaveBeenCalledTimes(1);
    expect(cb2).toHaveBeenCalledTimes(1);
  });

  it('unsubscribe stops notifications', () => {
    const manager = createFilterStateManager();
    const callback = vi.fn();
    const unsub = manager.subscribe(callback);
    manager.toggleCountry('US');
    expect(callback).toHaveBeenCalledTimes(1);
    unsub();
    manager.toggleCountry('UK');
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('unsubscribing one does not affect other subscribers', () => {
    const manager = createFilterStateManager();
    const cb1 = vi.fn();
    const cb2 = vi.fn();
    const unsub1 = manager.subscribe(cb1);
    manager.subscribe(cb2);
    unsub1();
    manager.toggleCountry('US');
    expect(cb1).not.toHaveBeenCalled();
    expect(cb2).toHaveBeenCalledTimes(1);
  });

  it('subscriber receives a snapshot, not a live reference', () => {
    const manager = createFilterStateManager();
    let receivedState = null;
    manager.subscribe((state) => {
      receivedState = state;
    });
    manager.setCountries(['US']);
    receivedState.countries.push('UK');
    expect(manager.getState().countries).toEqual(['US']);
  });
});

describe('state independence', () => {
  it('multiple managers are independent', () => {
    const m1 = createFilterStateManager();
    const m2 = createFilterStateManager();
    m1.setCountries(['US']);
    m2.setTiers(['Premium']);
    expect(m1.getState().tiers).toEqual([]);
    expect(m2.getState().countries).toEqual([]);
  });
});
