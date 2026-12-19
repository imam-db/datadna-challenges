/**
 * Filter State Manager
 *
 * Holds global filter state and notifies subscribers on change.
 * Implements pub/sub pattern for cross-chart interactivity.
 */

/**
 * Creates a new FilterStateManager instance.
 * @returns {import('../types').FilterStateManager}
 */
export function createFilterStateManager() {
  /** @type {Set<(state: object) => void>} */
  const subscribers = new Set();

  /** @type {{ countries: string[], tiers: string[], dateRange: [string, string] | null }} */
  let state = {
    countries: [],
    tiers: [],
    dateRange: null,
  };

  function notify() {
    const snapshot = getState();
    for (const callback of subscribers) {
      callback(snapshot);
    }
  }

  /**
   * Returns a shallow copy of the current filter state.
   */
  function getState() {
    return {
      countries: [...state.countries],
      tiers: [...state.tiers],
      dateRange: state.dateRange ? [...state.dateRange] : null,
    };
  }

  /**
   * Sets the countries filter to the given array.
   * @param {string[]} countries
   */
  function setCountries(countries) {
    state = { ...state, countries: [...countries] };
    notify();
  }

  /**
   * Toggles a country in the filter. If present, removes it; if absent, adds it.
   * @param {string} country
   */
  function toggleCountry(country) {
    const index = state.countries.indexOf(country);
    if (index === -1) {
      state = { ...state, countries: [...state.countries, country] };
    } else {
      state = { ...state, countries: state.countries.filter((c) => c !== country) };
    }
    notify();
  }

  /**
   * Sets the tiers filter to the given array.
   * @param {string[]} tiers
   */
  function setTiers(tiers) {
    state = { ...state, tiers: [...tiers] };
    notify();
  }

  /**
   * Toggles a tier in the filter. If present, removes it; if absent, adds it.
   * @param {string} tier
   */
  function toggleTier(tier) {
    const index = state.tiers.indexOf(tier);
    if (index === -1) {
      state = { ...state, tiers: [...state.tiers, tier] };
    } else {
      state = { ...state, tiers: state.tiers.filter((t) => t !== tier) };
    }
    notify();
  }

  /**
   * Sets the date range filter.
   * @param {string} start - ISO date string
   * @param {string} end - ISO date string
   */
  function setDateRange(start, end) {
    state = { ...state, dateRange: [start, end] };
    notify();
  }

  /**
   * Resets all filters to canonical empty state.
   */
  function reset() {
    state = { countries: [], tiers: [], dateRange: null };
    notify();
  }

  /**
   * Subscribes a callback to state changes. Returns an unsubscribe function.
   * @param {(state: object) => void} callback
   * @returns {() => void} unsubscribe function
   */
  function subscribe(callback) {
    subscribers.add(callback);
    return () => {
      subscribers.delete(callback);
    };
  }

  return {
    getState,
    setCountries,
    toggleCountry,
    setTiers,
    toggleTier,
    setDateRange,
    reset,
    subscribe,
  };
}
