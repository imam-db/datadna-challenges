import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';

// Filters and the user switch live in the query string; start every test without them.
afterEach(() => window.history.replaceState(null, '', '/'));
