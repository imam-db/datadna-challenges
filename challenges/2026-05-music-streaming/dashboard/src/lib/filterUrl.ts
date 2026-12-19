// Filters kept in the URL (spec docs/specs/2026-05-filters.md), so a filtered view can be shared
// and survives a reload: ?country=FR,JP&tier=Premium&from=2023-01&to=2023-12.
// Unknown or malformed values are dropped rather than trusted.
import type { FilterState } from './state';

const TIERS = ['Free', 'Premium', 'Family'];
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const COUNTRY = /^[A-Z]{2}$/;
const KEYS = ['country', 'tier', 'from', 'to'];

const list = (v: string | null) => (v ? [...new Set(v.split(',').map((s) => s.trim()).filter(Boolean))] : []);

export function filtersFromSearch(search: string): FilterState {
  const p = new URLSearchParams(search);
  const countries = list(p.get('country')).map((c) => c.toUpperCase()).filter((c) => COUNTRY.test(c));
  const tiers = list(p.get('tier')).filter((t) => TIERS.includes(t));
  const from = p.get('from');
  const to = p.get('to');
  const dateRange: [string, string] | null =
    from && to && MONTH.test(from) && MONTH.test(to) && from <= to ? [from, to] : null;
  return { countries, tiers, dateRange };
}

/** The query string for a filter state, keeping other parameters (such as users=genuine). Starts with "?" or is empty. */
export function searchForFilters(search: string, state: FilterState): string {
  const p = new URLSearchParams(search);
  for (const k of KEYS) p.delete(k);
  if (state.countries.length) p.set('country', state.countries.join(','));
  if (state.tiers.length) p.set('tier', state.tiers.join(','));
  if (state.dateRange) {
    p.set('from', state.dateRange[0]);
    p.set('to', state.dateRange[1]);
  }
  // Keep the commas readable in the address bar.
  const s = p.toString().replace(/%2C/g, ',');
  return s ? `?${s}` : '';
}
