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
    const decision = screen.getByRole('region', { name: 'Check identity harder when an account is opened' });
    for (const value of ['12 → 123 a month', '8.2% → 57.1%', '52.3%', '183 in a day']) expect(within(decision).getByText(value)).toBeInTheDocument();
    expect(within(decision).getByText(/95% CI 9.5 to 11.4/)).toBeInTheDocument();
    expect(within(decision).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(['#opened', '#late', '#money', '#peaks']);
    expect(screen.getByRole('img', { name: 'Accounts opened in someone’s name took off in 2022' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Top findings' })).toBeInTheDocument();
  });

  it.each(TABS.map((t) => [t.id, t.label]))('tab %s renders its charts and says the data is real', (id, label) => {
    show(id);
    expect(screen.getByRole('heading', { level: 2, name: label })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: label })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getAllByTestId('chart-card').length).toBeGreaterThan(0);
    expect(screen.getByText('Real data: CFPB Consumer Complaint Database, DataDNA October 2025 challenge.')).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/undefined|NaN|[Ss]ynthetic/);
  });

  it('follows the hash when it changes', () => {
    render(<App data={data} />);
    act(() => {
      window.location.hash = '#peaks';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(screen.getByRole('heading', { level: 2, name: 'Peaks' })).toBeInTheDocument();
  });

  it('every chart offers its numbers as a table', async () => {
    const user = userEvent.setup();
    show('late');
    await user.click(screen.getAllByRole('button', { name: 'Table' })[0]);
    expect(screen.getByRole('table', { name: /weekly alarm/ })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '24 May 2021' })).toBeInTheDocument();
  });

  it('keeps small text readable: no 10 px text, no faded grey', () => {
    for (const f of ['src/App.tsx', 'src/tabs/Tabs.tsx', 'src/components/Card.tsx', 'src/components/Decision.tsx']) {
      expect(readFileSync(f, 'utf8')).not.toMatch(/text-\[10px\]|text-muted\/\d/);
    }
  });
});
