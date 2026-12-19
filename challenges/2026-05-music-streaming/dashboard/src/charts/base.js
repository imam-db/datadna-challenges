/**
 * Chart Base Wrapper
 *
 * Factory function that creates chart instances with:
 * - Error isolation: if buildOption throws, catch exception, log, show placeholder
 * - Empty states: when dataset is missing or empty after filtering
 * - Why This Matters tooltip: info icon in chart header
 * - Filter state subscription and re-render on change
 * - Debounced window resize handling
 */

import { applyFilters } from '../filters.js';

/** Debounce delay for window resize (ms) */
const RESIZE_DEBOUNCE_MS = 250;

/**
 * Creates a debounced version of a function.
 * @param {Function} fn - Function to debounce
 * @param {number} delay - Delay in milliseconds
 * @returns {Function} Debounced function
 */
function debounce(fn, delay) {
  let timer = null;
  return function (...args) {
    if (timer !== null) {
      clearTimeout(timer);
    }
    timer = setTimeout(() => {
      timer = null;
      fn.apply(this, args);
    }, delay);
  };
}

/**
 * Creates a chart instance with error handling, empty states, and filter awareness.
 *
 * @param {object} config
 * @param {string} config.containerId - DOM element ID for the chart container
 * @param {string} config.datasetKey - Key in window.DASHBOARD_DATA
 * @param {boolean} config.filterable - Whether this chart honors global filters
 * @param {string[]} [config.filterDimensions] - Which filter dimensions apply
 * @param {string} config.whyThisMatters - Tooltip text for the info icon
 * @param {(data: any[], filters: object) => object} config.buildOption - Function that builds ECharts option
 * @returns {object} Chart instance with init, render, onFilterChange, dispose, showEmptyState, showError methods
 */
