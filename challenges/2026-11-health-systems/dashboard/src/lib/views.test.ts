import { COLORS } from '../charts/echarts';
import raw from '../generated/data.json';
import type { DashboardData } from './types';
import * as v from './views';

const data = raw as unknown as DashboardData;
type Obj = Record<string, any>;

describe('published data', () => {
  it('holds no row identifiers (ADR 0004)', () => {
    const text = JSON.stringify(data);
    for (const key of ['perf_id', 'workforce_id', 'system_id', 'country_id', 'date_id']) {
      expect(text).not.toContain(`"${key}"`);
    }
  });

  it('carries the synthetic data footer and three to five findings', () => {
    expect(data.meta.footer).toBe('Synthetic data, DataDNA November 2026 challenge.');
    expect(data.findings.length).toBeGreaterThanOrEqual(3);
    expect(data.findings.length).toBeLessThanOrEqual(5);
    expect(data.method.length).toBeGreaterThan(0);
    expect(data.caveats.length).toBeGreaterThan(0);
  });

  it('covers every country, region, quarter and region-year', () => {
    expect(data.countries).toHaveLength(32);
    expect(data.countries.reduce((s, c) => s + c.regions, 0)).toBe(212);
    expect(data.countries.filter((c) => c.eu)).toHaveLength(10);
    expect(data.countries.find((c) => c.country === 'United Kingdom')?.eu).toBe(false);
    expect(data.shock.quarters).toHaveLength(28);
    expect(data.workforce.points).toHaveLength(1484);
  });

  it('agrees with itself: KPIs match the tables they come from', () => {
    const k = data.kpis;
    const phase = (p: string) => data.shock.by_phase.find((x) => x.phase === p)!;
    expect(k.icu_acute).toBe(phase('Acute Pandemic').icu_occupancy_pct);
    expect(k.ed_recovery).toBe(phase('Recovery').ed_4hr_pct);
    const y = (n: number) => data.electives.by_year.find((x) => x.year === n)!.wait;
    expect(Math.abs(y(2021) / y(2019) - k.elective_ratio)).toBeLessThan(0.01);
    expect(k.uk_to_eu_2024).toBe(data.electives.uk_eu_by_year.find((x) => x.year === 2024)!.uk_to_eu);
    expect(k.vacancy_ratio).toBe(data.workforce.uk_eu_vacancy.ratio);
    expect(data.electives.by_country.filter((c) => c.ratio >= 1.5)).toHaveLength(data.electives.at_least_1_5);
  });
});

