import { readFileSync } from 'node:fs';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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
  it('opens on the summary with the decision, four KPIs, the shuffles and the findings', () => {
    render(<App data={data} />);
    expect(screen.getAllByTestId('kpi-tile')).toHaveLength(4);
    const decision = screen.getByRole('region', { name: 'Do not expand or shift work between terminals on this ranking' });
    for (const value of ['78 in 100', '0 to 1,000 h', '+12.0 h', '+40%']) expect(within(decision).getByText(value)).toBeInTheDocument();
    expect(within(decision).getByText(/95% CI −3.8 to 27.9/)).toBeInTheDocument();
    expect(within(decision).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(['#terminals', '#causes', '#terminals', '#suez']);
    expect(screen.getByRole('img', { name: 'Luck alone puts terminals further apart than they are' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Top findings' })).toBeInTheDocument();
  });

  it.each(TABS.map((t) => [t.id, t.label]))('tab %s renders its charts and the footer', (id, label) => {
    show(id);
    expect(screen.getByRole('heading', { level: 2, name: label })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: label })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getAllByTestId('chart-card').length).toBeGreaterThan(0);
    expect(screen.getByText('Synthetic data, DataDNA April 2026 challenge.')).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/undefined|NaN/);
  });

  it('follows the hash when it changes', () => {
    render(<App data={data} />);
    act(() => {
      window.location.hash = '#suez';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(screen.getByRole('heading', { level: 2, name: 'Suez and volume' })).toBeInTheDocument();
  });

  it('the lineup names the real ranking only after a choice, and starts again with new shuffles', async () => {
    const user = userEvent.setup();
    show('terminals');
    const box = screen.getByRole('region', { name: 'Which of these six is the real ranking?' });
    expect(within(box).queryByRole('button', { name: /real data/ })).toBeNull();
    expect(within(box).getByText('Pick a panel.')).toBeInTheDocument();
    await user.click(within(box).getByRole('button', { name: 'Panel A' }));
    expect(within(box).getByText(/^The real one is E, not A\./)).toBeInTheDocument();
    expect(within(box).getByRole('button', { name: 'Panel E, the real data' })).toBeDisabled();
    await user.click(within(box).getByRole('button', { name: 'Try with new shuffles' }));
    expect(within(box).queryByRole('button', { name: /real data/ })).toBeNull();
    await user.click(within(box).getByRole('button', { name: 'Panel B' }));
    expect(within(box).getByText(/^Yes, B is the real one\./)).toBeInTheDocument();
  });

  it('every chart offers its numbers as a table', async () => {
    const user = userEvent.setup();
    show('terminals');
    await user.click(screen.getAllByRole('button', { name: 'Table' })[0]);
    expect(screen.getByRole('table', { name: /range of chance/ })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Peter Griffin' })).toBeInTheDocument();
  });

  it('keeps small text readable: no 10 px text, no faded grey', () => {
    for (const f of ['src/App.tsx', 'src/tabs/Tabs.tsx', 'src/components/Card.tsx', 'src/components/Lineup.tsx', 'src/components/Decision.tsx']) {
      expect(readFileSync(f, 'utf8')).not.toMatch(/text-\[10px\]|text-muted\/\d/);
    }
  });
});
