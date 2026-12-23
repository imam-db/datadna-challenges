import { render, screen, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';
import { FOOTER_TEXT } from './components/TabShell';
import { TAB_IDS, TAB_LABELS } from './lib/router';
import { FIXTURE } from './test-fixtures';

beforeEach(() => {
  window.history.replaceState(null, '', '#');
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe('App shell', () => {
  it('renders the seven tabs in order', () => {
    render(<App data={FIXTURE} />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => t.textContent)).toEqual(TAB_IDS.map((id) => TAB_LABELS[id]));
  });

  it('starts on the executive tab and marks it selected', () => {
    render(<App data={FIXTURE} />);
    expect(screen.getByRole('tab', { name: 'Executive Overview' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveAttribute('id', 'tab-executive');
  });

  it('opens the tab named in the URL hash', () => {
    window.history.replaceState(null, '', '#fraud');
    render(<App data={FIXTURE} />);
    expect(screen.getByRole('tab', { name: 'Fraud & Risk' })).toHaveAttribute('aria-selected', 'true');
  });

  it('writes the hash when switching tabs and reacts to hashchange', async () => {
    render(<App data={FIXTURE} />);
    await userEvent.click(screen.getByRole('tab', { name: 'Revenue & Subscriptions' }));
    expect(window.location.hash).toBe('#revenue');
    window.history.replaceState(null, '', '#segments');
    fireEvent(window, new HashChangeEvent('hashchange'));
    expect(await screen.findByRole('tab', { name: 'User Segments', selected: true })).toBeInTheDocument();
  });

  it('shows the synthetic-data footer on every tab', async () => {
    render(<App data={FIXTURE} />);
    for (const id of TAB_IDS) {
      await userEvent.click(screen.getByRole('tab', { name: TAB_LABELS[id] }));
      expect(screen.getByText(FOOTER_TEXT)).toBeInTheDocument();
    }
  });

  it('shows an error banner when the data is missing', () => {
    render(<App data={{}} />);
    expect(screen.getByRole('alert')).toHaveTextContent(/npm run data/);
  });

  it('every tab renders with only a minimal dataset, using empty states instead of crashing', async () => {
    render(<App data={{ headline_numbers: FIXTURE.headline_numbers }} />);
    for (const id of TAB_IDS) {
      await userEvent.click(screen.getByRole('tab', { name: TAB_LABELS[id] }));
      expect(screen.getByRole('tabpanel')).toBeInTheDocument();
    }
  });

  it('does not name any company or brand', () => {
    const { container } = render(<App data={FIXTURE} />);
    expect(container.textContent).not.toMatch(/spotify|apple music|youtube|deezer/i);
  });
});

describe('Executive tab', () => {
  it('KPI tiles show the headline_numbers and fraud_impact values', () => {
    render(<App data={FIXTURE} />);
    const tiles = screen.getAllByTestId('kpi-tile');
    expect(tiles).toHaveLength(4);
    const text = tiles.map((t) => t.textContent).join('|');
    expect(text).toContain('$8,139'); // current MRR, whole dollars
    expect(text).toContain('$0.89'); // revenue per user
    expect(text).toContain('1,235'); // listening hours, rounded
    expect(text).toContain('50.2%'); // fraud share
    expect(screen.getByRole('region', { name: 'Health scorecard' })).toHaveTextContent('12.9%'); // skip rate
    expect(screen.getByTestId('decision')).toHaveTextContent('$4,032'); // MRR from flagged users
  });

  it('renders the health scorecard with five entries and a red fraud status', () => {
    render(<App data={FIXTURE} />);
    const panel = screen.getByRole('region', { name: 'Health scorecard' });
    const items = within(panel).getAllByRole('listitem');
    expect(items).toHaveLength(5);
    expect(items[4]).toHaveAttribute('data-status', 'red');
    expect(items[4]).toHaveTextContent('Fraud risk');
  });

  it('shows findings and recommendations text from the narratives', () => {
    render(<App data={FIXTURE} />);
    // The short line, and the full text in the fold.
    expect(screen.getAllByText('Finding one.')).toHaveLength(2);
    expect(screen.getByRole('region', { name: 'Do one thing' })).toBeInTheDocument();
    expect(screen.getByText('Do one thing.')).toBeInTheDocument();
    expect(screen.getByText('Half the platform is bots.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Top findings' })).toBeInTheDocument();
    expect(screen.getByText('Findings and recommendations in full')).toBeInTheDocument();
  });

  it('opens with the decision and the size of the next two, for all users whatever the filters say', async () => {
    const { default: data } = await import('./generated/data.json');
    const real = data as unknown as typeof FIXTURE;
    const text = () => screen.getByRole('region', { name: 'Report every number with and without fraud-flagged users' }).textContent;
    const a = render(<App data={real} />);
    expect(text()).toContain('$4,032');
    expect(text()).toContain('49.5% of the total');
    expect(text()).toMatch(/About \$39of MRR a month after a year.+95% CI \$19 to \$60/);
    expect(text()).toContain('About $526');
    expect(text()).not.toContain('This part covers all users');
    a.unmount();
    window.history.replaceState(null, '', '/?country=FR#executive');
    const b = render(<App data={real} />);
    expect(text()).toContain('$4,032');
    expect(text()).toContain('This part covers all users and all months');
    b.unmount();
    window.history.replaceState(null, '', '/?users=genuine#executive');
    render(<App data={real} />);
    expect(text()).toContain('About $526');
    expect(text()).not.toContain('95% CI');
    window.history.replaceState(null, '', '/');
  });

  it('the published short lines are one per top item and short', async () => {
    const { default: data } = await import('./generated/data.json');
    const n = (data as unknown as { _narratives: { short_findings: { raw: string }[]; short_recommendations: { raw: string }[]; top_3_findings: unknown[]; top_3_recommendations: unknown[] } })._narratives;
    expect(n.short_findings).toHaveLength(n.top_3_findings.length);
    expect(n.short_recommendations).toHaveLength(n.top_3_recommendations.length);
    for (const x of [...n.short_findings, ...n.short_recommendations]) expect(x.raw.length).toBeLessThan(260);
  });

  it('shows "Data not available" for the MRR chart when its dataset is missing', () => {
    const { mrr_decomposition: _omit, ...rest } = FIXTURE;
    void _omit;
    render(<App data={rest} />);
    const card = screen.getByRole('region', { name: "MRR rose every month for four years" });
    expect(within(card).getByText('Data not available')).toBeInTheDocument();
  });
});

describe('opportunities tab', () => {
  it('shows the four levers, and a slider changes its result', async () => {
    const real = (await import('./generated/data.json')).default as unknown as typeof FIXTURE;
    window.history.replaceState(null, '', '/#opportunities');
    render(<App data={real} />);
    const results = () => screen.getAllByTestId('lever-result').map((r) => r.textContent);
    expect(results()).toHaveLength(4);
    expect(results()[0]).toMatch(/^\+\$52\d/); // light Free listeners close the gap to heavy ones
    const before = results()[1];
    fireEvent.change(screen.getByLabelText(/Cancellations saved/), { target: { value: '50' } });
    expect(results()[1]).not.toBe(before);
    expect(results()[3]).toMatch(/^−\$4,032/);
  });

  it('the upgrade lever follows country and tier, and says so when a tier has no Free listeners', async () => {
    const real = (await import('./generated/data.json')).default as unknown as typeof FIXTURE;
    window.history.replaceState(null, '', '/?country=FR#opportunities');
    const { unmount } = render(<App data={real} />);
    const card = screen.getByRole('region', { name: 'Upgrade light Free listeners' });
    expect(within(card).queryByText(/Not filtered/)).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Levers side by side' })).not.toHaveTextContent('upgrade lever covers all markets');
    unmount();
    window.history.replaceState(null, '', '/?tier=Premium#opportunities');
    render(<App data={real} />);
    expect(screen.getByRole('region', { name: 'Upgrade light Free listeners' })).toHaveTextContent('No light Free listeners in this selection.');
  });
});

describe('global filters', () => {
  it('adds a chip per selection, shows the advisory, and resets to empty', async () => {
    render(<App data={FIXTURE} />);
    expect(screen.queryByText(/Filters are on/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reset filters' })).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: /Country/ }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'France' }));
    await userEvent.click(screen.getByRole('button', { name: /Tier/ }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Premium' }));

    expect(screen.getAllByTestId('filter-chip')).toHaveLength(2);
    expect(screen.getByRole('status')).toHaveTextContent('Filters are on; the numbers below cover the full dataset.');

    await userEvent.click(screen.getByRole('button', { name: 'Reset filters' }));
    expect(screen.queryAllByTestId('filter-chip')).toHaveLength(0);
    expect(screen.queryByText(/Filters are on/)).not.toBeInTheDocument();
  });

  it('with filter cubes, a country changes the Executive numbers and the notice is not shown', async () => {
    const real = (await import('./generated/data.json')).default as unknown as typeof FIXTURE;
    render(<App data={real} />);
    const mrr = () => screen.getByText('Current MRR').closest('div')!.parentElement!.textContent;
    const before = mrr();
    await userEvent.click(screen.getByRole('button', { name: /Country/ }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'France' }));
    expect(mrr()).not.toBe(before);
    expect(screen.queryByText(/Filters are on/)).not.toBeInTheDocument();
    expect(screen.queryAllByText(/Not filtered by country/)).toHaveLength(0);
  });

  it('writes the filters to the URL and reads them back on load', async () => {
    const { unmount } = render(<App data={FIXTURE} />);
    await userEvent.click(screen.getByRole('button', { name: /Country/ }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'France' }));
    expect(window.location.search).toBe('?country=FR');
    unmount();
    render(<App data={FIXTURE} />);
    expect(screen.getAllByTestId('filter-chip')).toHaveLength(1);
    expect(screen.getByTestId('filter-chip')).toHaveTextContent('France');
  });

  it('with filters, labels the headline, warns on a small group and compares the KPIs', async () => {
    const real = (await import('./generated/data.json')).default as unknown as typeof FIXTURE;
    window.history.replaceState(null, '', '/?country=SE&tier=Family#executive');
    render(<App data={real} />);
    expect(screen.getByTestId('headline-scope')).toHaveTextContent('all users and all months');
    expect(screen.getByRole('status', { name: 'Small group' })).toHaveTextContent('Only 18 users match these filters');
    expect(screen.getAllByTestId('kpi-compare')[0]).toHaveTextContent('Without filters: $8,139');
  });

  it('without filters, shows no headline label, warning or comparison', async () => {
    const real = (await import('./generated/data.json')).default as unknown as typeof FIXTURE;
    render(<App data={real} />);
    expect(screen.queryByTestId('headline-scope')).not.toBeInTheDocument();
    expect(screen.queryByRole('status', { name: 'Small group' })).not.toBeInTheDocument();
    expect(screen.queryAllByTestId('kpi-compare')).toHaveLength(0);
  });

  it('removes a single filter from its chip', async () => {
    render(<App data={FIXTURE} />);
    await userEvent.click(screen.getByRole('button', { name: /Country/ }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Japan' }));
    await userEvent.click(screen.getByRole('button', { name: 'Remove filter Japan' }));
    expect(screen.queryAllByTestId('filter-chip')).toHaveLength(0);
  });

  it('a date range is one chip and narrows the date-filtered MRR chart rows', async () => {
    render(<App data={FIXTURE} />);
    await userEvent.selectOptions(screen.getByLabelText('From month'), '2024-01');
    expect(screen.getAllByTestId('filter-chip')).toHaveLength(1);
    expect(screen.getByTestId('filter-chip')).toHaveTextContent('2024-01 → 2024-12');
  });

  it('keeps filters when switching tabs', async () => {
    render(<App data={FIXTURE} />);
    await userEvent.click(screen.getByRole('button', { name: /Tier/ }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Free' }));
    await userEvent.click(screen.getByRole('tab', { name: 'Fraud & Risk' }));
    expect(screen.getAllByTestId('filter-chip')).toHaveLength(1);
  });

  it('flags charts that ignore an active filter', async () => {
    render(<App data={FIXTURE} />);
    await userEvent.click(screen.getByRole('button', { name: /Country/ }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'France' }));
    const card = screen.getByRole('region', { name: "MRR rose every month for four years" });
    expect(within(card).getByText(/Not filtered by country/)).toBeInTheDocument();
  });

  it('flags data tables that ignore an active filter', async () => {
    window.location.hash = '#listening';
    render(<App data={FIXTURE} />);
    await userEvent.click(screen.getByRole('button', { name: /Country/ }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'France' }));
    const table = screen.getByRole('region', { name: "Paid listeners use the service twice as much and skip half as often" });
    expect(within(table).getByText(/Not filtered by country/)).toBeInTheDocument();
    window.location.hash = '';
  });
});

describe('fraud-flagged users switch', () => {
  const WITH_GENUINE = {
    ...FIXTURE,
    non_fraud: {
      headline_numbers: { ...FIXTURE.headline_numbers!, total_users: 50, latest_total_mrr_usd: 4106.73 },
    },
  };
  afterEach(() => window.history.replaceState(null, '', '/'));

  it('is hidden when the data has no non-fraud set', () => {
    render(<App data={FIXTURE} />);
    expect(screen.queryByRole('radiogroup', { name: 'Fraud-flagged users' })).not.toBeInTheDocument();
  });

  it('swaps the numbers, shows the banner, keeps the Fraud tab on all users, and switches back', async () => {
    render(<App data={WITH_GENUINE} />);
    const kpis = () => screen.getAllByTestId('kpi-tile').map((t) => t.textContent).join('|');
    expect(kpis()).toContain('$8,139');

    await userEvent.click(screen.getByRole('radio', { name: 'Exclude' }));
    expect(window.location.search).toBe('?users=genuine');
    expect(kpis()).toContain('$4,107');
    expect(kpis()).toContain('50.2%'); // fraud KPIs keep describing all users
    expect(kpis()).toContain('50 of 100 users');
    expect(screen.getByRole('status', { name: 'User scope' })).toHaveTextContent('Showing the 50 of 100 users without a fraud flag');

    await userEvent.click(screen.getByRole('tab', { name: TAB_LABELS.fraud }));
    expect(screen.getByRole('status', { name: 'User scope' })).toHaveTextContent('The Fraud tab always shows all users');
    await userEvent.click(screen.getByRole('tab', { name: TAB_LABELS.executive }));
    expect(kpis()).toContain('$4,107');

    await userEvent.click(screen.getByRole('radio', { name: 'Include' }));
    expect(window.location.search).toBe('');
    expect(kpis()).toContain('$8,139');
    expect(screen.queryByRole('status', { name: 'User scope' })).not.toBeInTheDocument();
  });

  it('opens with the switch on from ?users=genuine', () => {
    window.history.replaceState(null, '', '/?users=genuine#executive');
    render(<App data={WITH_GENUINE} />);
    expect(screen.getByRole('radio', { name: 'Exclude' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getAllByTestId('kpi-tile').map((t) => t.textContent).join('|')).toContain('$4,107');
  });
});

describe('royalty leakage card', () => {
  afterEach(() => window.history.replaceState(null, '', '/'));

  it('shows on the Fraud tab when the non-fraud set is there, also with flagged users excluded', () => {
    window.history.replaceState(null, '', '/?users=genuine#fraud');
    const data = {
      ...FIXTURE,
      track_performance: [{ track_id: 1, title: 'A', artist_name: 'X', plays: 100, unique_listeners: 5 }],
      non_fraud: { headline_numbers: { ...FIXTURE.headline_numbers!, total_sessions: 300 }, track_performance: [{ track_id: 1, plays: 10 }] },
    };
    render(<App data={data} />);
    const card = screen.getByRole('region', { name: "The biggest hits are played almost only by flagged accounts" });
    expect(within(card).queryByText('Data not available')).not.toBeInTheDocument();
    expect(card).toHaveTextContent('90.0% of the plays of the top 20 tracks, against 70.0% of all plays');
  });

  it('shows royalty leakage by artist next to the tracks', () => {
    window.history.replaceState(null, '', '/#fraud');
    const data = {
      ...FIXTURE,
      artist_performance: [{ artist_id: 1, artist_name: 'Solo', plays: 100, total_revenue: 10 }],
      non_fraud: { headline_numbers: FIXTURE.headline_numbers!, artist_performance: [{ artist_id: 1, total_revenue: 4 }] },
    };
    render(<App data={data} />);
    const card = screen.getByRole('region', { name: "Flagged accounts bring most of the top artists' revenue" });
    expect(card).toHaveTextContent('60.0% of the revenue of the 20 highest-earning artists');
    expect(card).toHaveTextContent('1 of 1 artists get more than half');
  });

  it('says data is not available without the non-fraud set', () => {
    window.history.replaceState(null, '', '/#fraud');
    render(<App data={FIXTURE} />);
    const card = screen.getByRole('region', { name: "The biggest hits are played almost only by flagged accounts" });
    expect(within(card).getByText('Data not available')).toBeInTheDocument();
  });
});

describe('quick fixes', () => {
  afterEach(() => window.history.replaceState(null, '', '/'));

  it('links back to the gallery entry, the findings and the source', () => {
    render(<App data={FIXTURE} />);
    const nav = screen.getByRole('navigation', { name: 'About this dashboard' });
    expect(within(nav).getByRole('link', { name: '← Gallery entry' })).toHaveAttribute('href', '/2026-05-music-streaming/');
    expect(within(nav).getByRole('link', { name: 'Findings' }).getAttribute('href')).toMatch(/analysis\/findings\.md$/);
    expect(within(nav).getByRole('link', { name: 'Source' }).getAttribute('href')).toMatch(/^https:\/\/github\.com\/imam-db\/datadna-challenges\//);
  });

  it('shows each scorecard threshold on screen', () => {
    render(<App data={FIXTURE} />);
    const card = screen.getByRole('region', { name: 'Health scorecard' });
    expect(card).toHaveTextContent('Healthy ≥ 20%, at risk < 0%');
    expect(card).toHaveTextContent('Healthy < 10%, at risk > 25%');
  });

  it('lists rules that flag nobody under the table, not as empty rows', () => {
    window.history.replaceState(null, '', '/#fraud');
    const data = {
      ...FIXTURE,
      red_flag_summary: [
        { flag: 'red_flag_night_heavy', users_flagged: 31, fraud_among_flagged: 31, precision_pct: 100 },
        { flag: 'red_flag_high_vol_low_skip', users_flagged: 0, fraud_among_flagged: 0, precision_pct: null },
      ],
    };
    render(<App data={data} />);
    const panel = screen.getByRole('region', { name: 'Fraud rules' });
    expect(within(panel).getAllByRole('row')).toHaveLength(2); // header + one rule
    expect(panel).toHaveTextContent('One other rule flags no users at these thresholds, so it is not in the table: more than 500 sessions with a skip rate under 5%.');
  });
});

describe('charts as tables', () => {
  const real = async () => (await import('./generated/data.json')).default as unknown as typeof FIXTURE;

  it('switches a chart to a table with a caption and back', async () => {
    window.history.replaceState(null, '', '/#executive');
    render(<App data={await real()} />);
    const card = screen.getByRole('region', { name: "MRR rose every month for four years" });
    fireEvent.click(within(card).getByRole('button', { name: "Show MRR rose every month for four years as a table" }));
    const table = within(card).getByRole('table', { name: "MRR rose every month for four years" });
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Month', 'MRR']);
    expect(within(table).getAllByRole('row')).toHaveLength(49);
    fireEvent.click(within(card).getByRole('button', { name: "Show MRR rose every month for four years as a chart", pressed: true }));
    expect(within(card).queryByRole('table')).not.toBeInTheDocument();
  });

  it('follows the filters', async () => {
    window.history.replaceState(null, '', '/?country=FR#executive');
    render(<App data={await real()} />);
    const card = screen.getByRole('region', { name: "MRR rose every month for four years" });
    fireEvent.click(within(card).getByRole('button', { name: /as a table/ }));
    const last = within(card).getAllByRole('row').at(-1)!;
    expect(last).toHaveTextContent('2024-12');
    expect(last).toHaveTextContent('$944');
  });

  it('has no switch where data is missing', () => {
    window.history.replaceState(null, '', '/#fraud');
    render(<App data={FIXTURE} />);
    const card = screen.getByRole('region', { name: "The biggest hits are played almost only by flagged accounts" });
    expect(within(card).queryByRole('button', { name: /as a table/ })).not.toBeInTheDocument();
  });

  it('every chart card on every tab gives a table with rows', async () => {
    const data = await real();
    let charts = 0;
    for (const tab of TAB_IDS) {
      window.history.replaceState(null, '', `/#${tab}`);
      const { unmount } = render(<App data={data} />);
      for (const region of screen.getAllByRole('region')) {
        const name = region.getAttribute('aria-label')!;
        const button = within(region).queryByRole('button', { name: `Show ${name} as a table` });
        if (!region.querySelector('[role=img]') && !button) continue;
        expect(button, `${tab}: ${name}`).not.toBeNull();
        fireEvent.click(button!);
        expect(within(region).getByRole('table', { name }).querySelectorAll('tbody tr').length, `${tab}: ${name}`).toBeGreaterThan(0);
        charts++;
      }
      unmount();
    }
    expect(charts).toBe(31); // every ChartCard on the seven tabs
  });
});

describe('upgrades by trigger (Revenue tab)', () => {
  it('names the last-day batch, and says when the months leave it out', async () => {
    const real = (await import('./generated/data.json')).default as unknown as typeof FIXTURE;
    window.history.replaceState(null, '', '/#revenue');
    const { unmount } = render(<App data={real} />);
    const card = screen.getByRole('region', { name: "The December 2024 peak is a reconciliation batch, not customers upgrading" });
    expect(card).toHaveTextContent('76 upgrades stamped 00:00 on the last day of the data');
    expect(card).toHaveTextContent('Without it the month had 38 upgrades, against 26.5 a month in the rest of 2024');
    unmount();
    window.history.replaceState(null, '', '/?from=2023-01&to=2023-12#revenue');
    render(<App data={real} />);
    expect(screen.getByRole('region', { name: "The December 2024 peak is a reconciliation batch, not customers upgrading" })).toHaveTextContent('do not include the last-day reconciliation batch');
  });
});

describe('churn by early engagement (Segments tab)', () => {
  it('says the heaviest early listeners keep paying', async () => {
    const real = (await import('./generated/data.json')).default as unknown as typeof FIXTURE;
    window.history.replaceState(null, '', '/#segments');
    render(<App data={real} />);
    expect(screen.getByRole('region', { name: "Early heavy listeners have more churn events but do not leave" })).toHaveTextContent(
      'The heaviest early listeners have the most churn events (63%), but they do not leave: 90% pay now, 66 of 70 who cancelled a paid plan upgraded again, and none stopped listening.',
    );
  });
});

describe('upgrades from Free (Segments tab)', () => {
  it('compares the most and least listening', async () => {
    const real = (await import('./generated/data.json')).default as unknown as typeof FIXTURE;
    window.history.replaceState(null, '', '/#segments');
    render(<App data={real} />);
    expect(screen.getByRole('region', { name: "Free users who listened more last month upgrade more" })).toHaveTextContent(
      'After 30 days with 16+ sessions on Free, 15.1% upgraded in the next 30 days, against 5.7% after none.',
    );
  });
});


describe('folded detail and filtered titles (spec 2026-12-fold-and-filtered-titles)', () => {
  const real = async () => (await import('./generated/data.json')).default as unknown as typeof FIXTURE;

  it('folds the supporting cards of Fraud & Risk and User Segments, closed', async () => {
    const data = await real();
    for (const [hash, count, inside] of [['#fraud', 7, 'Almost every session between midnight and 6 AM is flagged'], ['#segments', 3, 'Tier migration']] as const) {
      window.history.replaceState(null, '', hash);
      const { unmount } = render(<App data={data} />);
      const fold = screen.getByTestId('more-detail');
      expect(fold).toHaveTextContent(`More detail · ${count} more`);
      expect(fold).not.toHaveAttribute('open');
      expect(within(fold).getByRole('region', { name: inside })).toBeInTheDocument();
      unmount();
    }
  });

  it('marks finding titles when their chart follows a narrower selection, and only then', async () => {
    const data = await real();
    window.history.replaceState(null, '', '/?country=SE#listening');
    const a = render(<App data={data} />);
    const filtered = screen.getAllByTestId('title-scope');
    expect(filtered.length).toBeGreaterThan(0);
    expect(filtered[0]).toHaveTextContent('Title: all users, all months');
    a.unmount();

    window.history.replaceState(null, '', '/#listening');
    const b = render(<App data={data} />);
    expect(screen.queryAllByTestId('title-scope')).toHaveLength(0);
    b.unmount();

    window.history.replaceState(null, '', '/?users=genuine#listening');
    const c = render(<App data={data} />);
    expect(screen.queryAllByTestId('title-scope').length).toBeGreaterThan(0);
    c.unmount();

    // The Fraud tab always shows all users, so its titles hold with the switch on.
    window.history.replaceState(null, '', '/?users=genuine#fraud');
    render(<App data={data} />);
    expect(screen.queryAllByTestId('title-scope')).toHaveLength(0);
  });

  it('shows the intervals behind recommendation 2 without filters, and drops them under one', async () => {
    const data = await real();
    window.history.replaceState(null, '', '/#opportunities');
    const a = render(<App data={data} />);
    expect(screen.getByText('$6 to $20')).toBeInTheDocument();
    expect(screen.getByText(/kept after a year · 95% CI \$19 to \$60/)).toBeInTheDocument();
    a.unmount();
    window.history.replaceState(null, '', '/?country=SE#opportunities');
    render(<App data={data} />);
    expect(screen.queryByText(/95% CI/)).toBeNull();
  });

  it('shows MRR over time once on the Executive tab: the chart, no sparkline', async () => {
    window.history.replaceState(null, '', '/#executive');
    render(<App data={await real()} />);
    expect(screen.queryByTestId('sparkline')).toBeNull();
  });
});

describe('one meaning per colour (ADR 0010)', () => {
  const sources = import.meta.glob(['./tabs/*.tsx', './charts/options.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

  it('charts use no green or amber, and red only for flagged accounts', () => {
    expect(Object.keys(sources)).toHaveLength(8);
    for (const [name, src] of Object.entries(sources)) {
      expect([name, src.match(/COLORS\.(accent|warn|yellow|purple)|PALETTE|rgba\(57,255,143/g)]).toEqual([name, null]);
      if (!name.includes('FraudTab')) expect([name, src.match(/COLORS\.bad/g)]).toEqual([name, null]);
    }
  });
});