describe('views', () => {
  it('shock trend: two lines of 28 quarters with the acute and recovery phases shaded', () => {
    const o = v.shockTrend(data).option as Obj;
    expect(o.series).toHaveLength(2);
    expect(o.series[0].data).toHaveLength(28);
    expect(o.series[0].markArea.data.map((b: Obj[]) => b[0].name)).toEqual(['Acute Pandemic', 'Recovery']);
  });

  it('ICU by country: one bar per country, Recovery peaks marked', () => {
    const view = v.icuByCountry(data);
    const bars = (view.option as Obj).series[0].data as Obj[];
    expect(bars).toHaveLength(32);
    const blue = bars.filter((b) => b.itemStyle.color === COLORS.blue).length;
    expect(blue).toBe(data.shock.icu_by_country.filter((c) => c.peak_phase === 'Recovery').length);
    expect(view.table.rows[0][0]).toBe([...data.shock.icu_by_country].sort((a, b) => b.change - a.change)[0].country);
  });

  it('elective ratios: sorted bars with the overall ratio as a line', () => {
    const o = v.electiveRatios(data).option as Obj;
    const vals = o.series[0].data.map((d: Obj) => d.value);
    expect(vals).toEqual([...vals].sort((a: number, b: number) => a - b));
    expect(o.series[0].markLine.data[0].xAxis).toBe(data.electives.ratio_2021_2019);
  });

  it('Nordic recovery: five countries, 16 quarters, a line at the 2019 level', () => {
    const view = v.nordicRecovery(data);
    expect((view.option as Obj).series).toHaveLength(5);
    expect(view.table.rows).toHaveLength(16);
  });

  it('burnout scatter: every region-year once, plus the fitted line', () => {
    const o = v.burnoutScatter(data).option as Obj;
    const dots = o.series.filter((s: Obj) => s.type === 'scatter').reduce((n: number, s: Obj) => n + s.data.length, 0);
    expect(dots).toBe(1484);
    expect(o.series.at(-1).name).toBe('Fitted line');
  });

  it('cancer index starts both groups at 100', () => {
    const o = v.cancerIndex(data).option as Obj;
    expect(o.series.map((s: Obj) => s.data[0])).toEqual([100, 100]);
  });

  it('excess deaths: 28 quarters, still above zero after the pandemic in all but one country', () => {
    expect(((v.excessTrend(data).option as Obj).series[0].data as Obj[]).length).toBe(28);
    const post = data.shock.quarters.filter((q) => q.phase === 'Post-Pandemic').map((q) => q.excess);
    expect(post.every((x) => x > 0)).toBe(true);
    expect(data.shock.excess_by_country.filter((c) => c.post > 0)).toHaveLength(data.shock.excess_still_above);
    expect(v.excessByCountry(data).table.rows).toHaveLength(32);
  });

  it('health system model: five models covering all 32 countries, ranges overlap', () => {
    const m = data.electives.by_model;
    expect(m.reduce((n, x) => n + x.countries, 0)).toBe(32);
    expect(m.flatMap((x) => x.names)).toHaveLength(32);
    const multi = m.filter((x) => x.countries > 1);
    // Overlap: every model's range reaches past at least one other model's median.
    for (const x of multi) expect(multi.some((y) => y !== x && y.rise >= x.rise_min && y.rise <= x.rise_max)).toBe(true);
    expect(v.beveridgeRecovery(data).table.rows).toHaveLength(12);
  });

  it('country views work for every country and agree with the other tabs', () => {
    for (const c of data.by_country.countries) {
      for (const f of [v.countryPhases, v.countryExcess, v.countryWaits, v.countryVacancy, v.countryBurnout]) {
        const t = f(data, c).table;
        expect(t.rows.length, c.country).toBeGreaterThan(0);
        for (const r of t.rows) expect(r.length).toBe(t.columns.length);
      }
    }
    const uk = data.by_country.countries.find((c) => c.country === 'United Kingdom')!;
    expect(uk.summary.wait_2024_2019).toBe(data.electives.uk_eu_by_year.find((x) => x.year === 2024)!.uk_vs_2019);
    expect(uk.summary.excess_post).toBe(data.shock.excess_by_country.find((x) => x.country === 'United Kingdom')!.post);
    expect(data.by_country.all.summary.wait_2021_2019).toBe(data.electives.ratio_2021_2019);
  });

  it('no country measure explains recovery once the United Kingdom is left out', () => {
    for (const x of data.electives.drivers) expect(Math.abs(x.all_no_uk), x.measure).toBeLessThan(0.4);
    const vac = data.electives.drivers.find((x) => x.measure.startsWith('Vacancy'))!;
    expect(vac.high).toBeGreaterThan(0.5);
    expect(Math.abs(vac.high_no_uk)).toBeLessThan(0.3);
    const pts = data.electives.drivers_scatter;
    const uk = pts.find((p) => p.country === 'United Kingdom')!;
    expect(uk.recovery).toBe(Math.max(...pts.map((p) => p.recovery)));
    expect(v.vacancyRecovery(data).table.rows).toHaveLength(32);
  });

  it('the weighting check keeps the brief\'s numbers in its first column', () => {
    const w = data.by_country.weighting;
    expect(w.rows.find((r) => r.measure.startsWith('Elective'))!.values[0]).toBe(data.electives.ratio_2021_2019);
    for (const r of w.rows) expect(r.values).toHaveLength(w.columns.length);
  });

  it('every view has a table with as many cells per row as columns', () => {
    const views = Object.entries(v).filter(([name, f]) => typeof f === 'function' && !['pct', 'shortRegion'].includes(name));
    for (const [name, f] of views) {
      const t = (f as unknown as (d: DashboardData, c: unknown) => v.View)(data, data.by_country.countries[0]).table;
      expect(t.rows.length, name).toBeGreaterThan(0);
      for (const r of t.rows) expect(r.length, name).toBe(t.columns.length);
    }
  });
});

const views = Object.entries(v).flatMap(([name, f]) => {
  if (typeof f !== 'function' || f.length !== 1) return [];
  try {
    const out = (f as (d: DashboardData) => Obj)(data);
    return out && out.option ? [[name, out.option as Obj] as const] : [];
  } catch {
    return [];
  }
});

