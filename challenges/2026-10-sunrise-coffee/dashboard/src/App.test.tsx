import { act, fireEvent, render, screen, within } from '@testing-library/react';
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
  it('opens on the summary with six KPIs, one line per finding and the full lists folded away', () => {
    show('');
    expect(screen.getByRole('heading', { level: 2, name: 'Summary' })).toBeInTheDocument();
    expect(screen.getAllByTestId('kpi-tile')).toHaveLength(6);
    expect(screen.getByText('18.8%')).toBeInTheDocument();
    expect(screen.getByText('−25.4%')).toBeInTheDocument();
    for (const x of data.short) expect(screen.getAllByText(x.title).length).toBeGreaterThan(0);
    expect(screen.getByText('Findings and recommendations in full').closest('details')).not.toHaveAttribute('open');
  });

  it.each(TABS.map((t) => [t.id, t.label]))('tab %s renders its charts and the footer', (id, label) => {
    const { container } = show(id);
    expect(screen.getByRole('heading', { level: 2, name: label })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: label })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getAllByTestId('chart-card').length).toBeGreaterThan(0);
    expect(screen.getByText('Synthetic data, DataDNA October 2026 challenge.')).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/NaN|undefined|-£|£-/);
  });

  it('follows the hash when it changes', () => {
    show('summary');
    act(() => {
      window.location.hash = '#loyalty';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(screen.getByRole('heading', { level: 2, name: 'Loyalty' })).toBeInTheDocument();
  });

  it('says which format the data does not have', () => {
    show('stores');
    expect(screen.getByText(/both in Luton, and no Retail Park stores/)).toBeInTheDocument();
  });

  it('switches a chart to its table', () => {
    show('calendar');
    const card = screen.getAllByTestId('chart-card')[0];
    fireEvent.click(within(card).getByRole('button', { name: 'Table' }));
    expect(within(card).getByRole('table')).toHaveTextContent('Saturday');
  });

  it('recalculates a new site from its sliders and presets', () => {
    show('sites');
    const profit = () => screen.getByText('Net profit a month').parentElement!.querySelector('dd')!.textContent;
    const before = profit();
    fireEvent.change(screen.getByLabelText(/Rent a month/), { target: { value: '12000' } });
    expect(profit()).not.toBe(before);
    fireEvent.change(screen.getByLabelText(/Staffing a month/), { target: { value: '32000' } });
    expect(profit()).toMatch(/^−£/);
    fireEvent.click(screen.getByRole('button', { name: 'Average store' }));
    expect(profit()).toBe(before);
  });
});
