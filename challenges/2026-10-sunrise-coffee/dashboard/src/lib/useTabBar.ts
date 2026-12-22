import { useEffect, useRef } from 'react';

/**
 * Phone tab bar (docs/specs/2026-12-dashboard-ux.md). Below md the bar is one sticky row that scrolls sideways:
 * keep the selected tab in view inside the bar, and after a tab change while scrolled down, bring the top of the
 * new tab to just under the bar. `anchor` marks where the bar sits before it sticks (hidden from md up).
 */
export function useTabBar(tab: string) {
  const nav = useRef<HTMLElement>(null);
  const anchor = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useEffect(() => {
    const bar = nav.current;
    const active = bar?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (bar && active && bar.scrollWidth > bar.clientWidth) {
      bar.scrollLeft = active.offsetLeft - (bar.clientWidth - active.offsetWidth) / 2;
    }
    if (first.current) {
      first.current = false;
      return;
    }
    const el = anchor.current;
    if (!el || el.offsetParent === null) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    if (window.scrollY > top) window.scrollTo({ top });
  }, [tab]);
  return { nav, anchor };
}
