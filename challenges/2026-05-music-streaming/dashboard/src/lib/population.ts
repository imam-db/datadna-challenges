// Which users the dashboard shows: all of them, or only those without a fraud flag
// (spec docs/specs/2026-05-non-fraud-view.md). Kept in the URL as ?users=genuine.
import type { DashboardData } from './types';
import type { TabId } from './router';

export type Population = 'all' | 'genuine';

const PARAM = 'users';
const GENUINE = 'genuine';

export function populationFromSearch(search: string): Population {
  return new URLSearchParams(search).get(PARAM) === GENUINE ? 'genuine' : 'all';
}

/** The query string for a population, keeping any other parameters. Starts with "?" or is empty. */
export function searchForPopulation(search: string, population: Population): string {
  const params = new URLSearchParams(search);
  if (population === 'genuine') params.set(PARAM, GENUINE);
  else params.delete(PARAM);
  const s = params.toString();
  return s ? `?${s}` : '';
}

/** True when the data carries the non-fraud set the switch needs. */
export function hasGenuineView(data: DashboardData): boolean {
  return !!data.non_fraud?.headline_numbers;
}

/**
 * The data a tab should read. With "genuine", every tab except Fraud gets the non-fraud datasets
 * laid over the full ones; headline_numbers is merged field by field so its fraud fields (absent
 * from the non-fraud set) keep describing all users. The Fraud tab always gets the full data.
 */
export function dataForPopulation(data: DashboardData, population: Population, tab: TabId): DashboardData {
  if (population === 'all' || tab === 'fraud' || !hasGenuineView(data)) return data;
  const nf = data.non_fraud!;
  return {
    ...data,
    ...nf,
    headline_numbers: { ...data.headline_numbers, ...nf.headline_numbers } as DashboardData['headline_numbers'],
    _population: 'genuine',
  };
}
