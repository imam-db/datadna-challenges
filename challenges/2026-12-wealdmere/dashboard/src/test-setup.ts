import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';

// The tab lives in the URL hash; start every test on the first tab.
afterEach(() => window.history.replaceState(null, '', '/'));
