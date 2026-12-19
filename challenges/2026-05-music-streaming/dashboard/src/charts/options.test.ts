import { retentionHeatmap, windowReached } from './options';
import type { CohortRow } from '../lib/types';

describe('windowReached', () => {
  it('is true only when the whole quarter has had the window before the data ends', () => {
    expect(windowReached('2022Q4', 730, '2024-12-31')).toBe(true); // 2022-12-31 + 730 days = 2024-12-30
    expect(windowReached('2023Q1', 730, '2024-12-31')).toBe(false); // 2023-03-31 + 730 days = 2025-03-30
    expect(windowReached('2024Q1', 180, '2024-12-31')).toBe(true);
    expect(windowReached('2024Q3', 180, '2024-12-31')).toBe(false);
  });

  it('keeps every cell when it cannot tell', () => {
    expect(windowReached('2023Q1', 730, undefined)).toBe(true);
    expect(windowReached('not a quarter', 730, '2024-12-31')).toBe(true);
  });
});

describe('retentionHeatmap', () => {
  it('leaves unreached windows blank instead of drawing the 0 the source writes', () => {
    const row = { signup_quarter: '2023Q1', cohort_size: 62, retention_30d: 96.8, retention_90d: 88.7, retention_180d: 72.6, retention_365d: 54.8, retention_730d: 0 } as CohortRow;
    const option = retentionHeatmap([row], '2024-12-31') as { series: { data: [number, number, number][] }[] };
    const cells = option.series[0].data;
    expect(cells).toHaveLength(4);
    expect(cells.some(([x]) => x === 4)).toBe(false);
  });
});
