/**
 * Sortable table component for the Streaming Analytics Dashboard.
 *
 * Used for: artist leaderboard, track leaderboard, churn table, suspicious users table.
 *
 * Config: { columns: [{key, label, format?, sortable?}], data: row[], onRowClick? }
 *
 * Features:
 * - Click column header to sort ascending/descending
 * - Format cell values using formatters based on column config
 * - Row click callback for interactivity
 * - Responsive: truncate long text, handle many columns gracefully
 *
 * Dark theme: bg-gray-800 header, bg-gray-900 rows, hover:bg-gray-700
 * Text: text-gray-200 for values, text-gray-400 for headers
 */

import { formatCurrency, formatPercent, formatCompactNumber, formatDate } from '../formatters.js';

/**
 * Map of format names to formatter functions.
 * @type {Record<string, (value: any) => string>}
 */
const FORMATTERS = {
  currency: (v) => formatCurrency(v),
  percent: (v) => formatPercent(v),
  'percent-100': (v) => formatPercent(v, { inputRange: '0-100' }),
  compact: (v) => formatCompactNumber(v),
  date: (v) => formatDate(v),
  'date-month': (v) => formatDate(v, 'month'),
  'date-year': (v) => formatDate(v, 'year'),
};

/**
 * Compare two values for sorting.
 * Handles numbers, strings, null/undefined gracefully.
 *
 * @param {*} a
 * @param {*} b
 * @param {'asc'|'desc'} direction
 * @returns {number}
 */
function compareValues(a, b, direction) {
  // Nulls/undefined always sort to the end
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;

  let result;
  if (typeof a === 'number' && typeof b === 'number') {
    result = a - b;
  } else {
    result = String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
  }

  return direction === 'desc' ? -result : result;
}

/**
 * Format a cell value using the column's format configuration.
 *
 * @param {*} value - The raw cell value.
 * @param {string|Function|undefined} format - Format name, custom function, or undefined.
 * @returns {string} The formatted display string.
 */
function formatCellValue(value, format) {
  if (value == null) return '—';

  if (typeof format === 'function') {
    return format(value);
  }

  if (typeof format === 'string' && FORMATTERS[format]) {
    return FORMATTERS[format](value);
  }

  // Default: return value as string
  return String(value);
}

/**
 * Render a sortable table into the given container.
 *
 * @param {HTMLElement} container - The DOM element to render the table into.
 * @param {object} config - Table configuration.
 * @param {Array<{key: string, label: string, format?: string|Function, sortable?: boolean}>} config.columns - Column definitions.
 * @param {Array<object>} config.data - Array of row objects.
 * @param {Function} [config.onRowClick] - Optional callback invoked with the row object on click.
 * @returns {{ update: (newConfig: object) => void, destroy: () => void }}
 */
export function renderTable(container, config) {
  let { columns, data, onRowClick } = config;
  let sortState = { key: null, direction: 'asc' };
  let sortedData = [...data];

  /**
   * Sort data by the given column key.
   * @param {string} key
   */
  function sortBy(key) {
    if (sortState.key === key) {
      // Toggle direction
      sortState.direction = sortState.direction === 'asc' ? 'desc' : 'asc';
    } else {
      sortState.key = key;
      sortState.direction = 'asc';
    }

    sortedData = [...data].sort((a, b) =>
      compareValues(a[key], b[key], sortState.direction)
    );

    render();
  }

  /**
   * Build the sort indicator arrow for a column header.
   * @param {string} key
   * @returns {string} HTML string for the sort indicator.
   */
  function getSortIndicator(key) {
    if (sortState.key !== key) {
      return '<span class="ml-1 text-gray-600">⇅</span>';
    }
    const arrow = sortState.direction === 'asc' ? '↑' : '↓';
    return `<span class="ml-1 text-green-400">${arrow}</span>`;
  }

  /**
   * Render the table into the container.
   */
  function render() {
    const wrapper = document.createElement('div');
    wrapper.className = 'overflow-x-auto rounded-lg border border-gray-700';

    const table = document.createElement('table');
    table.className = 'w-full text-sm text-left';

    // Header
    const thead = document.createElement('thead');
    thead.className = 'bg-gray-800 text-gray-400 uppercase text-xs';

    const headerRow = document.createElement('tr');
    columns.forEach((col) => {
      const th = document.createElement('th');
      th.className = 'px-4 py-3 font-medium whitespace-nowrap';

      if (col.sortable !== false) {
        th.className += ' cursor-pointer select-none hover:text-gray-200 transition-colors';
        th.innerHTML = `<span class="inline-flex items-center">${col.label}${getSortIndicator(col.key)}</span>`;
        th.addEventListener('click', () => sortBy(col.key));
      } else {
        th.textContent = col.label;
      }

      headerRow.appendChild(th);
    });
    thead.appendChild(headerRow);
    table.appendChild(thead);

    // Body
    const tbody = document.createElement('tbody');
    tbody.className = 'divide-y divide-gray-700';

    if (sortedData.length === 0) {
      const emptyRow = document.createElement('tr');
      const emptyCell = document.createElement('td');
      emptyCell.colSpan = columns.length;
      emptyCell.className = 'px-4 py-8 text-center text-gray-500';
      emptyCell.textContent = 'No data available';
      emptyRow.appendChild(emptyCell);
      tbody.appendChild(emptyRow);
    } else {
      sortedData.forEach((row) => {
        const tr = document.createElement('tr');
        tr.className = 'bg-gray-900 hover:bg-gray-700 transition-colors text-gray-200';

        if (onRowClick) {
          tr.className += ' cursor-pointer';
          tr.addEventListener('click', () => onRowClick(row));
        }

        columns.forEach((col) => {
          const td = document.createElement('td');
          td.className = 'px-4 py-3 max-w-[200px] truncate';
          td.textContent = formatCellValue(row[col.key], col.format);
          td.title = formatCellValue(row[col.key], col.format);
          tr.appendChild(td);
        });

        tbody.appendChild(tr);
      });
    }

    table.appendChild(tbody);
    wrapper.appendChild(table);

    // Clear container and append
    container.innerHTML = '';
    container.appendChild(wrapper);
  }

  // Initial render
  render();

  // Return control interface
  return {
    /**
     * Update the table with new configuration.
     * @param {object} newConfig
     */
    update(newConfig) {
      if (newConfig.columns) columns = newConfig.columns;
      if (newConfig.data) {
        data = newConfig.data;
        // Re-apply current sort if active
        if (sortState.key) {
          sortedData = [...data].sort((a, b) =>
            compareValues(a[sortState.key], b[sortState.key], sortState.direction)
          );
        } else {
          sortedData = [...data];
        }
      }
      if (newConfig.onRowClick !== undefined) onRowClick = newConfig.onRowClick;
      render();
    },

    /**
     * Destroy the table and clean up.
     */
    destroy() {
      container.innerHTML = '';
    },
  };
}
