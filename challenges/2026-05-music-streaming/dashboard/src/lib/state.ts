/**
 * Filter state store. Holds the global filter state and notifies subscribers.
 * `getSnapshot()` returns a stable immutable reference (for useSyncExternalStore);
 * `getState()` returns a defensive copy.
 */

export interface FilterState {
  countries: string[];
  tiers: string[];
  dateRange: [string, string] | null;
}

export const EMPTY_FILTERS: FilterState = Object.freeze({ countries: [], tiers: [], dateRange: null }) as FilterState;

export interface FilterStateManager {
  getState: () => FilterState;
  getSnapshot: () => FilterState;
  setCountries: (countries: string[]) => void;
  toggleCountry: (country: string) => void;
  setTiers: (tiers: string[]) => void;
  toggleTier: (tier: string) => void;
  setDateRange: (start: string, end: string) => void;
  clearDateRange: () => void;
  reset: () => void;
  subscribe: (callback: (state: FilterState) => void) => () => void;
}

function toggle(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

export function createFilterStateManager(initial?: FilterState): FilterStateManager {
  const subscribers = new Set<(state: FilterState) => void>();
  let state: FilterState = initial
    ? { countries: [...initial.countries], tiers: [...initial.tiers], dateRange: initial.dateRange ? [...initial.dateRange] as [string, string] : null }
    : { countries: [], tiers: [], dateRange: null };

  const getState = (): FilterState => ({
    countries: [...state.countries],
    tiers: [...state.tiers],
    dateRange: state.dateRange ? [...state.dateRange] as [string, string] : null,
  });

  const set = (next: FilterState) => {
    state = next;
    const snapshot = getState();
    for (const cb of subscribers) cb(snapshot);
  };

  return {
    getState,
    getSnapshot: () => state,
    setCountries: (countries) => set({ ...state, countries: [...countries] }),
    toggleCountry: (country) => set({ ...state, countries: toggle(state.countries, country) }),
    setTiers: (tiers) => set({ ...state, tiers: [...tiers] }),
    toggleTier: (tier) => set({ ...state, tiers: toggle(state.tiers, tier) }),
    setDateRange: (start, end) => set({ ...state, dateRange: [start, end] }),
    clearDateRange: () => set({ ...state, dateRange: null }),
    reset: () => set({ countries: [], tiers: [], dateRange: null }),
    subscribe: (callback) => {
      subscribers.add(callback);
      return () => {
        subscribers.delete(callback);
      };
    },
  };
}
