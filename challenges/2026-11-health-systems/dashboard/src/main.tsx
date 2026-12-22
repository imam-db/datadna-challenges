import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { App } from './App';
import { DataLoader } from './components/DataLoader';
// Written by `npm run data` (scripts/build-data.mjs); committed and published (ADR 0004).
// Imported as a URL, not inlined: Vite emits it as its own hashed file, fetched at start (ADR 0006).
import dataUrl from './generated/data.json?url';

// Charts measure their labels once, when they are drawn. Drawn before the font arrives, long names get too little room
// and are cut off, so wait for it, but no longer than 1.5 seconds.
const font = document.fonts?.load("11px 'DM Sans'").catch(() => undefined);
const limit = new Promise((done) => setTimeout(done, 1500));

void Promise.race([font, limit]).then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <DataLoader url={dataUrl}>{(data) => <App data={data} />}</DataLoader>
    </StrictMode>,
  );
});
