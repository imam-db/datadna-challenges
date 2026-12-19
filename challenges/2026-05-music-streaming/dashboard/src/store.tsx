import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import { createFilterStateManager, type FilterState, type FilterStateManager } from './lib/state';
import type { DashboardData } from './lib/types';

const FilterContext = createContext<FilterStateManager | null>(null);
const DataContext = createContext<DashboardData>({});

export function DataProvider({ data, children }: { data: DashboardData; children: ReactNode }) {
  return <DataContext.Provider value={data}>{children}</DataContext.Provider>;
}

export function useData(): DashboardData {
  return useContext(DataContext);
}

export function FilterProvider({ children, manager }: { children: ReactNode; manager?: FilterStateManager }) {
  const store = useMemo(() => manager ?? createFilterStateManager(), [manager]);
  return <FilterContext.Provider value={store}>{children}</FilterContext.Provider>;
}

/** Current filter state (re-renders on change) plus the store's actions. */
export function useFilters(): { state: FilterState; actions: FilterStateManager } {
  const store = useContext(FilterContext);
  if (!store) throw new Error('useFilters must be used inside <FilterProvider>');
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  return { state, actions: store };
}
