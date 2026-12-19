const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** '2024-12' -> 'Dec 2024'. */
export function monthLabel(ym: string | undefined): string {
  if (!ym || !/^\d{4}-\d{2}/.test(ym)) return ym ?? '';
  return `${MONTHS[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;
}

/** The period the numbers cover: 'Mar 2023 – Jun 2024' for a date range, otherwise the years of the data ('2021–2024'). */
export function rangeLabel(range: readonly string[] | null, first?: string, last?: string): string {
  if (range) return range[0] === range[1] ? monthLabel(range[0]) : `${monthLabel(range[0])} – ${monthLabel(range[1])}`;
  if (first && last) return `${first.slice(0, 4)}–${last.slice(0, 4)}`;
  return 'all months';
}
