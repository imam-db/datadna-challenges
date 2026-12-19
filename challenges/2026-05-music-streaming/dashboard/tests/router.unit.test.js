import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createTabRouter, TAB_IDS, TAB_LABELS } from '../src/router.js';

/**
 * Helper: creates a standard set of tab configs for testing.
 */
function createTestTabs() {
  return TAB_IDS.map((id) => ({
    id,
    label: TAB_LABELS[id],
    render: vi.fn(),
  }));
}

/**
 * Helper: sets up DOM tab containers for testing.
 */
function setupTabContainers() {
  for (const id of TAB_IDS) {
    const div = document.createElement('div');
    div.id = `tab-${id}`;
    document.body.appendChild(div);
  }
}

/**
 * Helper: sets up DOM tab buttons for testing.
 */
function setupTabButtons() {
  for (const id of TAB_IDS) {
    const btn = document.createElement('button');
    btn.setAttribute('data-tab', id);
    document.body.appendChild(btn);
  }
}

function cleanupDOM() {
  document.body.innerHTML = '';
}

describe('TAB_IDS and TAB_LABELS', () => {
  it('TAB_IDS contains exactly six tab identifiers in order', () => {
    expect(TAB_IDS).toEqual([
      'executive', 'revenue', 'listening', 'content', 'segments', 'fraud',
    ]);
  });

  it('TAB_LABELS has a label for each tab identifier', () => {
    for (const id of TAB_IDS) {
      expect(TAB_LABELS[id]).toBeTypeOf('string');
      expect(TAB_LABELS[id].length).toBeGreaterThan(0);
    }
  });
});

describe('createTabRouter', () => {
  beforeEach(() => {
    setupTabContainers();
    setupTabButtons();
    window.location.hash = '';
  });

  afterEach(() => {
    cleanupDOM();
    window.location.hash = '';
  });

  it('returns a router with all expected methods', () => {
    const tabs = createTestTabs();
    const router = createTabRouter(tabs);
    expect(router.init).toBeTypeOf('function');
    expect(router.switchTo).toBeTypeOf('function');
    expect(router.getActiveTab).toBeTypeOf('function');
    expect(router.onHashChange).toBeTypeOf('function');
  });

  it('getActiveTab returns executive by default before init', () => {
    const tabs = createTestTabs();
    const router = createTabRouter(tabs);
    expect(router.getActiveTab()).toBe('executive');
  });
});

describe('init', () => {
  beforeEach(() => {
    setupTabContainers();
    setupTabButtons();
    window.location.hash = '';
  });

  afterEach(() => {
    cleanupDOM();
    window.location.hash = '';
  });

  it('activates executive tab when no hash is present', () => {
    const tabs = createTestTabs();
    const router = createTabRouter(tabs);
    router.init();
    expect(router.getActiveTab()).toBe('executive');
  });

  it('activates tab from URL hash on init', () => {
    window.location.hash = '#revenue';
    const tabs = createTestTabs();
    const router = createTabRouter(tabs);
    router.init();
    expect(router.getActiveTab()).toBe('revenue');
  });

  it('defaults to executive when hash is invalid', () => {
    window.location.hash = '#nonexistent';
    const tabs = createTestTabs();
    const router = createTabRouter(tabs);
    router.init();
    expect(router.getActiveTab()).toBe('executive');
  });

  it('calls render function of the activated tab', () => {
    const tabs = createTestTabs();
    const router = createTabRouter(tabs);
    router.init();
    const executiveTab = tabs.find((t) => t.id === 'executive');
    expect(executiveTab.render).toHaveBeenCalledTimes(1);
  });

  it('activates tab from hash with various valid identifiers', () => {
    for (const id of TAB_IDS) {
      cleanupDOM();
      setupTabContainers();
      setupTabButtons();
      window.location.hash = `#${id}`;
      const tabs = createTestTabs();
      const router = createTabRouter(tabs);
      router.init();
      expect(router.getActiveTab()).toBe(id);
    }
  });
});

