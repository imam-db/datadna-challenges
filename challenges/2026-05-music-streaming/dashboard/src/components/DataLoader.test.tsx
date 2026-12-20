import { render, screen, fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DataLoader } from './DataLoader';

const ok = (body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status: 200 }));

describe('DataLoader', () => {
  afterEach(() => vi.restoreAllMocks());

  it('shows a status line, then renders with the fetched data', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => ok({ headline_numbers: { total_users: 7 } }));
    render(<DataLoader url="/data.json">{(d) => <p>users {String(d.headline_numbers?.total_users)}</p>}</DataLoader>);
    expect(screen.getByRole('status')).toHaveTextContent('Loading data');
    expect(await screen.findByText('users 7')).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith('/data.json');
  });

  it('shows an alert on a failed request and loads on retry', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockImplementationOnce(() => Promise.resolve(new Response('nope', { status: 404 })))
      .mockImplementation(() => ok({}));
    render(<DataLoader url="/data.json">{() => <p>ready</p>}</DataLoader>);
    expect(await screen.findByRole('alert')).toHaveTextContent('The data could not be loaded.');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('ready')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('treats a body that is not JSON as a failure', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => Promise.resolve(new Response('<html>', { status: 200 })));
    render(<DataLoader url="/data.json">{() => <p>ready</p>}</DataLoader>);
    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });
});
