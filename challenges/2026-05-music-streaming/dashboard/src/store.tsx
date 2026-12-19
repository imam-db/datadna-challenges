import { createContext, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import { filtersFromSearch, searchForFilters } from './lib/filterUrl';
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

/**
 * Without a `manager`, the filters start from the URL (?country=FR&tier=Premium&from=2023-01&to=2023-12)
 * and every change is written back, so a filtered view can be shared and survives a reload.
 */
export function FilterProvider({ children, manager }: { children: ReactNode; manager?: FilterStateManager }) {
  const store = useMemo(() => manager ?? createFilterStateManager(filtersFromSearch(window.location.search)), [manager]);
  useEffect(() => {
    if (manager) return;
    return store.subscribe((state) => {
      const { pathname, search, hash } = window.location;
      window.history.replaceState(null, '', `${pathname}${searchForFilters(search, state)}${hash}`);
    });
  }, [store, manager]);
  return <FilterContext.Provider value={store}>{children}</FilterContext.Provider>;
}

/** Current filter state (re-renders on change) plus the store's actions. */
export function useFilters(): { state: FilterState; actions: FilterStateManager } {
  const store = useContext(FilterContext);
  if (!store) throw new Error('useFilters must be used inside <FilterProvider>');
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  return { state, actions: store };
}
