import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { App } from './App';
import type { DashboardData } from './lib/types';
// Written by `npm run data` (scripts/build-data.mjs); committed and published (ADR 0004).
import raw from './generated/data.json';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App data={raw as unknown as DashboardData} />
  </StrictMode>,
);
