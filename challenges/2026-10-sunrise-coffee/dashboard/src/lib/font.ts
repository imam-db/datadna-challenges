import { useSyncExternalStore } from 'react';

// Charts measure their labels when they are drawn, and ECharts keeps those widths. Drawn before DM Sans arrives, long
// names get the room of the fallback font and are cut off once the real one replaces it. So the page waits for the font,
// but not for long; when it comes later, every chart is drawn again. Shared by all dashboards; keep the copies identical.

/** The theme's font, spelled differently: ECharts keeps widths by this text, so a new one makes it measure again. */
const MEASURE_AGAIN = "'DM Sans',system-ui,sans-serif";

let family: string | undefined;
const listeners = new Set<() => void>();

/** Settles when the font is there or `ms` have passed, whichever is first. */
export function fontOrLimit(ms = 1500): Promise<void> {
  let drawn = false;
  const font = document.fonts?.load("11px 'DM Sans'").then((faces) => {
    if (!drawn || faces.length === 0) return;
    family = MEASURE_AGAIN;
    listeners.forEach((f) => f());
  }).catch(() => undefined);
  const limit = new Promise((done) => setTimeout(done, ms));
  return Promise.race([font, limit]).then(() => { drawn = true; });
}

const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => { listeners.delete(f); };
};

/** The font family charts must use once the font came late; undefined while the theme's own will do. */
export const useLateFont = () => useSyncExternalStore(subscribe, () => family);
