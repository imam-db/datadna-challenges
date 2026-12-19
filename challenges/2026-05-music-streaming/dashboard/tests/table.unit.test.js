/**
 * Unit tests for the sortable table component.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderTable } from '../src/components/table.js';

describe('renderTable', () => {
  let container;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  const sampleColumns = [
    { key: 'name', label: 'Artist', sortable: true },
    { key: 'plays', label: 'Plays', format: 'compact', sortable: true },
    { key: 'revenue', label: 'Revenue', format: 'currency', sortable: true },
    { key: 'skipRate', label: 'Skip Rate', format: 'percent', sortable: true },
  ];

  const sampleData = [
    { name: 'Artist A', plays: 50000, revenue: 12500.5, skipRate: 0.23 },
    { name: 'Artist B', plays: 120000, revenue: 35000, skipRate: 0.15 },
    { name: 'Artist C', plays: 8000, revenue: 2100, skipRate: 0.42 },
  ];

  it('renders a table with correct number of rows', () => {
    renderTable(container, { columns: sampleColumns, data: sampleData });

    const rows = container.querySelectorAll('tbody tr');
    expect(rows.length).toBe(3);
  });

  it('renders correct number of columns', () => {
    renderTable(container, { columns: sampleColumns, data: sampleData });

    const headerCells = container.querySelectorAll('thead th');
    expect(headerCells.length).toBe(4);
  });

  it('renders column labels in header', () => {
    renderTable(container, { columns: sampleColumns, data: sampleData });

    const headerCells = container.querySelectorAll('thead th');
    expect(headerCells[0].textContent).toContain('Artist');
    expect(headerCells[1].textContent).toContain('Plays');
    expect(headerCells[2].textContent).toContain('Revenue');
    expect(headerCells[3].textContent).toContain('Skip Rate');
  });

  it('formats cell values using specified formatters', () => {
    renderTable(container, { columns: sampleColumns, data: sampleData });

    const firstRow = container.querySelectorAll('tbody tr')[0];
    const cells = firstRow.querySelectorAll('td');

    expect(cells[0].textContent).toBe('Artist A');
    expect(cells[1].textContent).toBe('50.0K');
    expect(cells[2].textContent).toBe('$12,500.50');
    expect(cells[3].textContent).toBe('23.0%');
  });

  it('sorts ascending on first header click', () => {
    renderTable(container, { columns: sampleColumns, data: sampleData });

    // Click the "Plays" header to sort
    const playsHeader = container.querySelectorAll('thead th')[1];
    playsHeader.click();

    const rows = container.querySelectorAll('tbody tr');
    const firstCell = rows[0].querySelectorAll('td')[1];
    const lastCell = rows[2].querySelectorAll('td')[1];

    // 8000 < 50000 < 120000
    expect(firstCell.textContent).toBe('8.0K');
    expect(lastCell.textContent).toBe('120.0K');
  });

  it('sorts descending on second header click', () => {
    renderTable(container, { columns: sampleColumns, data: sampleData });

    const playsHeader = container.querySelectorAll('thead th')[1];
    playsHeader.click(); // asc
    playsHeader.click(); // desc

    const rows = container.querySelectorAll('tbody tr');
    const firstCell = rows[0].querySelectorAll('td')[1];
    const lastCell = rows[2].querySelectorAll('td')[1];

    // 120000 > 50000 > 8000
    expect(firstCell.textContent).toBe('120.0K');
    expect(lastCell.textContent).toBe('8.0K');
  });

  it('sorts string columns alphabetically', () => {
    renderTable(container, { columns: sampleColumns, data: sampleData });

    const nameHeader = container.querySelectorAll('thead th')[0];
    nameHeader.click(); // asc

    const rows = container.querySelectorAll('tbody tr');
    expect(rows[0].querySelectorAll('td')[0].textContent).toBe('Artist A');
    expect(rows[2].querySelectorAll('td')[0].textContent).toBe('Artist C');
  });

  it('calls onRowClick callback when a row is clicked', () => {
    const onRowClick = vi.fn();
    renderTable(container, { columns: sampleColumns, data: sampleData, onRowClick });

    const firstRow = container.querySelectorAll('tbody tr')[0];
    firstRow.click();

    expect(onRowClick).toHaveBeenCalledTimes(1);
    expect(onRowClick).toHaveBeenCalledWith(sampleData[0]);
  });

  it('does not add cursor-pointer class when no onRowClick', () => {
    renderTable(container, { columns: sampleColumns, data: sampleData });

    const firstRow = container.querySelectorAll('tbody tr')[0];
    expect(firstRow.className).not.toContain('cursor-pointer');
  });

  it('adds cursor-pointer class when onRowClick is provided', () => {
    renderTable(container, { columns: sampleColumns, data: sampleData, onRowClick: () => {} });

    const firstRow = container.querySelectorAll('tbody tr')[0];
    expect(firstRow.className).toContain('cursor-pointer');
  });

  it('renders empty state when data is empty', () => {
    renderTable(container, { columns: sampleColumns, data: [] });

    const emptyCell = container.querySelector('tbody td');
    expect(emptyCell.textContent).toBe('No data available');
    expect(emptyCell.colSpan).toBe(4);
  });

  it('handles null/undefined values gracefully', () => {
    const dataWithNulls = [
      { name: 'Artist X', plays: null, revenue: undefined, skipRate: 0.1 },
    ];
    renderTable(container, { columns: sampleColumns, data: dataWithNulls });

    const cells = container.querySelectorAll('tbody td');
    expect(cells[1].textContent).toBe('—');
    expect(cells[2].textContent).toBe('—');
  });

  it('supports custom format functions', () => {
    const customColumns = [
      { key: 'name', label: 'Name' },
      { key: 'score', label: 'Score', format: (v) => `${v}/100` },
    ];
    const data = [{ name: 'Test', score: 85 }];

    renderTable(container, { columns: customColumns, data });

    const scoreCell = container.querySelectorAll('tbody td')[1];
    expect(scoreCell.textContent).toBe('85/100');
  });

  it('applies dark theme classes', () => {
    renderTable(container, { columns: sampleColumns, data: sampleData });

    const thead = container.querySelector('thead');
    expect(thead.className).toContain('bg-gray-800');
    expect(thead.className).toContain('text-gray-400');

    const row = container.querySelector('tbody tr');
    expect(row.className).toContain('bg-gray-900');
    expect(row.className).toContain('hover:bg-gray-700');
    expect(row.className).toContain('text-gray-200');
  });

  it('truncates long text with max-width and truncate class', () => {
    const data = [{ name: 'A very long artist name that should be truncated', plays: 1000, revenue: 500, skipRate: 0.1 }];
    renderTable(container, { columns: sampleColumns, data });

    const nameCell = container.querySelectorAll('tbody td')[0];
    expect(nameCell.className).toContain('truncate');
    expect(nameCell.className).toContain('max-w-[200px]');
  });

  it('sets title attribute for tooltip on truncated cells', () => {
    const data = [{ name: 'Long Name', plays: 1000, revenue: 500, skipRate: 0.1 }];
    renderTable(container, { columns: sampleColumns, data });

    const nameCell = container.querySelectorAll('tbody td')[0];
    expect(nameCell.title).toBe('Long Name');
  });

  it('has overflow-x-auto wrapper for responsive handling', () => {
    renderTable(container, { columns: sampleColumns, data: sampleData });

    const wrapper = container.querySelector('div');
    expect(wrapper.className).toContain('overflow-x-auto');
  });

  describe('update method', () => {
    it('updates data and re-renders', () => {
      const instance = renderTable(container, { columns: sampleColumns, data: sampleData });

      const newData = [{ name: 'New Artist', plays: 999, revenue: 100, skipRate: 0.5 }];
      instance.update({ data: newData });

      const rows = container.querySelectorAll('tbody tr');
      expect(rows.length).toBe(1);
      expect(rows[0].querySelectorAll('td')[0].textContent).toBe('New Artist');
    });

    it('preserves sort state when data is updated', () => {
      const instance = renderTable(container, { columns: sampleColumns, data: sampleData });

      // Sort by plays ascending
      const playsHeader = container.querySelectorAll('thead th')[1];
      playsHeader.click();

      // Update with new data
      const newData = [
        { name: 'Z', plays: 300, revenue: 10, skipRate: 0.1 },
        { name: 'A', plays: 100, revenue: 20, skipRate: 0.2 },
        { name: 'M', plays: 200, revenue: 15, skipRate: 0.3 },
      ];
      instance.update({ data: newData });

      const rows = container.querySelectorAll('tbody tr');
      // Should still be sorted by plays ascending: 100, 200, 300
      expect(rows[0].querySelectorAll('td')[1].textContent).toBe('100');
      expect(rows[2].querySelectorAll('td')[1].textContent).toBe('300');
    });
  });

  describe('destroy method', () => {
    it('clears the container', () => {
      const instance = renderTable(container, { columns: sampleColumns, data: sampleData });
      instance.destroy();

      expect(container.innerHTML).toBe('');
    });
  });

  describe('non-sortable columns', () => {
    it('does not add click handler to non-sortable columns', () => {
      const columns = [
        { key: 'id', label: 'ID', sortable: false },
        { key: 'name', label: 'Name', sortable: true },
      ];
      const data = [
        { id: 1, name: 'B' },
        { id: 2, name: 'A' },
      ];

      renderTable(container, { columns, data });

      const idHeader = container.querySelectorAll('thead th')[0];
      expect(idHeader.className).not.toContain('cursor-pointer');

      // Clicking non-sortable header should not change order
      idHeader.click();
      const rows = container.querySelectorAll('tbody tr');
      expect(rows[0].querySelectorAll('td')[1].textContent).toBe('B');
    });
  });
});