export function createChart(config) {
  const { containerId, datasetKey, filterable, filterDimensions, whyThisMatters, buildOption } = config;

  let echartsInstance = null;
  let unsubscribe = null;
  let resizeHandler = null;
  let disposed = false;

  /**
   * Gets the container DOM element.
   * @returns {HTMLElement|null}
   */
  function getContainer() {
    return document.getElementById(containerId);
  }

  /**
   * Gets the dataset from DASHBOARD_DATA.
   * @returns {any[]|object|null}
   */
  function getData() {
    if (typeof window === 'undefined' || !window.DASHBOARD_DATA) {
      return null;
    }
    return window.DASHBOARD_DATA[datasetKey] ?? null;
  }

  /**
   * Renders the "Why This Matters" info icon and tooltip in the chart header.
   * @param {HTMLElement} container
   */
  function renderWhyThisMatters(container) {
    // Check if header already exists
    let header = container.querySelector('.chart-header');
    if (!header) {
      header = document.createElement('div');
      header.className = 'chart-header';
      header.style.cssText = 'display:flex;align-items:center;justify-content:flex-end;padding:4px 8px;position:relative;';
      container.insertBefore(header, container.firstChild);
    }

    // Add info icon if not already present
    if (!header.querySelector('.why-this-matters')) {
      const infoIcon = document.createElement('span');
      infoIcon.className = 'why-this-matters';
      infoIcon.setAttribute('role', 'button');
      infoIcon.setAttribute('aria-label', 'Why this matters');
      infoIcon.setAttribute('tabindex', '0');
      infoIcon.style.cssText = 'cursor:pointer;font-size:14px;color:#888;position:relative;';
      infoIcon.textContent = 'ℹ';

      const tooltip = document.createElement('span');
      tooltip.className = 'why-this-matters-tooltip';
      tooltip.setAttribute('role', 'tooltip');
      tooltip.style.cssText = 'display:none;position:absolute;top:100%;right:0;background:#222;color:#eee;padding:8px 12px;border-radius:4px;font-size:12px;max-width:250px;z-index:1000;white-space:normal;box-shadow:0 2px 8px rgba(0,0,0,0.3);';
      tooltip.textContent = whyThisMatters;

      infoIcon.appendChild(tooltip);

      infoIcon.addEventListener('mouseenter', () => {
        tooltip.style.display = 'block';
      });
      infoIcon.addEventListener('mouseleave', () => {
        tooltip.style.display = 'none';
      });
      infoIcon.addEventListener('focus', () => {
        tooltip.style.display = 'block';
      });
      infoIcon.addEventListener('blur', () => {
        tooltip.style.display = 'none';
      });

      header.appendChild(infoIcon);
    }
  }

  /**
   * Shows an empty state message in the chart container.
   * @param {string} message - Message to display
   */
  function showEmptyState(message) {
    const container = getContainer();
    if (!container) return;

    // Dispose existing ECharts instance
    if (echartsInstance) {
      echartsInstance.dispose();
      echartsInstance = null;
    }

    // Clear chart content but preserve header
    const header = container.querySelector('.chart-header');
    container.innerHTML = '';
    if (header) {
      container.appendChild(header);
    }

    const placeholder = document.createElement('div');
    placeholder.className = 'chart-empty-state';
    placeholder.setAttribute('role', 'status');
    placeholder.style.cssText = 'display:flex;align-items:center;justify-content:center;height:200px;color:#888;font-size:14px;text-align:center;border:1px dashed #333;border-radius:4px;margin:8px;';
    placeholder.textContent = message;
    container.appendChild(placeholder);
  }

  /**
   * Shows an error placeholder in the chart container and logs the error.
   * @param {string} chartId - Identifier for the chart (for logging)
   * @param {Error} error - The error that occurred
   */
  function showError(chartId, error) {
    console.error(`[Chart Error] ${chartId}:`, error.message, error.stack);
    showEmptyState('Data not available');
  }

  /**
   * Initializes the chart: renders header, subscribes to filters and resize.
   */
  function init() {
    const container = getContainer();
    if (!container) {
      console.error(`[Chart Error] ${containerId}: Container element not found`);
      return;
    }

    // Render the Why This Matters tooltip
    if (whyThisMatters) {
      renderWhyThisMatters(container);
    }

    // Subscribe to filter state changes if filterable
    if (filterable && typeof window !== 'undefined' && window.__filterStateManager) {
      unsubscribe = window.__filterStateManager.subscribe((state) => {
        if (!disposed) {
          onFilterChange(state);
        }
      });
    }

    // Handle window resize with debounce
    resizeHandler = debounce(() => {
      if (echartsInstance && !disposed) {
        echartsInstance.resize();
      }
    }, RESIZE_DEBOUNCE_MS);

    window.addEventListener('resize', resizeHandler);
  }

  /**
   * Renders the chart. Handles missing data, empty data, and build errors.
   */
  function render() {
    if (disposed) return;

    const container = getContainer();
    if (!container) {
      console.error(`[Chart Error] ${containerId}: Container element not found`);
      return;
    }

    // Check if dataset exists
    const rawData = getData();
    if (rawData === null || rawData === undefined) {
      showEmptyState(`Data not available — missing dataset: ${datasetKey}`);
      return;
    }

    // Get current filter state
    const filterState = (typeof window !== 'undefined' && window.__filterStateManager)
      ? window.__filterStateManager.getState()
      : { countries: [], tiers: [], dateRange: null };

    // Apply filters if the chart is filterable and data is an array
    let data = rawData;
    if (filterable && Array.isArray(rawData)) {
      data = applyFilters(rawData, filterState, filterDimensions);
    }

    // Check for empty data after filtering
    if (Array.isArray(data) && data.length === 0) {
      showEmptyState('No data for current filter selection');
      return;
    }

    // Build ECharts option with error isolation
    let option;
    try {
      option = buildOption(data, filterState);
    } catch (error) {
      showError(containerId, error);
      return;
    }

    // Render with ECharts — error isolation around setOption
    try {
      // Get or create the chart rendering area (below the header)
      let chartArea = container.querySelector('.chart-area');
      if (!chartArea) {
        // Remove any empty state placeholder
        const emptyState = container.querySelector('.chart-empty-state');
        if (emptyState) {
          emptyState.remove();
        }

        chartArea = document.createElement('div');
        chartArea.className = 'chart-area';
        chartArea.style.cssText = 'width:100%;height:300px;';
        container.appendChild(chartArea);
      }

      // Initialize ECharts instance if needed
      if (!echartsInstance) {
        // eslint-disable-next-line no-undef
        if (typeof echarts === 'undefined') {
          showError(containerId, new Error('ECharts library not loaded'));
          return;
        }
        // eslint-disable-next-line no-undef
        echartsInstance = echarts.init(chartArea, 'dark');
      }

      echartsInstance.setOption(option, true);
    } catch (error) {
      showError(containerId, error);
    }
  }

  /**
   * Handles filter state changes. Re-renders the chart with new filter state.
   * @param {object} state - New global filter state
   */
  function onFilterChange(state) {
    if (disposed) return;
    if (!filterable) return;
    render();
  }

  /**
   * Disposes the chart instance and cleans up subscriptions.
   */
  function dispose() {
    disposed = true;

    if (unsubscribe) {
      unsubscribe();
      unsubscribe = null;
    }

    if (resizeHandler) {
      window.removeEventListener('resize', resizeHandler);
      resizeHandler = null;
    }

    if (echartsInstance) {
      echartsInstance.dispose();
      echartsInstance = null;
    }
  }

  return {
    init,
    render,
    onFilterChange,
    dispose,
    showEmptyState,
    showError,
  };
}
