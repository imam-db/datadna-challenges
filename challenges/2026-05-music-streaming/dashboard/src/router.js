/**
 * Tab Router
 *
 * Manages tab visibility and syncs active tab with URL hash.
 * Tab switch does NOT modify GlobalFilterState.
 */

/** @type {string[]} Valid tab identifiers in display order */
export const TAB_IDS = ['executive', 'revenue', 'listening', 'content', 'segments', 'fraud'];

/** @type {Record<string, string>} Tab labels keyed by identifier */
export const TAB_LABELS = {
  executive: 'Executive Overview',
  revenue: 'Revenue & Subscriptions',
  listening: 'Listening Behaviour',
  content: 'Content & Catalogue',
  segments: 'User Segments',
  fraud: 'Fraud & Risk',
};

/**
 * Creates a new TabRouter instance.
 *
 * @param {Array<{ id: string; label: string; render: () => void }>} tabs - Tab configurations
 * @returns {{ init: () => void; switchTo: (tabId: string) => void; getActiveTab: () => string }}
 */
export function createTabRouter(tabs) {
  const tabMap = new Map();
  for (const tab of tabs) {
    tabMap.set(tab.id, tab);
  }

  let activeTab = 'executive';

  /**
   * Shows the target tab content and hides all others.
   * Updates the URL hash to reflect the active tab.
   * Does NOT modify GlobalFilterState.
   *
   * @param {string} tabId - The tab identifier to switch to
   */
  function switchTo(tabId) {
    if (!tabMap.has(tabId)) {
      return;
    }

    activeTab = tabId;

    // Update URL hash without triggering hashchange
    const newHash = `#${tabId}`;
    if (typeof window !== 'undefined' && window.location) {
      // Use replaceState to avoid adding history entries on every tab switch
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', newHash);
      } else {
        window.location.hash = newHash;
      }
    }

    // Show target tab content and hide all others
    for (const [id, tab] of tabMap) {
      const container = typeof document !== 'undefined'
        ? document.getElementById(`tab-${id}`)
        : null;

      if (container) {
        if (id === tabId) {
          container.style.display = '';
          container.removeAttribute('hidden');
        } else {
          container.style.display = 'none';
          container.setAttribute('hidden', '');
        }
      }
    }

    // Update tab button active states
    if (typeof document !== 'undefined') {
      for (const [id] of tabMap) {
        const btn = document.querySelector(`[data-tab="${id}"]`);
        if (btn) {
          if (id === tabId) {
            btn.classList.add('active');
            btn.setAttribute('aria-selected', 'true');
          } else {
            btn.classList.remove('active');
            btn.setAttribute('aria-selected', 'false');
          }
        }
      }
    }

    // Call the tab's render function
    const tab = tabMap.get(tabId);
    if (tab && tab.render) {
      tab.render();
    }
  }

  /**
   * Reads the current URL hash and returns the corresponding tab ID.
   * Returns 'executive' if no hash or invalid hash.
   *
   * @returns {string} The tab identifier from the URL hash
   */
  function getTabFromHash() {
    if (typeof window === 'undefined' || !window.location) {
      return 'executive';
    }
    const hash = window.location.hash.replace('#', '').toLowerCase();
    if (hash && tabMap.has(hash)) {
      return hash;
    }
    return 'executive';
  }

  /**
   * Handles hashchange events by switching to the tab indicated by the URL hash.
   */
  function onHashChange() {
    const tabId = getTabFromHash();
    if (tabId !== activeTab) {
      switchTo(tabId);
    }
  }

  /**
   * Initializes the router:
   * - Reads URL hash and activates corresponding tab (default to 'executive')
   * - Listens for hashchange events
   */
  function init() {
    const initialTab = getTabFromHash();
    switchTo(initialTab);

    if (typeof window !== 'undefined') {
      window.addEventListener('hashchange', onHashChange);
    }
  }

  /**
   * Returns the currently active tab identifier.
   * @returns {string}
   */
  function getActiveTab() {
    return activeTab;
  }

  return {
    init,
    switchTo,
    getActiveTab,
    onHashChange,
  };
}
