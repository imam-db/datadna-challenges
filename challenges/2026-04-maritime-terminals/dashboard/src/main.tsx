import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { App } from './App';
import { DataLoader } from './components/DataLoader';
import { fontOrLimit } from './lib/font';
// Written by `npm run data` (scripts/build-data.mjs); committed and published (ADR 0004).
// Imported as a URL, not inlined: Vite emits it as its own hashed file, fetched at start (ADR 0006).
import dataUrl from './generated/data.json?url';

void fontOrLimit().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <DataLoader url={dataUrl}>{(data) => <App data={data} />}</DataLoader>
    </StrictMode>,
  );
});
