import { describe, it, expect, beforeEach } from 'vitest';
import { createFilterBar, computeChipCount } from '../src/components/filterBar.js';
import { createFilterStateManager } from '../src/state.js';

describe('FilterBar Component', () => {
  let container;
  let filterState;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.innerHTML = '';
    document.body.appendChild(container);
    filterState = createFilterStateManager();
  });

  describe('computeChipCount', () => {
    it('returns 0 for empty state', () => {
      const state = { countries: [], tiers: [], dateRange: null };
      expect(computeChipCount(state)).toBe(0);
    });

    it('counts countries', () => {
      const state = { countries: ['US', 'UK'], tiers: [], dateRange: null };
      expect(computeChipCount(state)).toBe(2);
    });

    it('counts tiers', () => {
      const state = { countries: [], tiers: ['Free', 'Premium'], dateRange: null };
      expect(computeChipCount(state)).toBe(2);
    });

    it('counts date range as 1', () => {
      const state = { countries: [], tiers: [], dateRange: ['2021-01', '2024-12'] };
      expect(computeChipCount(state)).toBe(1);
    });

    it('sums all active filters', () => {
      const state = { countries: ['US', 'UK'], tiers: ['Premium'], dateRange: ['2021-01', '2024-12'] };
      expect(computeChipCount(state)).toBe(4);
    });
  });

  describe('render', () => {
    it('renders the filter bar with sticky positioning', () => {
      const bar = createFilterBar(filterState);
      bar.render(container);

      const filterBarEl = container.querySelector('[data-testid="filter-bar"]');
      expect(filterBarEl).not.toBeNull();
      expect(filterBarEl.className).toContain('sticky');
      expect(filterBarEl.className).toContain('top-0');
    });

    it('renders filter controls container', () => {
      const bar = createFilterBar(filterState);
      bar.render(container);

      const controls = container.querySelector('[data-testid="filter-controls"]');
      expect(controls).not.toBeNull();
    });

    it('renders filter chips container', () => {
      const bar = createFilterBar(filterState);
      bar.render(container);

      const chips = container.querySelector('[data-testid="filter-chips"]');
      expect(chips).not.toBeNull();
    });

    it('renders country multi-select', () => {
      const bar = createFilterBar(filterState);
      bar.render(container);

      const countrySelect = container.querySelector('[data-testid="filter-select-country"]');
      expect(countrySelect).not.toBeNull();
    });

    it('renders tier multi-select', () => {
      const bar = createFilterBar(filterState);
      bar.render(container);

      const tierSelect = container.querySelector('[data-testid="filter-select-tier"]');
      expect(tierSelect).not.toBeNull();
    });

    it('renders date range picker', () => {
      const bar = createFilterBar(filterState);
      bar.render(container);

      const datePicker = container.querySelector('[data-testid="filter-date-range"]');
      expect(datePicker).not.toBeNull();
    });
  });

  describe('filter chips', () => {
    it('renders no chips when state is empty', () => {
      const bar = createFilterBar(filterState);
      bar.render(container);

      const chips = container.querySelectorAll('[data-testid="filter-chip"]');
      expect(chips.length).toBe(0);
    });

    it('renders chips for active country filters', () => {
      const bar = createFilterBar(filterState);
      bar.render(container);

      filterState.setCountries(['United States', 'Germany']);

      const chips = container.querySelectorAll('[data-testid="filter-chip"]');
      expect(chips.length).toBe(2);
    });

    it('renders chips for active tier filters', () => {
      const bar = createFilterBar(filterState);
      bar.render(container);

      filterState.setTiers(['Premium', 'Family']);

      const chips = container.querySelectorAll('[data-testid="filter-chip"]');
      expect(chips.length).toBe(2);
    });

    it('renders chip for active date range', () => {
      const bar = createFilterBar(filterState);
      bar.render(container);

      filterState.setDateRange('2021-01', '2024-12');

      const chips = container.querySelectorAll('[data-testid="filter-chip"]');
      expect(chips.length).toBe(1);
    });

    it('chip count matches computeChipCount formula', () => {
      const bar = createFilterBar(filterState);
      bar.render(container);

      filterState.setCountries(['United States', 'Germany']);
      filterState.setTiers(['Premium']);

      const chips = container.querySelectorAll('[data-testid="filter-chip"]');
      const state = filterState.getState();
      expect(chips.length).toBe(computeChipCount(state));
    });

    it('removes country chip on click', () => {
      const bar = createFilterBar(filterState);
      bar.render(container);

      filterState.setCountries(['United States', 'Germany']);

      // Click the remove button on the first chip
      const removeBtn = container.querySelector('[data-testid="filter-chip"] button');
      removeBtn.click();

      const state = filterState.getState();
      expect(state.countries.length).toBe(1);
    });

    it('removes tier chip on click', () => {
      const bar = createFilterBar(filterState);
      bar.render(container);

      filterState.setTiers(['Premium']);

      const removeBtn = container.querySelector('[data-testid="filter-chip"] button');
      removeBtn.click();

      const state = filterState.getState();
      expect(state.tiers.length).toBe(0);
    });
  });

  describe('reset button', () => {
    it('shows reset button when filters are active', () => {
      const bar = createFilterBar(filterState);
      bar.render(container);

      filterState.setCountries(['United States']);

      const resetBtn = container.querySelector('[data-testid="filter-reset"]');
      expect(resetBtn).not.toBeNull();
      expect(resetBtn.textContent).toBe('Reset filters');
    });

    it('hides reset button when no filters are active', () => {
      const bar = createFilterBar(filterState);
      bar.render(container);

      const resetBtn = container.querySelector('[data-testid="filter-reset"]');
      expect(resetBtn).toBeNull();
    });

    it('clears all filters on reset click', () => {
      const bar = createFilterBar(filterState);
      bar.render(container);

      filterState.setCountries(['United States']);
      filterState.setTiers(['Premium']);

      const resetBtn = container.querySelector('[data-testid="filter-reset"]');
      resetBtn.click();

      const state = filterState.getState();
      expect(state.countries).toEqual([]);
      expect(state.tiers).toEqual([]);
      expect(state.dateRange).toBeNull();
    });
  });

  describe('state subscription', () => {
    it('updates chips when state changes externally', () => {
      const bar = createFilterBar(filterState);
      bar.render(container);

      // Initially no chips
      expect(container.querySelectorAll('[data-testid="filter-chip"]').length).toBe(0);

      // External state change
      filterState.toggleCountry('Brazil');

      // Chips should update
      expect(container.querySelectorAll('[data-testid="filter-chip"]').length).toBe(1);
    });

    it('re-renders chips on every state change', () => {
      const bar = createFilterBar(filterState);
      bar.render(container);

      filterState.toggleCountry('Brazil');
      expect(container.querySelectorAll('[data-testid="filter-chip"]').length).toBe(1);

      filterState.toggleTier('Premium');
      expect(container.querySelectorAll('[data-testid="filter-chip"]').length).toBe(2);

      filterState.reset();
      expect(container.querySelectorAll('[data-testid="filter-chip"]').length).toBe(0);
    });
  });

  describe('dark theme styling', () => {
    it('uses bg-gray-900 for the bar background', () => {
      const bar = createFilterBar(filterState);
      bar.render(container);

      const filterBarEl = container.querySelector('[data-testid="filter-bar"]');
      expect(filterBarEl.className).toContain('bg-gray-900');
    });
  });
});
