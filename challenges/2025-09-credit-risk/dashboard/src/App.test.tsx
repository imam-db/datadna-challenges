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
  it('opens on the summary with the decision, four KPIs, the main chart and the findings', () => {
    render(<App data={data} />);
    expect(screen.getAllByTestId('kpi-tile')).toHaveLength(4);
    const decision = screen.getByRole('region', { name: 'Refuse six loan profiles, not every weak grade' });
    for (const value of ['0 instead of 2,909', '100% → 30.7%', '17.0% → 25.0%', '60.1% and 57.9%']) expect(within(decision).getByText(value)).toBeInTheDocument();
    expect(within(decision).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(['#rules', '#defaults', '#price', '#fairness']);
    expect(screen.getByRole('img', { name: 'Six profiles avoid defaults without refusing good borrowers' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Top findings' })).toBeInTheDocument();
  });

  it.each(TABS.map((t) => [t.id, t.label]))('tab %s renders its charts and says the data is synthetic', (id, label) => {
    show(id);
    expect(screen.getByRole('heading', { level: 2, name: label })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: label })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getAllByTestId('chart-card').length).toBeGreaterThan(0);
    expect(screen.getByText('Synthetic data, DataDNA September 2025 challenge.')).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/undefined|NaN|[Rr]eal data/);
  });

  it('follows the hash when it changes', () => {
    render(<App data={data} />);
    act(() => {
      window.location.hash = '#price';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(screen.getByRole('heading', { level: 2, name: 'Price' })).toBeInTheDocument();
  });

  it('every chart offers its numbers as a table', async () => {
    const user = userEvent.setup();
    show('defaults');
    await user.click(screen.getAllByRole('button', { name: 'Table' })[0]);
    expect(screen.getByRole('table', { name: /every renter defaulted/ })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '26–30%' })).toBeInTheDocument();
  });

  it('tests lending rules: starts with the six profiles, follows the presets and single rules', async () => {
    const user = userEvent.setup();
    show('rules');
    const result = screen.getByTestId('tester-result');
    expect(within(result).getByText('66.2%')).toBeInTheDocument();
    expect(within(result).getByText('0', { exact: true })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Two cut-offs' }));
    expect(within(result).getByText('2,909')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Two cut-offs' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('checkbox', { name: 'Every loan of grade D to G' }));
    expect(within(result).getByText('1,138')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'No rule' }));
    expect(within(result).getByText('0.0%')).toBeInTheDocument();
    expect(within(result).getByText('21.8%')).toBeInTheDocument();
  });

  it('keeps small text readable: no 10 px text, no faded grey', () => {
    for (const f of ['src/App.tsx', 'src/tabs/Tabs.tsx', 'src/components/Card.tsx', 'src/components/Decision.tsx', 'src/components/RuleTester.tsx']) {
      expect(readFileSync(f, 'utf8')).not.toMatch(/text-\[10px\]|text-muted\/\d/);
    }
  });
});
