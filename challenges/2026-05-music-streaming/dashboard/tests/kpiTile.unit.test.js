import { describe, it, expect, beforeEach } from 'vitest';
import { renderKPITile } from '../src/components/kpiTile.js';

describe('renderKPITile', () => {
  let container;

  beforeEach(() => {
    container = document.createElement('div');
  });

  it('renders a tile with label and currency-formatted value', () => {
    renderKPITile(container, {
      label: 'Current MRR',
      value: 1234567,
      format: 'currency',
    });

    const tile = container.firstElementChild;
    expect(tile).not.toBeNull();
    expect(tile.textContent).toContain('Current MRR');
    expect(tile.textContent).toContain('$1,234,567.00');
  });

  it('renders a tile with percent-formatted value', () => {
    renderKPITile(container, {
      label: 'Skip Rate',
      value: 0.342,
      format: 'percent',
    });

    const tile = container.firstElementChild;
    expect(tile.textContent).toContain('Skip Rate');
    expect(tile.textContent).toContain('34.2%');
  });

  it('renders a tile with compact-formatted value', () => {
    renderKPITile(container, {
      label: 'Total Listening Hours',
      value: 5400000,
      format: 'compact',
    });

    const tile = container.firstElementChild;
    expect(tile.textContent).toContain('Total Listening Hours');
    expect(tile.textContent).toContain('5.4M');
  });

  it('renders a tile with raw format', () => {
    renderKPITile(container, {
      label: 'Active Users',
      value: 42500,
      format: 'raw',
    });

    const tile = container.firstElementChild;
    expect(tile.textContent).toContain('Active Users');
    expect(tile.textContent).toContain('42,500');
  });

  it('renders a string value as-is regardless of format', () => {
    renderKPITile(container, {
      label: 'Status',
      value: 'Healthy',
      format: 'raw',
    });

    const tile = container.firstElementChild;
    expect(tile.textContent).toContain('Healthy');
  });

  it('renders an upward trend indicator with green color', () => {
    renderKPITile(container, {
      label: 'MRR',
      value: 100000,
      format: 'currency',
      trend: { direction: 'up', label: '+12% YoY' },
    });

    const tile = container.firstElementChild;
    expect(tile.textContent).toContain('↑');
    expect(tile.textContent).toContain('+12% YoY');

    const trendEl = tile.querySelector('.text-\\[\\#1DB954\\]');
    expect(trendEl).not.toBeNull();
  });

  it('renders a downward trend indicator with red color', () => {
    renderKPITile(container, {
      label: 'Churn',
      value: 0.05,
      format: 'percent',
      trend: { direction: 'down', label: '-2% MoM' },
    });

    const tile = container.firstElementChild;
    expect(tile.textContent).toContain('↓');
    expect(tile.textContent).toContain('-2% MoM');

    const trendEl = tile.querySelector('.text-red-500');
    expect(trendEl).not.toBeNull();
  });

  it('renders a flat trend indicator with gray color', () => {
    renderKPITile(container, {
      label: 'ARPU',
      value: 9.99,
      format: 'currency',
      trend: { direction: 'flat', label: 'No change' },
    });

    const tile = container.firstElementChild;
    expect(tile.textContent).toContain('→');
    expect(tile.textContent).toContain('No change');

    const trendEl = tile.querySelector('.text-gray-400');
    expect(trendEl).not.toBeNull();
  });

  it('renders optional caption text', () => {
    renderKPITile(container, {
      label: 'Fraud Share',
      value: 0.27,
      format: 'percent',
      caption: 'Above threshold — action required',
    });

    const tile = container.firstElementChild;
    expect(tile.textContent).toContain('Above threshold — action required');
  });

  it('does not render trend element when trend is not provided', () => {
    renderKPITile(container, {
      label: 'Test',
      value: 100,
      format: 'raw',
    });

    const tile = container.firstElementChild;
    // Should have label + value = 2 children (no trend, no caption)
    expect(tile.children.length).toBe(2);
  });

  it('does not render caption element when caption is not provided', () => {
    renderKPITile(container, {
      label: 'Test',
      value: 100,
      format: 'raw',
      trend: { direction: 'up', label: '+5%' },
    });

    const tile = container.firstElementChild;
    // Should have label + value + trend = 3 children (no caption)
    expect(tile.children.length).toBe(3);
  });

  it('applies dark theme card styling', () => {
    renderKPITile(container, {
      label: 'Test',
      value: 100,
      format: 'raw',
    });

    const tile = container.firstElementChild;
    expect(tile.className).toContain('bg-gray-800');
    expect(tile.className).toContain('rounded-lg');
    expect(tile.className).toContain('p-4');
  });

  it('handles non-finite values gracefully', () => {
    renderKPITile(container, {
      label: 'Broken Metric',
      value: NaN,
      format: 'currency',
    });

    const tile = container.firstElementChild;
    expect(tile.textContent).toContain('—');
  });
});
