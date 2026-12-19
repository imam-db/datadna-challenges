/**
 * Unit tests for Chart Base Wrapper (src/charts/base.js)
 *
 * Tests error isolation, empty states, filter subscription,
 * Why This Matters tooltip, and resize handling.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createChart } from '../src/charts/base.js';

// Mock echarts globally
function createMockEcharts() {
  const instance = {
    setOption: vi.fn(),
    resize: vi.fn(),
    dispose: vi.fn(),
  };
  return {
    init: vi.fn(() => instance),
    instance,
  };
}

describe('createChart', () => {
  let container;
  let mockEcharts;

  beforeEach(() => {
    // Set up DOM container
    container = document.createElement('div');
    container.id = 'test-chart';
    document.body.appendChild(container);

    // Set up mock echarts
    mockEcharts = createMockEcharts();
    globalThis.echarts = mockEcharts;

    // Set up DASHBOARD_DATA
    window.DASHBOARD_DATA = {
      test_dataset: [
        { country: 'US', tier: 'Premium', value: 100 },
        { country: 'UK', tier: 'Free', value: 50 },
        { country: 'DE', tier: 'Premium', value: 75 },
      ],
    };

    // Set up filter state manager
    window.__filterStateManager = {
      getState: vi.fn(() => ({ countries: [], tiers: [], dateRange: null })),
      subscribe: vi.fn(() => vi.fn()),
    };
  });

  afterEach(() => {
    document.body.innerHTML = '';
    delete globalThis.echarts;
    delete window.DASHBOARD_DATA;
    delete window.__filterStateManager;
    vi.restoreAllMocks();
  });

  describe('init()', () => {
    it('should render Why This Matters info icon in chart header', () => {
      const chart = createChart({
        containerId: 'test-chart',
        datasetKey: 'test_dataset',
        filterable: false,
        whyThisMatters: 'This shows revenue trends',
        buildOption: () => ({}),
      });

      chart.init();

      const header = container.querySelector('.chart-header');
      expect(header).not.toBeNull();
      const infoIcon = header.querySelector('.why-this-matters');
      expect(infoIcon).not.toBeNull();
      expect(infoIcon.textContent).toContain('ℹ');
    });

    it('should include tooltip text in the info icon', () => {
      const chart = createChart({
        containerId: 'test-chart',
        datasetKey: 'test_dataset',
        filterable: false,
        whyThisMatters: 'Revenue is the lifeblood',
        buildOption: () => ({}),
      });

      chart.init();

      const tooltip = container.querySelector('.why-this-matters-tooltip');
      expect(tooltip).not.toBeNull();
      expect(tooltip.textContent).toBe('Revenue is the lifeblood');
    });

    it('should subscribe to filter state when filterable', () => {
      const chart = createChart({
        containerId: 'test-chart',
        datasetKey: 'test_dataset',
        filterable: true,
        whyThisMatters: 'Test',
        buildOption: () => ({}),
      });

      chart.init();

      expect(window.__filterStateManager.subscribe).toHaveBeenCalledTimes(1);
    });

    it('should not subscribe to filter state when not filterable', () => {
      const chart = createChart({
        containerId: 'test-chart',
        datasetKey: 'test_dataset',
        filterable: false,
        whyThisMatters: 'Test',
        buildOption: () => ({}),
      });

      chart.init();

      expect(window.__filterStateManager.subscribe).not.toHaveBeenCalled();
    });

    it('should add resize event listener', () => {
      const addSpy = vi.spyOn(window, 'addEventListener');

      const chart = createChart({
        containerId: 'test-chart',
        datasetKey: 'test_dataset',
        filterable: false,
        whyThisMatters: 'Test',
        buildOption: () => ({}),
      });

      chart.init();

      expect(addSpy).toHaveBeenCalledWith('resize', expect.any(Function));
    });
  });

  describe('render()', () => {
    it('should render chart successfully with valid data', () => {
      const buildOption = vi.fn(() => ({ series: [] }));
      const chart = createChart({
        containerId: 'test-chart',
        datasetKey: 'test_dataset',
        filterable: false,
        whyThisMatters: 'Test',
        buildOption,
      });

      chart.init();
      chart.render();

      expect(buildOption).toHaveBeenCalledWith(
        window.DASHBOARD_DATA.test_dataset,
        { countries: [], tiers: [], dateRange: null }
      );
      expect(mockEcharts.init).toHaveBeenCalled();
      expect(mockEcharts.instance.setOption).toHaveBeenCalledWith({ series: [] }, true);
    });

    it('should show empty state when dataset is missing', () => {
      const chart = createChart({
        containerId: 'test-chart',
        datasetKey: 'nonexistent_dataset',
        filterable: false,
        whyThisMatters: 'Test',
        buildOption: () => ({}),
      });

      chart.init();
      chart.render();

      const emptyState = container.querySelector('.chart-empty-state');
      expect(emptyState).not.toBeNull();
      expect(emptyState.textContent).toContain('Data not available');
      expect(emptyState.textContent).toContain('nonexistent_dataset');
    });

    it('should show empty state when DASHBOARD_DATA is missing', () => {
      delete window.DASHBOARD_DATA;

      const chart = createChart({
        containerId: 'test-chart',
        datasetKey: 'test_dataset',
        filterable: false,
        whyThisMatters: 'Test',
        buildOption: () => ({}),
      });

      chart.init();
      chart.render();

      const emptyState = container.querySelector('.chart-empty-state');
      expect(emptyState).not.toBeNull();
      expect(emptyState.textContent).toContain('Data not available');
    });

    it('should show "No data for current filter selection" when filtered data is empty', () => {
      window.__filterStateManager.getState.mockReturnValue({
        countries: ['JP'],
        tiers: [],
        dateRange: null,
      });

      const chart = createChart({
        containerId: 'test-chart',
        datasetKey: 'test_dataset',
        filterable: true,
        filterDimensions: ['country'],
        whyThisMatters: 'Test',
        buildOption: () => ({}),
      });

      chart.init();
      chart.render();

      const emptyState = container.querySelector('.chart-empty-state');
      expect(emptyState).not.toBeNull();
      expect(emptyState.textContent).toBe('No data for current filter selection');
    });
  });

  describe('error isolation', () => {
    it('should catch buildOption exceptions and show placeholder', () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const chart = createChart({
        containerId: 'test-chart',
        datasetKey: 'test_dataset',
        filterable: false,
        whyThisMatters: 'Test',
        buildOption: () => {
          throw new Error('Chart config failed');
        },
      });

      chart.init();
      chart.render();

      // Should log the error
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('[Chart Error] test-chart'),
        expect.stringContaining('Chart config failed'),
        expect.anything()
      );

      // Should show placeholder
      const emptyState = container.querySelector('.chart-empty-state');
      expect(emptyState).not.toBeNull();
      expect(emptyState.textContent).toBe('Data not available');
    });

    it('should catch ECharts setOption exceptions and show placeholder', () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      mockEcharts.instance.setOption.mockImplementation(() => {
        throw new Error('ECharts render failed');
      });

      const chart = createChart({
        containerId: 'test-chart',
        datasetKey: 'test_dataset',
        filterable: false,
        whyThisMatters: 'Test',
        buildOption: () => ({ series: [] }),
      });

      chart.init();
      chart.render();

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('[Chart Error] test-chart'),
        expect.stringContaining('ECharts render failed'),
        expect.anything()
      );

      const emptyState = container.querySelector('.chart-empty-state');
      expect(emptyState).not.toBeNull();
    });

    it('should not affect other charts when one throws', () => {
      // Create a second container
      const container2 = document.createElement('div');
      container2.id = 'test-chart-2';
      document.body.appendChild(container2);

      vi.spyOn(console, 'error').mockImplementation(() => {});

      // Chart 1 throws
      const chart1 = createChart({
        containerId: 'test-chart',
        datasetKey: 'test_dataset',
        filterable: false,
        whyThisMatters: 'Test 1',
        buildOption: () => {
          throw new Error('Chart 1 failed');
        },
      });

      // Chart 2 works fine
      const buildOption2 = vi.fn(() => ({ series: [{ type: 'bar' }] }));
      const chart2 = createChart({
        containerId: 'test-chart-2',
        datasetKey: 'test_dataset',
        filterable: false,
        whyThisMatters: 'Test 2',
        buildOption: buildOption2,
      });

      chart1.init();
      chart2.init();
      chart1.render();
      chart2.render();

      // Chart 1 should show error state
      const emptyState1 = container.querySelector('.chart-empty-state');
      expect(emptyState1).not.toBeNull();

      // Chart 2 should render successfully
      expect(buildOption2).toHaveBeenCalled();
      expect(mockEcharts.instance.setOption).toHaveBeenCalledWith({ series: [{ type: 'bar' }] }, true);
    });
  });

  describe('onFilterChange()', () => {
    it('should re-render when filter state changes for filterable chart', () => {
      const buildOption = vi.fn(() => ({ series: [] }));
      const chart = createChart({
        containerId: 'test-chart',
        datasetKey: 'test_dataset',
        filterable: true,
        whyThisMatters: 'Test',
        buildOption,
      });

      chart.init();
      chart.render();

      // Simulate filter change
      window.__filterStateManager.getState.mockReturnValue({
        countries: ['US'],
        tiers: [],
        dateRange: null,
      });

      chart.onFilterChange({ countries: ['US'], tiers: [], dateRange: null });

      // buildOption should be called again (initial render + filter change)
      expect(buildOption).toHaveBeenCalledTimes(2);
    });

    it('should not re-render when chart is not filterable', () => {
      const buildOption = vi.fn(() => ({ series: [] }));
      const chart = createChart({
        containerId: 'test-chart',
        datasetKey: 'test_dataset',
        filterable: false,
        whyThisMatters: 'Test',
        buildOption,
      });

      chart.init();
      chart.render();

      chart.onFilterChange({ countries: ['US'], tiers: [], dateRange: null });

      // buildOption should only be called once (initial render)
      expect(buildOption).toHaveBeenCalledTimes(1);
    });
  });

  describe('dispose()', () => {
    it('should clean up ECharts instance', () => {
      const chart = createChart({
        containerId: 'test-chart',
        datasetKey: 'test_dataset',
        filterable: false,
        whyThisMatters: 'Test',
        buildOption: () => ({ series: [] }),
      });

      chart.init();
      chart.render();
      chart.dispose();

      expect(mockEcharts.instance.dispose).toHaveBeenCalled();
    });

    it('should unsubscribe from filter state', () => {
      const unsubFn = vi.fn();
      window.__filterStateManager.subscribe.mockReturnValue(unsubFn);

      const chart = createChart({
        containerId: 'test-chart',
        datasetKey: 'test_dataset',
        filterable: true,
        whyThisMatters: 'Test',
        buildOption: () => ({ series: [] }),
      });

      chart.init();
      chart.dispose();

      expect(unsubFn).toHaveBeenCalled();
    });

    it('should remove resize event listener', () => {
      const removeSpy = vi.spyOn(window, 'removeEventListener');

      const chart = createChart({
        containerId: 'test-chart',
        datasetKey: 'test_dataset',
        filterable: false,
        whyThisMatters: 'Test',
        buildOption: () => ({ series: [] }),
      });

      chart.init();
      chart.dispose();

      expect(removeSpy).toHaveBeenCalledWith('resize', expect.any(Function));
    });

    it('should not render after dispose', () => {
      const buildOption = vi.fn(() => ({ series: [] }));
      const chart = createChart({
        containerId: 'test-chart',
        datasetKey: 'test_dataset',
        filterable: false,
        whyThisMatters: 'Test',
        buildOption,
      });

      chart.init();
      chart.dispose();
      chart.render();

      expect(buildOption).not.toHaveBeenCalled();
    });
  });

  describe('showEmptyState()', () => {
    it('should display the provided message', () => {
      const chart = createChart({
        containerId: 'test-chart',
        datasetKey: 'test_dataset',
        filterable: false,
        whyThisMatters: 'Test',
        buildOption: () => ({}),
      });

      chart.init();
      chart.showEmptyState('Custom empty message');

      const emptyState = container.querySelector('.chart-empty-state');
      expect(emptyState).not.toBeNull();
      expect(emptyState.textContent).toBe('Custom empty message');
    });

    it('should have role="status" for accessibility', () => {
      const chart = createChart({
        containerId: 'test-chart',
        datasetKey: 'test_dataset',
        filterable: false,
        whyThisMatters: 'Test',
        buildOption: () => ({}),
      });

      chart.init();
      chart.showEmptyState('Test message');

      const emptyState = container.querySelector('.chart-empty-state');
      expect(emptyState.getAttribute('role')).toBe('status');
    });
  });

  describe('showError()', () => {
    it('should log error to console and show placeholder', () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const chart = createChart({
        containerId: 'test-chart',
        datasetKey: 'test_dataset',
        filterable: false,
        whyThisMatters: 'Test',
        buildOption: () => ({}),
      });

      chart.init();
      const error = new Error('Something went wrong');
      chart.showError('test-chart', error);

      expect(consoleSpy).toHaveBeenCalledWith(
        '[Chart Error] test-chart:',
        'Something went wrong',
        expect.anything()
      );

      const emptyState = container.querySelector('.chart-empty-state');
      expect(emptyState).not.toBeNull();
      expect(emptyState.textContent).toBe('Data not available');
    });
  });
});
