/**
 * Filter Bar Component
 *
 * Renders global filter controls (country multi-select, tier multi-select, date-range picker),
 * filter chips for active values, and a reset button.
 * Sticky positioning ensures visibility across all tabs.
 *
 * Requirements: 9.1, 9.2, 9.3, 9.4
 */

/**
 * Available countries for the multi-select (derived from data at runtime).
 * @type {string[]}
 */
const DEFAULT_COUNTRIES = [
  'United States', 'United Kingdom', 'Germany', 'France', 'Brazil',
  'Japan', 'Australia', 'Canada', 'India', 'Mexico'
];

/**
 * Available subscription tiers.
 * @type {string[]}
 */
const DEFAULT_TIERS = ['Free', 'Premium', 'Family'];

/**
 * Computes the expected chip count for a given filter state.
 * Chip count = countries.length + tiers.length + (dateRange !== null ? 1 : 0)
 * @param {{ countries: string[], tiers: string[], dateRange: [string, string] | null }} state
 * @returns {number}
 */
export function computeChipCount(state) {
  const countryCount = state.countries ? state.countries.length : 0;
  const tierCount = state.tiers ? state.tiers.length : 0;
  const dateCount = state.dateRange !== null && state.dateRange !== undefined ? 1 : 0;
  return countryCount + tierCount + dateCount;
}

/**
 * Creates a filter chip element.
 * @param {string} label - Display text for the chip
 * @param {() => void} onRemove - Callback when chip is removed
 * @returns {HTMLElement}
 */
function createChip(label, onRemove) {
  const chip = document.createElement('span');
  chip.className = 'inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm bg-gray-700 text-gray-200 border border-gray-600 hover:border-green-500 transition-colors';
  chip.setAttribute('data-testid', 'filter-chip');

  const text = document.createElement('span');
  text.textContent = label;

  const removeBtn = document.createElement('button');
  removeBtn.className = 'ml-1 text-gray-400 hover:text-white focus:outline-none';
  removeBtn.innerHTML = '&times;';
  removeBtn.setAttribute('aria-label', `Remove filter: ${label}`);
  removeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    onRemove();
  });

  chip.appendChild(text);
  chip.appendChild(removeBtn);
  return chip;
}

/**
 * Creates a multi-select dropdown control.
 * @param {string} label - Label for the control
 * @param {string[]} options - Available options
 * @param {string[]} selected - Currently selected values
 * @param {(values: string[]) => void} onChange - Callback with updated selection
 * @returns {HTMLElement}
 */
function createMultiSelect(label, options, selected, onChange) {
  const wrapper = document.createElement('div');
  wrapper.className = 'relative inline-block';

  const button = document.createElement('button');
  button.className = 'flex items-center gap-2 px-3 py-2 rounded-md bg-gray-800 border border-gray-600 text-sm text-gray-200 hover:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500 transition-colors';
  button.setAttribute('data-testid', `filter-select-${label.toLowerCase()}`);

  const buttonText = document.createElement('span');
  buttonText.textContent = selected.length > 0 ? `${label} (${selected.length})` : label;
  button.appendChild(buttonText);

  const arrow = document.createElement('span');
  arrow.textContent = '▾';
  arrow.className = 'text-xs text-gray-400';
  button.appendChild(arrow);

  const dropdown = document.createElement('div');
  dropdown.className = 'absolute top-full left-0 mt-1 w-48 max-h-60 overflow-y-auto bg-gray-800 border border-gray-600 rounded-md shadow-lg z-50 hidden';
  dropdown.setAttribute('data-testid', `filter-dropdown-${label.toLowerCase()}`);

  options.forEach((option) => {
    const item = document.createElement('label');
    item.className = 'flex items-center gap-2 px-3 py-2 hover:bg-gray-700 cursor-pointer text-sm text-gray-200';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'rounded border-gray-500 text-green-500 focus:ring-green-500 bg-gray-700';
    checkbox.checked = selected.includes(option);
    checkbox.addEventListener('change', () => {
      const newSelected = checkbox.checked
        ? [...selected, option]
        : selected.filter((v) => v !== option);
      onChange(newSelected);
    });

    const optionText = document.createElement('span');
    optionText.textContent = option;

    item.appendChild(checkbox);
    item.appendChild(optionText);
    dropdown.appendChild(item);
  });

  button.addEventListener('click', (e) => {
    e.stopPropagation();
    dropdown.classList.toggle('hidden');
  });

  // Close dropdown when clicking outside
  document.addEventListener('click', () => {
    dropdown.classList.add('hidden');
  });

  wrapper.appendChild(button);
  wrapper.appendChild(dropdown);
  return wrapper;
}

/**
 * Creates a date range picker control.
 * @param {[string, string] | null} dateRange - Current date range
 * @param {(start: string, end: string) => void} onSet - Callback when range is set
 * @param {() => void} onClear - Callback to clear date range
 * @returns {HTMLElement}
 */
