import { COLORS } from '../charts/echarts';
import raw from '../generated/data.json';
import { linked, nameAt } from './linked';
import type { DashboardData } from './types';
import * as v from './views';

const data = raw as unknown as DashboardData;

describe('published data', () => {
  it('holds no colleague, requisition or response identifiers (ADR 0004)', () => {
    const text = JSON.stringify(data);
    for (const key of ['employee_id', 'requisition_id', 'response_id', 'snapshot_id', 'absence_id', 'manager_employee_id', 'hired_employee_id']) {
      expect(text).not.toContain(`"${key}"`);
    }
  });

  it('shows no survey result from fewer than 10 responses', () => {
    expect(data.reset.store_enps_vs_turnover.every((x) => x.responses >= 10)).toBe(true);
    expect(data.reset.enps_by_group.every((x) => x.responses >= 10)).toBe(true);
  });

  it('carries the synthetic data footer and three to five findings', () => {
    expect(data.meta.footer).toBe('Synthetic data, DataDNA December 2026 challenge.');
    expect(data.findings.length).toBeGreaterThanOrEqual(3);
    expect(data.findings.length).toBeLessThanOrEqual(5);
  });

  it('agrees with itself: the KPI change equals the stores and comparison sites changes', () => {
    const k = data.kpis;
    expect(k.store_pre_pct).toBe(data.reset.by_group.Stores['Pre-Reset']);
    const did = k.store_post_pct - k.store_pre_pct - (k.comparison_post_pct - k.comparison_pre_pct);
    expect(Math.abs(did - k.did_pp)).toBeLessThan(0.15);
    expect(data.turnover.tenure_at_exit.reduce((s, x) => s + x.leavers, 0)).toBe(data.turnover.voluntary_leavers);
  });
});

const all: [string, (d: DashboardData) => v.View][] = [
    ['turnoverTrend', v.turnoverTrend], ['resetBySiteType', v.resetBySiteType], ['storeChanges', v.storeChanges],
    ['storeReasons', v.storeReasons], ['enpsByWave', v.enpsByWave], ['enpsScatter', v.enpsScatter],
    ['tenureAtExit', v.tenureAtExit], ['firstYearBySource', v.firstYearBySource], ['byAgeBand', v.byAgeBand],
    ['timeToFill', v.timeToFill], ['offerAcceptance', v.offerAcceptance], ['absenceBySiteShift', v.absenceBySiteShift],
    ['absenceByQuarter', v.absenceByQuarter], ['absenceReasons', v.absenceReasons], ['gapByGrade', v.gapByGrade],
    ['womenByGrade', v.womenByGrade], ['womenBySite', v.womenBySite],
    ['earlyLeaversByPeriod', v.earlyLeaversByPeriod], ['ageByPeriod', v.ageByPeriod],
    ['storeStatements', v.storeStatements], ['storePreVsChange', v.storePreVsChange], ['headcountByMonth', v.headcountByMonth],
    ['ratingByPeriod', v.ratingByPeriod], ['leaverTypesByPeriod', v.leaverTypesByPeriod],
  ];

describe('views', () => {
  it.each(all)('%s gives a table whose rows match its columns', (_, fn) => {
    const { table } = fn(data);
    expect(table.rows.length).toBeGreaterThan(0);
    for (const row of table.rows) expect(row).toHaveLength(table.columns.length);
  });

  it('turnover trend has one value per month and group, null for the first two months of the rolling rate', () => {
    const { table } = v.turnoverTrend(data);
    expect(table.rows).toHaveLength(33);
    expect(table.rows[0].slice(1)).toEqual([null, null, null]);
    expect(table.rows[2].every((c) => c !== null)).toBe(true);
  });

  it('reset by site type: stores fell from 41.8% to 24.4%', () => {
    const store = v.resetBySiteType(data).table.rows.find((r) => r[0] === 'Store')!;
    expect(store).toEqual(['Store', 41.8, 24.4, -17.4]);
  });

  it('store changes: all 60 stores, the table sorted from the largest fall', () => {
    const rows = v.storeChanges(data).table.rows;
    expect(rows).toHaveLength(60);
    const changes = rows.map((r) => r[5] as number);
    expect([...changes].sort((a, b) => a - b)).toEqual(changes);
  });

  it('first-year resignations: referrals lowest, job boards highest', () => {
    const rows = v.firstYearBySource(data).table.rows;
    expect(rows[0][0]).toBe('Employee Referral');
    expect(rows[rows.length - 1][0]).toBe('Job Board');
  });

  it('offer acceptance leaves internal moves out of the chart but keeps them in the table', () => {
    const view = v.offerAcceptance(data);
    const labels = (view.option as { xAxis: { data: string[] } }).xAxis.data;
    expect(labels).not.toContain('Internal');
    expect(view.table.rows.map((r) => r[0])).toContain('Internal');
  });

  it('pay gap by grade leaves out the grade with one colleague', () => {
    const labels = (v.gapByGrade(data).option as { xAxis: { data: string[] } }).xAxis.data;
    expect(labels).not.toContain('G8');
  });

  it('formats points with a real minus sign', () => {
    expect(v.pp(-15.9)).toBe('−15.9 pts');
    expect(v.pp(2)).toBe('+2.0 pts');
  });
});

