import { render, screen } from '@testing-library/react';
import App, { route } from '../App';
import { sample } from './fixtures';

describe('route', () => {
  it('maps paths to pages', () => {
    expect(route('/', [sample]).page).toBe('home');
    expect(route('/2026-12-wealdmere/', [sample]).page).toBe('entry');
    expect(route('/2026-12-wealdmere', [sample]).page).toBe('entry');
    expect(route('/nope/', [sample]).page).toBe('not-found');
  });
});

describe('App', () => {
  it('shows an empty state with no entries', () => {
    render(<App entries={[]} pathname="/" />);
    expect(screen.getByText('No entries yet.')).toBeInTheDocument();
  });

  it('shows a card per entry on the home page, with its label', () => {
    render(<App entries={[sample]} pathname="/" />);
    expect(screen.getByRole('heading', { name: 'Wealdmere Group · People analytics' })).toBeInTheDocument();
    expect(screen.getByText('Practice')).toBeInTheDocument();
    expect(screen.getByText(sample.finding)).toBeInTheDocument();
  });

  it('shows one chart on the card and the full image on the entry page', () => {
    const { unmount } = render(<App entries={[sample]} pathname="/" />);
    expect(screen.getByRole('img')).toHaveAttribute('src', sample.card.src);
    unmount();
    render(<App entries={[sample]} pathname="/2026-12-wealdmere/" />);
    expect(screen.getByRole('img')).toHaveAttribute('src', sample.image.src);
  });

  it('shows the entry page with its question, finding and links', () => {
    render(<App entries={[sample]} pathname="/2026-12-wealdmere/" />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Wealdmere Group · People analytics');
    expect(screen.getByText(sample.question)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /The challenge/ })).toHaveAttribute('href', sample.links.challenge);
    expect(screen.queryByRole('link', { name: /LinkedIn post/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/DataDNA score/)).not.toBeInTheDocument();
  });

  it('links the image and a button to the dashboard when there is one', () => {
    const withDashboard = { ...sample, links: { ...sample.links, dashboard: '/2026-12-wealdmere/dashboard/' } };
    render(<App entries={[withDashboard]} pathname="/2026-12-wealdmere/" />);
    expect(screen.getByRole('link', { name: /Open the dashboard/ })).toHaveAttribute('href', '/2026-12-wealdmere/dashboard/');
    expect(screen.getByRole('img').closest('a')).toHaveAttribute('href', '/2026-12-wealdmere/dashboard/');
  });

  it('has no dashboard button without a dashboard', () => {
    render(<App entries={[sample]} pathname="/2026-12-wealdmere/" />);
    expect(screen.queryByRole('link', { name: /Open the dashboard/ })).not.toBeInTheDocument();
  });

  it('says so when no entry matches', () => {
    render(<App entries={[sample]} pathname="/nope/" />);
    expect(screen.getByRole('heading', { name: 'Not found' })).toBeInTheDocument();
  });

  it('always says that data is synthetic unless marked real', () => {
    render(<App entries={[]} pathname="/" />);
    expect(screen.getByText(/synthetic unless an entry says it is real/)).toBeInTheDocument();
  });
});