function createDateRangePicker(dateRange, onSet, onClear) {
  const wrapper = document.createElement('div');
  wrapper.className = 'flex items-center gap-2';
  wrapper.setAttribute('data-testid', 'filter-date-range');

  const startInput = document.createElement('input');
  startInput.type = 'month';
  startInput.className = 'px-2 py-1.5 rounded-md bg-gray-800 border border-gray-600 text-sm text-gray-200 focus:outline-none focus:ring-1 focus:ring-green-500';
  startInput.value = dateRange ? dateRange[0] : '';
  startInput.placeholder = 'Start';

  const separator = document.createElement('span');
  separator.className = 'text-gray-400 text-sm';
  separator.textContent = '–';

  const endInput = document.createElement('input');
  endInput.type = 'month';
  endInput.className = 'px-2 py-1.5 rounded-md bg-gray-800 border border-gray-600 text-sm text-gray-200 focus:outline-none focus:ring-1 focus:ring-green-500';
  endInput.value = dateRange ? dateRange[1] : '';
  endInput.placeholder = 'End';

  function handleChange() {
    if (startInput.value && endInput.value) {
      onSet(startInput.value, endInput.value);
    }
  }

  startInput.addEventListener('change', handleChange);
  endInput.addEventListener('change', handleChange);

  wrapper.appendChild(startInput);
  wrapper.appendChild(separator);
  wrapper.appendChild(endInput);

  return wrapper;
}

/**
 * Creates and manages the Filter Bar component.
 * @param {object} filterState - FilterStateManager instance
 * @param {object} [options] - Configuration options
 * @param {string[]} [options.countries] - Available country options
 * @param {string[]} [options.tiers] - Available tier options
 * @returns {{ render: (container: HTMLElement) => void, update: (state: object) => void }}
 */
export function createFilterBar(filterState, options = {}) {
  const countries = options.countries || DEFAULT_COUNTRIES;
  const tiers = options.tiers || DEFAULT_TIERS;

  let container = null;
  let chipsContainer = null;
  let controlsContainer = null;
  let unsubscribe = null;

  /**
   * Renders filter chips based on current state.
   * @param {{ countries: string[], tiers: string[], dateRange: [string, string] | null }} state
   */
  function renderChips(state) {
    if (!chipsContainer) return;
    chipsContainer.innerHTML = '';

    // Country chips
    state.countries.forEach((country) => {
      const chip = createChip(country, () => {
        filterState.toggleCountry(country);
      });
      chipsContainer.appendChild(chip);
    });

    // Tier chips
    state.tiers.forEach((tier) => {
      const chip = createChip(tier, () => {
        filterState.toggleTier(tier);
      });
      chipsContainer.appendChild(chip);
    });

    // Date range chip
    if (state.dateRange) {
      const label = `${state.dateRange[0]} – ${state.dateRange[1]}`;
      const chip = createChip(label, () => {
        filterState.setDateRange(null, null);
        filterState.reset(); // Clear date range by resetting (since there's no clearDateRange)
      });
      chipsContainer.appendChild(chip);
    }
  }

  /**
   * Renders the filter controls section.
   * @param {{ countries: string[], tiers: string[], dateRange: [string, string] | null }} state
   */
  function renderControls(state) {
    if (!controlsContainer) return;
    controlsContainer.innerHTML = '';

    // Country multi-select
    const countrySelect = createMultiSelect('Country', countries, state.countries, (selected) => {
      filterState.setCountries(selected);
    });
    controlsContainer.appendChild(countrySelect);

    // Tier multi-select
    const tierSelect = createMultiSelect('Tier', tiers, state.tiers, (selected) => {
      filterState.setTiers(selected);
    });
    controlsContainer.appendChild(tierSelect);

    // Date range picker
    const datePicker = createDateRangePicker(state.dateRange, (start, end) => {
      filterState.setDateRange(start, end);
    }, () => {
      filterState.reset();
    });
    controlsContainer.appendChild(datePicker);

    // Reset button
    const chipCount = computeChipCount(state);
    if (chipCount > 0) {
      const resetBtn = document.createElement('button');
      resetBtn.className = 'px-3 py-2 rounded-md text-sm text-gray-400 hover:text-white hover:bg-gray-700 border border-gray-600 hover:border-gray-500 transition-colors';
      resetBtn.textContent = 'Reset filters';
      resetBtn.setAttribute('data-testid', 'filter-reset');
      resetBtn.addEventListener('click', () => {
        filterState.reset();
      });
      controlsContainer.appendChild(resetBtn);
    }
  }

  /**
   * Updates the filter bar UI based on new state.
   * @param {{ countries: string[], tiers: string[], dateRange: [string, string] | null }} state
   */
  function update(state) {
    renderControls(state);
    renderChips(state);
  }

  /**
   * Renders the filter bar into the given container element.
   * @param {HTMLElement} targetContainer
   */
  function render(targetContainer) {
    container = targetContainer;

    // Create the sticky filter bar wrapper
    const bar = document.createElement('div');
    bar.className = 'sticky top-0 z-40 bg-gray-900 border-b border-gray-700 px-4 py-3';
    bar.setAttribute('data-testid', 'filter-bar');

    // Controls row
    controlsContainer = document.createElement('div');
    controlsContainer.className = 'flex items-center gap-3 flex-wrap';
    controlsContainer.setAttribute('data-testid', 'filter-controls');
    bar.appendChild(controlsContainer);

    // Chips row
    chipsContainer = document.createElement('div');
    chipsContainer.className = 'flex items-center gap-2 flex-wrap mt-2';
    chipsContainer.setAttribute('data-testid', 'filter-chips');
    bar.appendChild(chipsContainer);

    container.appendChild(bar);

    // Initial render
    const currentState = filterState.getState();
    update(currentState);

    // Subscribe to state changes
    unsubscribe = filterState.subscribe((newState) => {
      update(newState);
    });
  }

  /**
   * Cleans up subscriptions.
   */
  function dispose() {
    if (unsubscribe) {
      unsubscribe();
      unsubscribe = null;
    }
  }

  return {
    render,
    update,
    dispose,
    computeChipCount,
  };
}
