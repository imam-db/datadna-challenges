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
    expect(screen.getByText('24.4%')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Store turnover fell after the reset/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Top findings' })).toBeInTheDocument();
    const decision = screen.getByRole('region', { name: 'Keep the reset and test the rota in the contact centre next' });
    expect(within(decision).getByText('About 287')).toBeInTheDocument();
    expect(within(decision).getByText(/95% CI 192 to 383/)).toBeInTheDocument();
    expect(within(decision).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(['#reset', '#reset', '#losing', '#losing']);
  });

  it.each(TABS.map((t) => [t.id, t.label]))('tab %s renders its charts and the footer', (id, label) => {
    show(id);
    expect(screen.getByRole('heading', { level: 2, name: label })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: label })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getAllByTestId('chart-card').length).toBeGreaterThan(0);
    expect(screen.getByText('Synthetic data, DataDNA December 2026 challenge.')).toBeInTheDocument();
  });

  it('follows the hash when it changes', () => {
    render(<App data={data} />);
    act(() => {
      window.location.hash = '#pay';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(screen.getByRole('heading', { level: 2, name: 'Pay gap' })).toBeInTheDocument();
  });

  it('the reset tab states what the reset is worth, from the data', () => {
    show('reset');
    expect(screen.getByText('about 287')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Turnover fell in 50 of 60 stores' })).toBeInTheDocument();
  });

  it('the method tab lists how numbers are measured and what the data cannot show', () => {
    show('method');
    expect(screen.getByRole('heading', { level: 2, name: 'Method' })).toBeInTheDocument();
    expect(screen.getByText('What the data cannot show')).toBeInTheDocument();
    expect(screen.getByText('Turnover without a leaver flag')).toBeInTheDocument();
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

  it('summary KPIs carry a sparkline, and the reset effect its 95% interval', () => {
    render(<App data={data} />);
    const sparks = screen.getAllByTestId('sparkline');
    expect(sparks).toHaveLength(2);
    expect(sparks[0].getAttribute('aria-label')).toMatch(/^Trend: [\d.]+% in 2024-\d\d to [\d.]+% in 2026-09$/);
    expect(screen.getByText(/95% CI −21\.2 to −10\.7/)).toBeInTheDocument();
  });

  it('KPI colour is a judgement: levels are neutral, improvements green (ADR 0008)', () => {
    render(<App data={data} />);
    const value = (label: string) => within(screen.getAllByTestId('kpi-tile').find((t) => t.textContent!.includes(label))!).getByText((_, el) => typeof el?.className === 'string' && el.className.includes('font-heading'));
    expect(value('Sickness absence rate')).toHaveClass('text-body');
    expect(value('Store turnover, after the reset')).toHaveClass('text-accent');
  });

  it('an unknown hash falls back to the summary', () => {
    show('nope');
    expect(screen.getByRole('heading', { level: 2, name: 'Summary' })).toBeInTheDocument();
  });

  it('every chart card can switch to a table of the same numbers', async () => {
    show('reset');
    const card = screen.getAllByTestId('chart-card')[0];
    act(() => within(card).getByRole('button', { name: 'Table' }).click());
    expect(within(card).getByRole('table')).toBeInTheDocument();
    expect(within(card).getByRole('cell', { name: 'Store' })).toBeInTheDocument();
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
    for (const [hash, inside, open, folded] of [['reset', 'The rota and pay statements moved most; career moved least', 4, 3], ['losing', 'Performance ratings barely predict who resigns', 3, 4]] as const) {
      cleanup();
      show(hash);
      const fold = screen.getByTestId('more-detail');
      expect(fold).toHaveTextContent(`More detail · ${folded} more`);
      expect(fold).not.toHaveAttribute('open');
      expect(within(fold).getByRole('heading', { name: inside })).toBeInTheDocument();
      expect(screen.getAllByTestId('chart-card').filter((c) => !fold.contains(c))).toHaveLength(open);
    }
  });
});