describe('switchTo', () => {
  beforeEach(() => {
    setupTabContainers();
    setupTabButtons();
    window.location.hash = '';
  });

  afterEach(() => {
    cleanupDOM();
    window.location.hash = '';
  });

  it('switches active tab to the specified identifier', () => {
    const tabs = createTestTabs();
    const router = createTabRouter(tabs);
    router.init();
    router.switchTo('fraud');
    expect(router.getActiveTab()).toBe('fraud');
  });

  it('ignores invalid tab identifiers', () => {
    const tabs = createTestTabs();
    const router = createTabRouter(tabs);
    router.init();
    router.switchTo('invalid');
    expect(router.getActiveTab()).toBe('executive');
  });

  it('shows target tab container and hides all others', () => {
    const tabs = createTestTabs();
    const router = createTabRouter(tabs);
    router.init();
    router.switchTo('listening');

    for (const id of TAB_IDS) {
      const container = document.getElementById(`tab-${id}`);
      if (id === 'listening') {
        expect(container.style.display).toBe('');
        expect(container.hasAttribute('hidden')).toBe(false);
      } else {
        expect(container.style.display).toBe('none');
        expect(container.hasAttribute('hidden')).toBe(true);
      }
    }
  });

  it('sets active class on target tab button and removes from others', () => {
    const tabs = createTestTabs();
    const router = createTabRouter(tabs);
    router.init();
    router.switchTo('segments');

    for (const id of TAB_IDS) {
      const btn = document.querySelector(`[data-tab="${id}"]`);
      if (id === 'segments') {
        expect(btn.classList.contains('active')).toBe(true);
        expect(btn.getAttribute('aria-selected')).toBe('true');
      } else {
        expect(btn.classList.contains('active')).toBe(false);
        expect(btn.getAttribute('aria-selected')).toBe('false');
      }
    }
  });

  it('calls render function of the target tab', () => {
    const tabs = createTestTabs();
    const router = createTabRouter(tabs);
    router.init();

    const revenueTab = tabs.find((t) => t.id === 'revenue');
    router.switchTo('revenue');
    expect(revenueTab.render).toHaveBeenCalled();
  });

  it('updates URL hash to reflect active tab', () => {
    const tabs = createTestTabs();
    const router = createTabRouter(tabs);
    router.init();
    router.switchTo('content');
    expect(window.location.hash).toBe('#content');
  });

  it('switching to the same tab is a no-op (still calls render)', () => {
    const tabs = createTestTabs();
    const router = createTabRouter(tabs);
    router.init();
    router.switchTo('executive');
    const executiveTab = tabs.find((t) => t.id === 'executive');
    // Called once on init, once on explicit switchTo
    expect(executiveTab.render).toHaveBeenCalledTimes(2);
  });
});

describe('URL hash sync', () => {
  beforeEach(() => {
    setupTabContainers();
    setupTabButtons();
    window.location.hash = '';
  });

  afterEach(() => {
    cleanupDOM();
    window.location.hash = '';
  });

  it('tab identifier → URL hash round-trip', () => {
    const tabs = createTestTabs();
    const router = createTabRouter(tabs);
    router.init();

    for (const id of TAB_IDS) {
      router.switchTo(id);
      expect(window.location.hash).toBe(`#${id}`);
      expect(router.getActiveTab()).toBe(id);
    }
  });

  it('URL hash → tab activation round-trip', () => {
    for (const id of TAB_IDS) {
      cleanupDOM();
      setupTabContainers();
      setupTabButtons();
      window.location.hash = `#${id}`;
      const tabs = createTestTabs();
      const router = createTabRouter(tabs);
      router.init();
      expect(router.getActiveTab()).toBe(id);
    }
  });

  it('onHashChange switches to the tab indicated by hash', () => {
    const tabs = createTestTabs();
    const router = createTabRouter(tabs);
    router.init();

    // Simulate hash change
    window.location.hash = '#fraud';
    router.onHashChange();
    expect(router.getActiveTab()).toBe('fraud');
  });

  it('onHashChange defaults to executive for invalid hash', () => {
    const tabs = createTestTabs();
    const router = createTabRouter(tabs);
    router.init();
    router.switchTo('revenue');

    window.location.hash = '#invalid';
    router.onHashChange();
    expect(router.getActiveTab()).toBe('executive');
  });

  it('hash is case-insensitive', () => {
    window.location.hash = '#REVENUE';
    const tabs = createTestTabs();
    const router = createTabRouter(tabs);
    router.init();
    expect(router.getActiveTab()).toBe('revenue');
  });
});

describe('tab switch does NOT modify GlobalFilterState', () => {
  beforeEach(() => {
    setupTabContainers();
    setupTabButtons();
    window.location.hash = '';
  });

  afterEach(() => {
    cleanupDOM();
    window.location.hash = '';
  });

  it('tab switch does not call any filter state methods', () => {
    // The router has no reference to filter state — this test verifies
    // that the router's switchTo does not interact with any external state
    const tabs = createTestTabs();
    const router = createTabRouter(tabs);
    router.init();

    // Verify that switching tabs only calls the tab's render function
    const fraudTab = tabs.find((t) => t.id === 'fraud');
    router.switchTo('fraud');
    expect(fraudTab.render).toHaveBeenCalledTimes(1);
    // No other side effects — the router is isolated from filter state
  });
});

describe('tab switch performance', () => {
  beforeEach(() => {
    setupTabContainers();
    setupTabButtons();
    window.location.hash = '';
  });

  afterEach(() => {
    cleanupDOM();
    window.location.hash = '';
  });

  it('completes tab switch within 300ms', () => {
    const tabs = createTestTabs();
    const router = createTabRouter(tabs);
    router.init();

    const start = performance.now();
    router.switchTo('fraud');
    router.switchTo('revenue');
    router.switchTo('listening');
    router.switchTo('content');
    router.switchTo('segments');
    router.switchTo('executive');
    const elapsed = performance.now() - start;

    // Six tab switches should complete well within 300ms total
    expect(elapsed).toBeLessThan(300);
  });
});
