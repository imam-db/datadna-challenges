/**
 * KPI Tile Component — renders a single metric card with optional trend and caption.
 * Uses Tailwind CSS classes for dark theme styling.
 */

import { formatCurrency, formatPercent, formatCompactNumber } from '../formatters.js';

/**
 * Format a value based on the specified format type.
 * @param {number|string} value
 * @param {'currency'|'percent'|'compact'|'raw'} format
 * @returns {string}
 */
function formatValue(value, format) {
  if (typeof value === 'string') return value;

  switch (format) {
    case 'currency':
      return formatCurrency(value);
    case 'percent':
      return formatPercent(value);
    case 'compact':
      return formatCompactNumber(value);
    case 'raw':
    default:
      return typeof value === 'number' && Number.isFinite(value)
        ? value.toLocaleString('en-US')
        : '—';
  }
}

/**
 * Get the trend arrow character for a direction.
 * @param {'up'|'down'|'flat'} direction
 * @returns {string}
 */
function getTrendArrow(direction) {
  switch (direction) {
    case 'up':
      return '↑';
    case 'down':
      return '↓';
    case 'flat':
      return '→';
    default:
      return '';
  }
}

/**
 * Get the Tailwind color class for a trend direction.
 * @param {'up'|'down'|'flat'} direction
 * @returns {string}
 */
function getTrendColorClass(direction) {
  switch (direction) {
    case 'up':
      return 'text-[#1DB954]'; // lime-green accent for positive
    case 'down':
      return 'text-red-500';
    case 'flat':
      return 'text-gray-400';
    default:
      return 'text-gray-400';
  }
}

/**
 * Render a KPI tile into the given container element.
 *
 * @param {HTMLElement} container - The parent element to render into.
 * @param {object} config - KPI tile configuration.
 * @param {string} config.label - The metric label (e.g., "Current MRR").
 * @param {number|string} config.value - The metric value.
 * @param {'currency'|'percent'|'compact'|'raw'} config.format - How to format the value.
 * @param {object} [config.trend] - Optional trend indicator.
 * @param {'up'|'down'|'flat'} config.trend.direction - Trend direction.
 * @param {string} config.trend.label - Trend description (e.g., "+12% YoY").
 * @param {string} [config.caption] - Optional caption text below the value.
 */
export function renderKPITile(container, config) {
  const { label, value, format, trend, caption } = config;

  const formattedValue = formatValue(value, format);

  const tile = document.createElement('div');
  tile.className = 'bg-gray-800 rounded-lg p-4 flex flex-col gap-1';

  // Label
  const labelEl = document.createElement('span');
  labelEl.className = 'text-xs font-medium text-gray-400 uppercase tracking-wide';
  labelEl.textContent = label;
  tile.appendChild(labelEl);

  // Value
  const valueEl = document.createElement('span');
  valueEl.className = 'text-2xl font-bold text-white';
  valueEl.textContent = formattedValue;
  tile.appendChild(valueEl);

  // Trend indicator
  if (trend) {
    const trendEl = document.createElement('span');
    const colorClass = getTrendColorClass(trend.direction);
    trendEl.className = `text-sm font-medium ${colorClass} flex items-center gap-1`;

    const arrow = getTrendArrow(trend.direction);
    trendEl.textContent = `${arrow} ${trend.label}`;
    tile.appendChild(trendEl);
  }

  // Caption
  if (caption) {
    const captionEl = document.createElement('span');
    captionEl.className = 'text-xs text-gray-500 mt-1';
    captionEl.textContent = caption;
    tile.appendChild(captionEl);
  }

  container.appendChild(tile);
}