describe('95% intervals (spec 2026-12-sparklines-panels-intervals)', () => {
  it('the reset effect and its people have an interval that excludes zero', () => {
    const r = data.reset;
    expect(r.did_ci[0]).toBeLessThan(r.did_pp);
    expect(r.did_ci[1]).toBeGreaterThan(r.did_pp);
    expect(r.did_ci[1]).toBeLessThan(0);
    expect(r.value.avoided_ci[0]).toBeGreaterThan(0);
  });

  it('first-year resignation by source shows its interval as whiskers and in the table', () => {
    const view = v.firstYearBySource(data);
    const series = (view.option as { series: { type: string }[] }).series;
    expect(series.some((s) => s.type === 'custom')).toBe(true);
    expect(view.table.columns).toContain('95% interval');
    for (const x of data.turnover.first_year_by_source) expect(x.ci[0] <= x.rate_pct && x.rate_pct <= x.ci[1]).toBe(true);
  });
});

describe('charts of stores are linked (spec 2026-12-decision-first-linked-colours)', () => {
  const stores = new Set(data.reset.per_store.map((x) => x.site));
  const withMarks = all.map(([name, fn]) => [name, fn(data)] as const).filter(([, view]) => view.marks);

  it('all three of them', () => expect(withMarks.map(([n]) => n).sort()).toEqual(['enpsScatter', 'storeChanges', 'storePreVsChange']));

  it.each(withMarks)('%s: every mark is a store, drawn where the mark says', (_, view) => {
    const o = view.option as { series: { data: unknown[] }[]; yAxis: { data?: string[] } };
    for (const m of view.marks!) {
      expect(stores.has(m.name), m.name).toBe(true);
      const point = o.series[m.seriesIndex].data[m.dataIndex];
      expect(point).toBeDefined();
      if (Array.isArray(point)) expect(point).toContain(m.name);
      if (o.yAxis.data) expect(o.yAxis.data[m.dataIndex]).toBe(m.name);
    }
  });

  it('a store with several dots is not dimmed by its own other dot', () => {
    for (const [, view] of withMarks) {
      const names = view.marks!.map((m) => m.name);
      const several = new Set(names).size < names.length;
      for (const s of (view.option as { series: { emphasis: { focus: string } }[] }).series) expect(s.emphasis.focus).toBe(several ? 'none' : 'self');
    }
  });

  it('finds the name under a mark or an axis label, and tells every listener until it leaves', () => {
    const marks = [{ name: 'Doncaster', seriesIndex: 1, dataIndex: 4 }];
    expect(nameAt(marks, { seriesIndex: 1, dataIndex: 4 })).toBe('Doncaster');
    expect(nameAt(marks, { seriesIndex: 0, dataIndex: 4 })).toBeNull();
    expect(nameAt(marks, { componentType: 'yAxis', value: 'Doncaster' })).toBe('Doncaster');
    const seen: (string | null)[] = [];
    const off = linked.subscribe((x) => seen.push(x));
    linked.show('Doncaster');
    off();
    linked.show(null);
    expect(seen).toEqual(['Doncaster']);
  });
});

describe('one meaning per colour (ADR 0010)', () => {
  const judged = ['storeChanges', 'storePreVsChange', 'enpsByWave'];
  it.each(all)('%s: no amber or green, red only for a judgement, purple only for site types', (name, fn) => {
    const option = fn(data).option as { series: { itemStyle?: { color?: unknown } }[] };
    // Colours set by a function do not reach the JSON; read their source.
    const text = JSON.stringify(option) + option.series.map((s) => (typeof s.itemStyle?.color === 'function' ? String(s.itemStyle.color(name === 'storePreVsChange' ? { data: [0, 1] } : {})) : '')).join();
    expect(text).not.toContain(COLORS.warn);
    expect(text).not.toContain(COLORS.accent);
    expect(text.includes(COLORS.bad)).toBe(judged.includes(name));
    expect(text.includes(COLORS.purple)).toBe(name === 'headcountByMonth');
  });
});
