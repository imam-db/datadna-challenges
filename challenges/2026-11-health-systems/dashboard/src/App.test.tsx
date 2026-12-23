import { readFileSync } from 'node:fs';
import { act, render, screen, within } from '@testing-library/react';
import raw from './generated/data.json';
import { App, TABS } from './App';
import type { DashboardData } from './lib/types';

const data = raw as unknown as DashboardData;

// ECharts needs a layout engine; jsdom has none, so the chart wrapper is replaced by a labelled box.
vi.mock('./components/EChart', () => ({
  EChart: ({ label }: { label?: string }) => <div role="img" aria-label={label} />,
}));

function show(hash: string) {
  window.history.replaceState(null, '', `/#${hash}`);
  return render(<App data={data} />);
}

describe('App', () => {
  it('opens on the summary with the decision, four KPIs, the trend and the findings', () => {
    render(<App data={data} />);
    expect(screen.getByRole('heading', { level: 2, name: 'Summary' })).toBeInTheDocument();
    expect(screen.getAllByTestId('kpi-tile')).toHaveLength(4);
    const decision = screen.getByRole('region', { name: "Find the UK's own cause for slow waits before funding any one" });
    expect(within(decision).getByText('1.99×')).toBeInTheDocument();
    expect(within(decision).getByText(/1\.35× as long \(95% CI 1\.\d\d–1\.\d\d\)/)).toBeInTheDocument();
    expect(within(decision).getByText('10.8 points')).toBeInTheDocument();
    expect(within(decision).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(['#electives', '#workforce', '#shock', '#electives']);
    expect(screen.getByRole('img', { name: /Intensive care emptied again after the pandemic/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Top findings' })).toBeInTheDocument();
  });

  it.each(TABS.map((t) => [t.id, t.label]))('tab %s renders its charts and the footer', (id, label) => {
    show(id);
    expect(screen.getByRole('heading', { level: 2, name: label })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: label })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getAllByTestId('chart-card').length).toBeGreaterThan(0);
    expect(screen.getByText('Synthetic data, DataDNA November 2026 challenge.')).toBeInTheDocument();
  });

  it('follows the hash when it changes', () => {
    render(<App data={data} />);
    act(() => {
      window.location.hash = '#workforce';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(screen.getByRole('heading', { level: 2, name: 'Workforce' })).toBeInTheDocument();
  });

  it('the electives tab compares the United Kingdom with the EU members, from the data', () => {
    show('electives');
    expect(screen.getByText('27 of 32')).toBeInTheDocument();
    expect(screen.getByText(/waited less than the EU in 2019 \(0\.87×\)/)).toBeInTheDocument();
  });

  it('the disease tab says diabetes is age-adjusted', () => {
    show('disease');
    expect(screen.getByText(/This rate is age-adjusted, so the rise is not populations getting older/)).toBeInTheDocument();
  });

  it('the shock tab shows excess deaths, still above zero', () => {
    show('shock');
    expect(screen.getByRole('heading', { name: /^Excess deaths peaked in 2021 Q1 and are still above zero$/ })).toBeInTheDocument();
    expect(screen.getByText(/Mexico is the only country below it/)).toBeInTheDocument();
  });

  it('the method tab lists how numbers are measured and what the data cannot show', () => {
    show('method');
    expect(screen.getByText('What the data cannot show')).toBeInTheDocument();
    expect(screen.getByText('Averages, not sums')).toBeInTheDocument();
    expect(screen.getByText(/United Kingdom and United States have 12 regions each/)).toBeInTheDocument();
  });


  it('the countries tab opens on the United Kingdom and follows a country in the hash', () => {
    show('countries');
    expect(screen.getByRole('combobox', { name: 'Country' })).toHaveValue('United Kingdom');
    expect(screen.getByRole('heading', { name: /^United Kingdom: waits 1\.99× their 2019 level in 2024$/ })).toBeInTheDocument();
    act(() => {
      window.location.hash = '#countries/New%20Zealand';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(screen.getByRole('combobox', { name: 'Country' })).toHaveValue('New Zealand');
    expect(screen.getByRole('heading', { name: /^New Zealand: waits .+× their 2019 level in 2024$/ })).toBeInTheDocument();
    const table = screen.getByRole('table', { name: 'Key measures for every country' });
    expect(within(table).getAllByRole('link')).toHaveLength(32); // every country, not "All regions"
    expect(within(table).getByRole('link', { name: 'New Zealand' })).toHaveAttribute('href', '#countries/New%20Zealand');
  });

  it('the electives tab says vacancies and spending do not explain recovery, and method has the weighting check', () => {
    show('electives');
    expect(screen.getByRole('heading', { name: 'Vacancies and spending do not explain who recovered' })).toBeInTheDocument();
    show('method');
    expect(screen.getByRole('table', { name: 'Headline numbers three ways' })).toBeInTheDocument();
  });

  it('recommendation 1 no longer ties funding to vacancies', () => {
    expect(data.recommendations[0].title).toMatch(/^Find out why/);
    expect(data.recommendations[0].text).not.toMatch(/Tie extra elective funding/);
  });

  it('the summary shows one line per finding and priority, with the full lists folded away', () => {
    render(<App data={data} />);
    expect(screen.getByText(data.short[0].title)).toBeInTheDocument();
    for (const x of data.recommendations_short) expect(screen.getByTestId('decision')).toHaveTextContent(x.title.replace(/\.$/, ''));
    expect(screen.getByText('Findings and recommendations in full')).toBeInTheDocument();
    expect(data.short).toHaveLength(data.findings.length);
    expect(data.recommendations_short).toHaveLength(data.recommendations.length);
    expect(data.short.every((x, i) => x.text.length < data.findings[i].text.length)).toBe(true);
  });

  it('KPI colour is a judgement: a doubled wait is red, not green (ADR 0008)', () => {
    render(<App data={data} />);
    const value = (label: string) => within(screen.getAllByTestId('kpi-tile').find((t) => t.textContent!.includes(label))!).getByText((_, el) => typeof el?.className === 'string' && el.className.includes('font-heading'));
    expect(value('Elective wait, 2021')).toHaveClass('text-bad');
    expect(value('UK staff vacancy rate')).toHaveClass('text-bad');
  });

  it('summary KPIs carry a sparkline that says where the trend went', () => {
    render(<App data={data} />);
    const sparks = screen.getAllByTestId('sparkline');
    expect(sparks).toHaveLength(4);
    expect(sparks[1].getAttribute('aria-label')).toMatch(/^Trend: .+% in 2018 Q1 to .+% in 2024 Q4$/);
  });

  it('an unknown hash falls back to the summary', () => {
    show('nope');
    expect(screen.getByRole('heading', { level: 2, name: 'Summary' })).toBeInTheDocument();
  });

  it('every chart card can switch to a table of the same numbers', () => {
    show('spending');
    const card = screen.getAllByTestId('chart-card')[0];
    act(() => within(card).getByRole('button', { name: 'Table' }).click());
    expect(within(card).getByRole('table')).toBeInTheDocument();
    expect(within(card).getByRole('cell', { name: '2024' })).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: 'Chart' })).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('small text is readable (spec 2026-12-headlines-summary-contrast)', () => {
  it('no text under 11 px and no faded muted text in the source', () => {
    const files = import.meta.glob(['./**/*.tsx'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
    expect(Object.keys(files).length).toBeGreaterThan(5);
    for (const [name, src] of Object.entries(files)) {
      expect([name, /text-\[(?:[0-9]|10)px\]|text-muted\/\d/.test(src)]).toEqual([name, false]);
    }
    expect(readFileSync('src/index.css', 'utf8')).toContain('--color-muted: #a3a3a3');
  });
});

import { cleanup } from '@testing-library/react';

describe('folded detail (spec 2026-12-fold-and-filtered-titles)', () => {
  it('keeps the cards the findings rest on open and folds the rest, closed', () => {
    for (const [hash, inside, open, folded] of [['shock', 'Readmissions and length of stay did not move in any phase', 3, 5], ['electives', 'The health system model does not explain who recovered', 4, 4]] as const) {
      cleanup();
      show(hash);
      const fold = screen.getByTestId('more-detail');
      expect(fold).toHaveTextContent(`More detail · ${folded} more`);
      expect(fold).not.toHaveAttribute('open');
      expect(within(fold).getByRole('heading', { name: inside })).toBeInTheDocument();
      expect(screen.getAllByTestId('chart-card').filter((c) => !fold.contains(c))).toHaveLength(open);
    }
  });

  it('calls a country above or below all regions only when its interval says so', () => {
    show('countries');
    expect(screen.getByRole('heading', { name: 'United Kingdom: vacancies above all regions' })).toBeInTheDocument();
    cleanup();
    show('countries/Kenya');
    expect(screen.getByRole('heading', { name: 'Kenya: vacancies not clearly different from all regions' })).toBeInTheDocument();
    expect(screen.getAllByText(/95% CI/).length).toBeGreaterThanOrEqual(6);
  });
});
