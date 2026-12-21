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
  it('opens on the summary with six KPIs, the trend, findings and priorities', () => {
    render(<App data={data} />);
    expect(screen.getByRole('heading', { level: 2, name: 'Summary' })).toBeInTheDocument();
    expect(screen.getAllByTestId('kpi-tile')).toHaveLength(6);
    expect(screen.getByText('24.4%')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /stores against the sites without the reset/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Top findings' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Priorities for the 2027 people plan' })).toBeInTheDocument();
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
    expect(screen.getByText(/Turnover fell in 50 of 60 stores/)).toBeInTheDocument();
  });

  it('the method tab lists how numbers are measured and what the data cannot show', () => {
    show('method');
    expect(screen.getByRole('heading', { level: 2, name: 'Method' })).toBeInTheDocument();
    expect(screen.getByText('What the data cannot show')).toBeInTheDocument();
    expect(screen.getByText('Turnover without a leaver flag')).toBeInTheDocument();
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
