import { readFileSync } from 'node:fs';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChartCard } from './ChartCard';
import { KpiTile } from './KpiTile';
import { SortableTable } from './SortableTable';
import { FilterProvider } from '../store';

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

const wrap = (ui: React.ReactElement) => render(<FilterProvider>{ui}</FilterProvider>);

describe('KpiTile', () => {
  it('draws a sparkline that names where the trend started and ended', () => {
    render(<KpiTile label="MRR" value={8139} format="currency0" tone="good" spark={{ values: [45, 900, 8139], labels: ['Jan 2021', 'Jun 2022', 'Dec 2024'], digits: 0 }} />);
    const spark = screen.getByTestId('sparkline');
    expect(spark).toHaveAttribute('aria-label', 'Trend: 45 in Jan 2021 to 8,139 in Dec 2024');
    expect(spark.querySelector('circle')).toHaveClass('text-accent');
  });

  it('draws no sparkline from fewer than two points', () => {
    render(<KpiTile label="MRR" value={1} spark={{ values: [1], labels: ['Jan 2021'] }} />);
    expect(screen.queryByTestId('sparkline')).toBeNull();
  });

  it('is neutral unless the dashboard judges the number (ADR 0008)', () => {
    render(<KpiTile label="MRR" value={1} tone="neutral" />);
    render(<KpiTile label="Fraud" value={2} tone="bad" />);
    render(<KpiTile label="Plain" value={3} />);
    expect(screen.getByText('1')).toHaveClass('text-body');
    expect(screen.getByText('2')).toHaveClass('text-bad');
    expect(screen.getByText('3')).toHaveClass('text-body');
  });

  it('formats by type', () => {
    render(<KpiTile label="MRR" value={8138.5} format="currency" />);
    expect(screen.getByText('$8,138.50')).toBeInTheDocument();
  });
  it('shows a dash for non-finite values', () => {
    render(<KpiTile label="X" value={NaN} format="percent" />);
    expect(screen.getByText('—')).toBeInTheDocument();
  });
  it('renders trend and caption', () => {
    render(<KpiTile label="X" value={1} trend={{ direction: 'up', label: '+12% YoY' }} caption="note" />);
    expect(screen.getByText(/\+12% YoY/)).toBeInTheDocument();
    expect(screen.getByText('note')).toBeInTheDocument();
  });
});

describe('SortableTable', () => {
  const rows = [{ name: 'b', n: 2 }, { name: 'a', n: 10 }, { name: 'c', n: 1 }];
  const columns = [{ key: 'name', label: 'Name' }, { key: 'n', label: 'N', align: 'right' as const }];
  const order = () => screen.getAllByRole('row').slice(1).map((r) => within(r).getAllByRole('cell')[0].textContent);

  it('sorts numbers numerically, toggles direction, and sorts strings', async () => {
    render(<SortableTable columns={columns} rows={rows} />);
    await userEvent.click(screen.getByRole('button', { name: 'N' }));
    expect(order()).toEqual(['a', 'b', 'c']); // descending first
    await userEvent.click(screen.getByRole('button', { name: /^N [↑↓]/ }));
    expect(order()).toEqual(['c', 'b', 'a']);
    await userEvent.click(screen.getByRole('button', { name: 'Name' }));
    expect(order()).toEqual(['c', 'b', 'a']); // name descending
  });

  it('honours limit and default sort', () => {
    render(<SortableTable columns={columns} rows={rows} defaultSort={{ key: 'n', dir: 'desc' }} limit={2} />);
    expect(order()).toEqual(['a', 'b']);
  });
});

describe('ChartCard', () => {
  const ok = () => ({ series: [] });

  it('shows "Data not available" when the dataset is missing', () => {
    wrap(<ChartCard title="T" why="w" raw={undefined} build={ok} />);
    expect(screen.getByText('Data not available')).toBeInTheDocument();
  });

  it('shows the filtered-empty message when no rows survive the filter', () => {
    wrap(<ChartCard title="T" why="w" raw={[{ a: 1 }]} rows={[]} build={ok} />);
    expect(screen.getByText('No data for current filter selection')).toBeInTheDocument();
  });

  it('isolates a throwing chart: placeholder, sibling charts still render', () => {
    wrap(
      <>
        <ChartCard title="Broken" why="w" raw={[1]} rows={[1]} build={() => { throw new Error('boom'); }} />
        <ChartCard title="Other" why="w" raw={undefined} build={ok} />
      </>,
    );
    expect(within(screen.getByRole('region', { name: 'Broken' })).getByRole('alert')).toHaveTextContent(/could not be drawn/);
    expect(within(screen.getByRole('region', { name: 'Other' })).getByText('Data not available')).toBeInTheDocument();
  });

  it('reveals the why-this-matters text on focus and hides it on blur', async () => {
    wrap(<ChartCard title="T" why="Because it matters." raw={undefined} build={ok} />);
    const btn = screen.getByRole('button', { name: 'About this chart' });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    act(() => btn.focus());
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Because it matters.');
    act(() => btn.blur());
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});

describe('small text is readable (spec 2026-12-headlines-summary-contrast)', () => {
  it('no text under 11 px and no faded muted text in the source', () => {
    const files = import.meta.glob(['../**/*.tsx'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
    expect(Object.keys(files).length).toBeGreaterThan(10);
    for (const [name, src] of Object.entries(files)) {
      expect([name, /text-\[(?:[0-9]|10)px\]|text-muted\/\d/.test(src)]).toEqual([name, false]);
    }
    expect(readFileSync('src/index.css', 'utf8')).toContain('--color-muted: #a3a3a3');
  });
});