describe('two panels, not two axes; 95% intervals (spec 2026-12-sparklines-panels-intervals)', () => {
  it('finds the chart views', () => {
    expect(views.length).toBeGreaterThan(20);
  });

  it.each(views.map(([n, o]) => [n, o]))('%s has no more value axes than grids', (_, o) => {
    const arr = (x: unknown) => (Array.isArray(x) ? x : x ? [x] : []);
    const grids = arr(o.grid).length || 1;
    const valueY = arr(o.yAxis).filter((y: Obj) => y.type === 'value');
    expect(valueY.length).toBeLessThanOrEqual(grids);
    for (const s of arr(o.series)) expect((s as Obj).yAxisIndex ?? 0).toBe((s as Obj).xAxisIndex ?? (s as Obj).yAxisIndex ?? 0);
  });

  it('the former dual-axis charts are two panels sharing their categories', () => {
    for (const f of [v.flatMetrics, v.burnoutVacancyByYear, v.slowMeasures]) {
      const o = f(data).option as Obj;
      expect(o.grid).toHaveLength(2);
      expect(o.xAxis[0].data).toEqual(o.xAxis[1].data);
      expect(o.xAxis[0].axisLabel.show).toBe(false);
    }
  });

  it('every driver correlation has an interval around it, and the table shows it', () => {
    for (const r of data.electives.drivers) {
      for (const k of ['all', 'all_no_uk', 'high', 'high_no_uk'] as const) {
        const ci = r[`${k}_ci`];
        expect(ci[0]).toBeLessThanOrEqual(r[k]);
        expect(ci[1]).toBeGreaterThanOrEqual(r[k]);
      }
    }
    const t = v.recoveryDrivers(data).table;
    expect(t.columns[1]).toContain('95% CI');
    expect(String(t.rows[0][1])).toMatch(/\(.+ to .+\)/);
  });

  it('the interval around vacancies without the UK crosses zero: no clear link', () => {
    const vac = data.electives.drivers.find((r) => r.measure.startsWith('Vacancy'))!;
    expect(vac.all_no_uk_ci[0]).toBeLessThan(0);
    expect(vac.all_no_uk_ci[1]).toBeGreaterThan(0);
  });
});

describe('annotations and country intervals (docs/specs/2026-12-annotations-and-last-intervals.md)', () => {
  const marks = (o: Obj) => (o.series as Obj[]).flatMap((s) => s.markPoint?.data ?? []) as Obj[];

  it('marks the largest value of each trend, read from the data', () => {
    const q = data.shock.quarters;
    const [icu, ed] = marks(v.shockTrend(data).option as Obj);
    expect(icu.coord[1]).toBe(Math.max(...q.map((x) => x.icu)));
    expect(ed.coord[1]).toBe(Math.min(...q.map((x) => x.ed)));
    expect(marks(v.excessTrend(data).option as Obj)[0].coord).toEqual([data.shock.excess_peak.quarter, data.shock.excess_peak.excess]);
    expect(marks(v.burnoutVacancyByYear(data).option as Obj)[0].coord[0]).toBe(String(data.workforce.burnout_peak.year));
    expect(marks(v.ukEuWaits(data).option as Obj)[0].value).toBe('UK passes the EU, 2022');
  });

  it('gives every country intervals that contain its own values', () => {
    for (const c of data.by_country.countries) {
      for (const [k, [lo, hi]] of Object.entries(c.ci)) {
        const value = c.summary[k as keyof typeof c.ci];
        expect(value, `${c.country} ${k}`).toBeGreaterThanOrEqual(lo);
        expect(value, `${c.country} ${k}`).toBeLessThanOrEqual(hi);
      }
    }
  });
});

describe('charts of countries are linked (spec 2026-12-decision-first-linked-colours)', () => {
  const linkedViews = [v.excessByCountry, v.icuByCountry, v.electiveRatios, v.beveridgeRecovery, v.vacancyRecovery, v.spendEuCountries, v.regionsPerCountry];
  const countries = new Set(data.by_country.countries.map((c) => c.country));

  it.each(linkedViews.map((f) => [f.name, f] as const))('%s: every mark is a country with a page, drawn where the mark says', (_, f) => {
    const view = f(data);
    const o = view.option as Obj;
    expect(view.marks!.length).toBeGreaterThan(5);
    for (const m of view.marks!) {
      expect(countries.has(m.name), m.name).toBe(true);
      const point = o.series[m.seriesIndex].data[m.dataIndex];
      expect(point).toBeDefined();
      if (Array.isArray(point)) expect(point).toContain(m.name);
      if (o.yAxis.data) expect(o.yAxis.data[m.dataIndex]).toBe(m.name);
    }
  });
});

describe('one meaning per colour (ADR 0010)', () => {
  const uk = data.by_country.countries.find((c) => c.country === 'United Kingdom')!;
  const all: (readonly [string, Obj])[] = [...views, ...[v.countryPhases, v.countryExcess, v.countryWaits, v.countryVacancy, v.countryBurnout].map((f, i) => [`country chart ${i + 1}`, f(data, uk).option as Obj] as const)];
  const categories = ['edByRegion', 'nordicRecovery', 'cvdTrend', 'diabetesTrend', 'diseaseSlopes'];

  it.each(all)('%s: no green, amber or red; purple only for categories', (name, option) => {
    // Interval whiskers keep their colour in itemStyle too, so the JSON shows every colour used.
    const text = JSON.stringify(option);
    for (const c of [COLORS.accent, COLORS.warn, COLORS.bad, COLORS.yellow]) expect(text).not.toContain(c);
    expect(text.includes(COLORS.purple)).toBe(categories.includes(name));
  });

  it('six regions stay apart: no two lines share both colour and dash', () => {
    const s = (v.cvdTrend(data).option as Obj).series as Obj[];
    expect(new Set(s.map((x) => `${x.lineStyle.color} ${x.lineStyle.type}`)).size).toBe(s.length);
  });
});
