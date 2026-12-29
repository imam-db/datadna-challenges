import { expect, test, type Page } from '@playwright/test';

// Smoke tests for the deployed site (ADR 0007): does every page and chart actually draw in a browser?
const DASHBOARD = '/2026-05-music-streaming/dashboard/';
const TABS = ['executive', 'revenue', 'listening', 'content', 'segments', 'opportunities', 'fraud'];
/** Size of the dashboard page with its code inside, raw bytes. The data is a separate file (ADR 0006, 0012). */
const CODE_BUDGET = 1_200_000;

/** Collects console errors, page errors and failed requests while a test runs. */
function watch(page: Page) {
  const problems: string[] = [];
  page.on('console', (m) => m.type() === 'error' && problems.push(`console: ${m.text()}`));
  page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  page.on('requestfailed', (r) => problems.push(`request failed: ${r.url()}`));
  page.on('response', (r) => r.status() >= 400 && problems.push(`HTTP ${r.status()}: ${r.url()}`));
  return problems;
}

/** Opens a dashboard and waits for its data. The data is a separate file (1.6 MB raw for May): with many tests in
 * parallel against the live site, download and parsing can take longer than the default 5-second wait. */
async function openDashboard(page: Page, url: string) {
  await page.goto(url);
  await expect(page.getByText('Loading data…')).toHaveCount(0, { timeout: 30_000 });
}

/** Every chart card on the page has drawn an SVG with marks. Returns how many charts there are. */
async function chartsDrawn(page: Page): Promise<number> {
  const charts = page.locator('section [role="img"]');
  await expect(charts.first()).toBeVisible();
  const count = await charts.count();
  await expect
    .poll(async () => charts.evaluateAll((els) => els.filter((el) => el.querySelectorAll('svg path, svg rect').length < 3).map((el) => el.getAttribute('aria-label'))), { timeout: 15_000 })
    .toEqual([]);
  return count;
}

test('the gallery lists the May 2026 entry and links to its dashboard', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/2026-05-music-streaming/');
  const link = page.getByRole('link', { name: /Open the dashboard/ });
  await expect(link).toHaveAttribute('href', DASHBOARD);
  expect(problems).toEqual([]);
});

for (const tab of TABS) {
  test(`dashboard tab ${tab}: every chart draws, no errors`, async ({ page }) => {
    const problems = watch(page);
    await openDashboard(page, `${DASHBOARD}#${tab}`);
    await expect(page.getByRole('tab', { selected: true })).toBeVisible();
    expect(await chartsDrawn(page)).toBeGreaterThan(0);
    await expect(page.getByText('This chart could not be drawn')).toHaveCount(0);
    await expect(page.getByText('Data not available')).toHaveCount(0);
    expect(problems).toEqual([]);
  });

  test(`dashboard tab ${tab}: no wider than a phone`, async ({ page }, info) => {
    test.skip(info.project.name !== 'phone', 'phone width only');
    await openDashboard(page, `${DASHBOARD}#${tab}`);
    await chartsDrawn(page);
    const { width, inner } = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, inner: window.innerWidth }));
    expect(width).toBeLessThanOrEqual(inner);
  });
}

// December 2026 (Wealdmere Group): same checks for its six tabs.
const DEC = '/2026-12-wealdmere/dashboard/';
const DEC_TABS = ['summary', 'reset', 'losing', 'recruitment', 'absence', 'pay'];

test('the gallery lists the December 2026 entry and links to its dashboard', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/2026-12-wealdmere/');
  await expect(page.getByRole('link', { name: /Open the dashboard/ })).toHaveAttribute('href', DEC);
  expect(problems).toEqual([]);
});

for (const tab of DEC_TABS) {
  test(`December dashboard tab ${tab}: every chart draws, no errors`, async ({ page }) => {
    const problems = watch(page);
    await openDashboard(page, `${DEC}#${tab}`);
    await expect(page.getByRole('tab', { selected: true })).toBeVisible();
    expect(await chartsDrawn(page)).toBeGreaterThan(0);
    await expect(page.getByText('Chart could not be drawn')).toHaveCount(0);
    await expect(page.getByText('Synthetic data, DataDNA December 2026 challenge.')).toBeVisible();
    expect(problems).toEqual([]);
  });

  test(`December dashboard tab ${tab}: no wider than a phone`, async ({ page }, info) => {
    test.skip(info.project.name !== 'phone', 'phone width only');
    await openDashboard(page, `${DEC}#${tab}`);
    await chartsDrawn(page);
    const { width, inner } = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, inner: window.innerWidth }));
    expect(width).toBeLessThanOrEqual(inner);
  });
}

// November 2026 (health system performance): same checks for its eight tabs.
const NOV = '/2026-11-health-systems/dashboard/';
const NOV_TABS = ['summary', 'shock', 'electives', 'spending', 'workforce', 'disease', 'countries', 'method'];

test('the gallery lists the November 2026 entry and links to its dashboard', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/2026-11-health-systems/');
  await expect(page.getByRole('link', { name: /Open the dashboard/ })).toHaveAttribute('href', NOV);
  expect(problems).toEqual([]);
});

for (const tab of NOV_TABS) {
  test(`November dashboard tab ${tab}: every chart draws, no errors`, async ({ page }) => {
    const problems = watch(page);
    await openDashboard(page, `${NOV}#${tab}`);
    await expect(page.getByRole('tab', { selected: true })).toBeVisible();
    expect(await chartsDrawn(page)).toBeGreaterThan(0);
    await expect(page.getByText('Chart could not be drawn')).toHaveCount(0);
    await expect(page.getByText('Synthetic data, DataDNA November 2026 challenge.')).toBeVisible();
    expect(problems).toEqual([]);
  });

  test(`November dashboard tab ${tab}: no wider than a phone`, async ({ page }, info) => {
    test.skip(info.project.name !== 'phone', 'phone width only');
    await openDashboard(page, `${NOV}#${tab}`);
    await chartsDrawn(page);
    const { width, inner } = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, inner: window.innerWidth }));
    expect(width).toBeLessThanOrEqual(inner);
  });
}

// October 2026 (Sunrise Coffee): same checks for its eight tabs, the store picker and the new-site calculator.
const OCT = '/2026-10-sunrise-coffee/dashboard/';
const OCT_TABS = ['summary', 'stores', 'store', 'loyalty', 'mix', 'calendar', 'sites', 'method'];

test('the gallery lists the October 2026 entry and links to its dashboard', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/2026-10-sunrise-coffee/');
  await expect(page.getByRole('link', { name: /Open the dashboard/ })).toHaveAttribute('href', OCT);
  expect(problems).toEqual([]);
});

for (const tab of OCT_TABS) {
  test(`October dashboard tab ${tab}: every chart draws, no errors`, async ({ page }) => {
    const problems = watch(page);
    await openDashboard(page, `${OCT}#${tab}`);
    await expect(page.getByRole('tab', { selected: true })).toBeVisible();
    expect(await chartsDrawn(page)).toBeGreaterThan(0);
    await expect(page.getByText('Chart could not be drawn')).toHaveCount(0);
    await expect(page.getByText('Synthetic data, DataDNA October 2026 challenge.')).toBeVisible();
    expect(problems).toEqual([]);
  });

  test(`October dashboard tab ${tab}: no wider than a phone`, async ({ page }, info) => {
    test.skip(info.project.name !== 'phone', 'phone width only');
    await openDashboard(page, `${OCT}#${tab}`);
    await chartsDrawn(page);
    const { width, inner } = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, inner: window.innerWidth }));
    expect(width).toBeLessThanOrEqual(inner);
  });
}

test('October: a link opens one store and the picker changes it', async ({ page }) => {
  await openDashboard(page, `${OCT}#store/Canary%20Wharf%20Express`);
  await expect(page.getByRole('heading', { name: /^Canary Wharf Express earns .+ less than the average store, mostly from rent$/ })).toBeVisible();
  await page.getByRole('combobox', { name: 'Store' }).selectOption('Belfast Yard');
  await expect(page.getByRole('heading', { name: /^Belfast Yard earned .+ more in 2024 than in 2023$/ })).toBeVisible();
  await expect(page).toHaveURL(/#store\/Belfast%20Yard$/);
});

test('October: a store in a chart is marked in the others and opens its page', async ({ page }, info) => {
  await openDashboard(page, `${OCT}#stores`);
  await chartsDrawn(page);
  const cards = page.getByTestId('chart-card');
  const name = cards.nth(0).locator('svg text', { hasText: /^Nottingham/ });
  await name.scrollIntoViewIfNeeded();
  if (info.project.name === 'phone') {
    // The first tap must not leave the page: it offers the link.
    await name.tap();
    await cards.nth(0).getByRole('link', { name: 'Open Nottingham Quarter →' }).click();
  } else {
    await expect(cards.nth(1).locator('svg text', { hasText: 'Nottingham Quarter' })).toHaveCount(0);
    await name.hover();
    await expect(cards.nth(1).locator('svg text', { hasText: 'Nottingham Quarter' })).toHaveCount(1);
    await name.click();
  }
  await expect(page).toHaveURL(/#store\/Nottingham%20Quarter$/);
  await expect(page.getByRole('combobox', { name: 'Store' })).toHaveValue('Nottingham Quarter');
  await expect(page.getByRole('combobox', { name: 'Store' })).toBeInViewport();
});

// March–April 2026 (maritime terminals).
const APR = '/2026-04-maritime-terminals/dashboard/';

test('the gallery lists the April 2026 entry and links to its dashboard', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/2026-04-maritime-terminals/');
  await expect(page.getByRole('link', { name: /Open the dashboard/ })).toHaveAttribute('href', APR);
  expect(problems).toEqual([]);
});

for (const tab of ['summary', 'terminals', 'causes', 'suez', 'method']) {
  test(`April dashboard tab ${tab}: every chart draws, no errors, no wider than the screen`, async ({ page }) => {
    const problems = watch(page);
    await openDashboard(page, `${APR}#${tab}`);
    expect(await chartsDrawn(page)).toBeGreaterThan(0);
    await expect(page.getByText('Chart could not be drawn')).toHaveCount(0);
    const { width, inner } = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, inner: window.innerWidth }));
    expect(width).toBeLessThanOrEqual(inner);
    expect(problems).toEqual([]);
  });
}

test('April: the real ranking is named only after a choice', async ({ page }) => {
  await openDashboard(page, `${APR}#terminals`);
  const box = page.getByRole('region', { name: 'Which of these six is the real ranking?' });
  await expect(box.getByRole('button', { name: /real data/ })).toHaveCount(0);
  await box.getByRole('button', { name: 'Panel A' }).click();
  await expect(box.getByRole('button', { name: 'Panel E, the real data' })).toBeVisible();
  await box.getByRole('button', { name: 'Try with new shuffles' }).click();
  await expect(box.getByText('Pick a panel.')).toBeVisible();
});

// December 2025 (animal shelter): real data (ADR 0011).
const SHELTER = '/2025-12-animal-shelter/dashboard/';

test('the gallery lists the December 2025 entry and links to its dashboard', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/2025-12-animal-shelter/');
  await expect(page.getByRole('link', { name: /Open the dashboard/ })).toHaveAttribute('href', SHELTER);
  expect(problems).toEqual([]);
});

for (const tab of ['summary', 'kittens', 'adults', 'space', 'method']) {
  test(`Shelter dashboard tab ${tab}: every chart draws, no errors, no wider than the screen, says the data is real`, async ({ page }) => {
    const problems = watch(page);
    await openDashboard(page, `${SHELTER}#${tab}`);
    expect(await chartsDrawn(page)).toBeGreaterThan(0);
    await expect(page.getByText('Chart could not be drawn')).toHaveCount(0);
    await expect(page.getByText('Real data: City of Long Beach Animal Care Services, DataDNA December 2025 challenge.')).toBeVisible();
    const { width, inner } = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, inner: window.innerWidth }));
    expect(width).toBeLessThanOrEqual(inner);
    expect(problems).toEqual([]);
  });
}

// October 2025 (consumer complaints): real data (ADR 0011).
const COMPLAINTS = '/2025-10-consumer-complaints/dashboard/';

test('the gallery lists the October 2025 entry and links to its dashboard', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/2025-10-consumer-complaints/');
  await expect(page.getByRole('link', { name: /Open the dashboard/ })).toHaveAttribute('href', COMPLAINTS);
  expect(problems).toEqual([]);
});

for (const tab of ['summary', 'opened', 'late', 'money', 'peaks', 'method']) {
  test(`Complaints dashboard tab ${tab}: every chart draws, no errors, no wider than the screen, says the data is real`, async ({ page }) => {
    const problems = watch(page);
    await openDashboard(page, `${COMPLAINTS}#${tab}`);
    expect(await chartsDrawn(page)).toBeGreaterThan(0);
    await expect(page.getByText('Chart could not be drawn')).toHaveCount(0);
    await expect(page.getByText('Real data: CFPB Consumer Complaint Database, DataDNA October 2025 challenge.')).toBeVisible();
    const { width, inner } = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, inner: window.innerWidth }));
    expect(width).toBeLessThanOrEqual(inner);
    expect(problems).toEqual([]);
  });
}

// September 2025 (credit risk): synthetic data, and a rule tester.
const CREDIT = '/2025-09-credit-risk/dashboard/';

test('the gallery lists the September 2025 entry and links to its dashboard', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/2025-09-credit-risk/');
  await expect(page.getByRole('link', { name: /Open the dashboard/ })).toHaveAttribute('href', CREDIT);
  expect(problems).toEqual([]);
});

for (const tab of ['summary', 'defaults', 'rules', 'price', 'fairness', 'method']) {
  test(`Credit dashboard tab ${tab}: every chart draws, no errors, no wider than the screen, says the data is synthetic`, async ({ page }) => {
    const problems = watch(page);
    await openDashboard(page, `${CREDIT}#${tab}`);
    expect(await chartsDrawn(page)).toBeGreaterThan(0);
    await expect(page.getByText('Chart could not be drawn')).toHaveCount(0);
    await expect(page.getByText('Synthetic data, DataDNA September 2025 challenge.')).toBeVisible();
    const { width, inner } = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, inner: window.innerWidth }));
    expect(width).toBeLessThanOrEqual(inner);
    expect(problems).toEqual([]);
  });
}

test('Credit rule tester: a choice changes the result and shows up in the comparison', async ({ page }) => {
  await openDashboard(page, `${CREDIT}#rules`);
  const result = page.getByTestId('tester-result');
  await expect(result).toContainText('66.2%');
  await page.getByRole('checkbox', { name: 'Every loan of grade D to G' }).check();
  await expect(result).toContainText('1,900');
  await expect(page.locator('section svg text').filter({ hasText: 'Your rules' }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Two cut-offs' }).click();
  await expect(result).toContainText('2,909');
  await expect(page.locator('section svg text').filter({ hasText: 'Your rules' })).toHaveCount(0);
});

test('November: a country in a chart is marked in the others and opens its page', async ({ page }, info) => {
  await openDashboard(page, `${NOV}#electives`);
  await chartsDrawn(page);
  const card = page.getByTestId('chart-card').nth(0);
  const name = card.locator('svg text', { hasText: /^Ireland$/ });
  await name.scrollIntoViewIfNeeded();
  if (info.project.name === 'phone') {
    await name.tap();
    await card.getByRole('link', { name: 'Open Ireland →' }).click();
  } else {
    // The other bars of the linked chart step back.
    const other = page.getByTestId('chart-card').filter({ hasText: 'Tax-funded systems ended 2024' });
    const dimmed = () => other.locator('svg path[fill-opacity^="0.3"]').count();
    expect(await dimmed()).toBe(0);
    await name.hover();
    await expect.poll(dimmed).toBe(11);
    await name.click();
  }
  await expect(page).toHaveURL(/#countries\/Ireland$/);
  await expect(page.getByRole('combobox', { name: 'Country' })).toHaveValue('Ireland');
  await expect(page.getByRole('combobox', { name: 'Country' })).toBeInViewport();
});

test('December: pointing at a store marks it in the other chart', async ({ page }, info) => {
  test.skip(info.project.name === 'phone', 'needs a pointer');
  await openDashboard(page, `${DEC}#reset`);
  await chartsDrawn(page);
  const card = (title: string) => page.getByTestId('chart-card').filter({ hasText: title });
  const label = card('The stores with the highest turnover before').locator('svg text', { hasText: /^Hammersmith$/ });
  await expect(label).toHaveCount(0);
  await card('Turnover fell in 50 of 60 stores').locator('svg text', { hasText: /^Hammersmith$/ }).hover();
  await expect(label).toHaveCount(1);
});

test('May: pointing at an artist marks their track in the other chart', async ({ page }, info) => {
  test.skip(info.project.name === 'phone', 'needs a pointer');
  await openDashboard(page, `${DASHBOARD}#fraud`);
  await chartsDrawn(page);
  const outlined = page.getByRole('region', { name: 'The biggest hits are played almost only by flagged accounts' }).locator('svg path[stroke="#e8e8e8"]');
  await expect(outlined).toHaveCount(0);
  await page.getByRole('region', { name: "Flagged accounts bring most of the top artists' revenue" }).locator('svg text', { hasText: /^Cat Stevens$/ }).hover();
  await expect(outlined).toHaveCount(2);
});

for (const [name, url, decision] of [
  ['May', DASHBOARD, 'Report every number with and without fraud-flagged users'],
  ['November', NOV, "Find the UK's own cause for slow waits before funding any one"],
  ['April', APR, 'Do not expand or shift work between terminals on this ranking'],
  ['Shelter', SHELTER, 'Staff newborn-kitten care for July to November'],
  ['Complaints', COMPLAINTS, 'Examine how false accounts get opened'],
  ['Credit', CREDIT, 'Refuse six loan profiles, not every weak grade'],
  ['December', DEC, 'Keep the reset and test the rota in the contact centre next'],
] as const) {
  test(`${name}: opens with the decision, and its links lead to a tab`, async ({ page }) => {
    await openDashboard(page, url);
    const box = page.getByRole('region', { name: decision });
    await expect(box).toBeVisible();
    const link = box.getByRole('link').first();
    const href = await link.getAttribute('href');
    await link.click();
    await expect(page.getByRole('tabpanel')).toHaveId(`tab-${href!.slice(1)}`);
  });
}

test('October: the new-site calculator follows its presets', async ({ page }) => {
  await openDashboard(page, `${OCT}#sites`);
  const profit = page.getByText('Net profit a month', { exact: true }).locator('xpath=..').locator('dd');
  await expect(profit).toHaveText('£11,825');
  await page.getByRole('button', { name: 'Typical London costs' }).click();
  await expect(profit).toHaveText('£5,025');
});

test('the dashboard is one page with its code inside, under the size budget, and its data is a separate file (ADR 0006, 0012)', async ({ page }) => {
  let dataFile = '';
  const separate: string[] = [];
  let size = 0;
  page.on('response', async (r) => {
    const url = new URL(r.url());
    if (/\/assets\/data-[\w-]+\.json$/.test(url.pathname)) dataFile = r.url();
    if (r.request().isNavigationRequest() && r.status() < 300) size = (await r.body().catch(() => Buffer.alloc(0))).length;
    // Only the site's own code: Cloudflare adds its scripts from another origin or under /cdn-cgi/.
    const own = url.origin === new URL(page.url()).origin && !url.pathname.startsWith('/cdn-cgi/');
    if (own && ['script', 'stylesheet'].includes(r.request().resourceType())) separate.push(r.url());
  });
  await openDashboard(page, `${DASHBOARD}#executive`);
  await chartsDrawn(page);
  expect(dataFile).not.toBe('');
  expect(separate).toEqual([]);
  expect(size).toBeGreaterThan(100_000);
  expect(size).toBeLessThan(CODE_BUDGET);
});

test('the gallery and an entry page load no separate script or stylesheet (ADR 0012)', async ({ page, baseURL }) => {
  const separate: string[] = [];
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (url.origin === new URL(baseURL!).origin && !url.pathname.startsWith('/cdn-cgi/') && ['script', 'stylesheet'].includes(r.resourceType())) separate.push(r.url());
  });
  for (const path of ['/', '/2026-05-music-streaming/']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }
  expect(separate).toEqual([]);
});

test('a chart switches to a table and back', async ({ page }) => {
  await openDashboard(page, `${DASHBOARD}#executive`);
  const card = page.getByRole('region', { name: /^MRR rose every month/ });
  await card.getByRole('button', { name: /as a table/ }).click();
  const table = card.getByRole('table', { name: /^MRR rose every month/ });
  await expect(table.locator('tbody tr')).toHaveCount(48);
  await card.getByRole('button', { name: /as a chart/ }).click();
  await expect(card.locator('[role="img"] svg')).toBeVisible();
});

test('a country in the URL filters the numbers', async ({ page }) => {
  const mrr = page.getByTestId('kpi-tile').filter({ hasText: 'Current MRR' });
  await openDashboard(page, `${DASHBOARD}#executive`);
  await expect(mrr).toContainText('$8,139');
  await openDashboard(page, `${DASHBOARD}?country=FR#executive`);
  await expect(mrr).toContainText('$944');
  await expect(page.getByRole('button', { name: 'Remove filter France' })).toBeVisible();
});

// Phone tab bar (docs/specs/2026-12-dashboard-ux.md): one row, sticks to the top, and a tab change scrolls up to the new tab.
for (const [name, url, next] of [['May', DASHBOARD, 'Fraud & Risk'], ['December', DEC, 'Method'], ['November', NOV, 'Method'], ['October', OCT, 'Method'], ['April', APR, 'Method'], ['Shelter', SHELTER, 'Method'], ['Complaints', COMPLAINTS, 'Method'], ['Credit', CREDIT, 'Method']] as const) {
  test(`${name} dashboard: the tab bar is one sticky row on a phone`, async ({ page }, info) => {
    test.skip(info.project.name !== 'phone', 'phone width only');
    await openDashboard(page, url);
    const bar = page.getByRole('tablist');
    const tab = page.getByRole('tab', { selected: true });
    const [barBox, tabBox] = [await bar.boundingBox(), await tab.boundingBox()];
    expect(barBox!.height).toBeLessThan(tabBox!.height * 1.5);
    await page.mouse.wheel(0, 2500);
    await expect.poll(async () => (await bar.boundingBox())!.y).toBeLessThanOrEqual(1);
    await page.getByRole('tab', { name: next }).click();
    await expect(page.getByRole('tab', { name: next })).toHaveAttribute('aria-selected', 'true');
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(600);
    const { width, inner } = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, inner: window.innerWidth }));
    expect(width).toBeLessThanOrEqual(inner);
  });
}

/** Chart labels that start left of their chart. */
const cutLabels = (page: Page) => page.evaluate(() => [...document.querySelectorAll('section [role="img"] svg')].flatMap((svg) => {
  const edge = svg.getBoundingClientRect().left - 0.5;
  return [...svg.querySelectorAll('text')].filter((t) => t.getBoundingClientRect().left < edge).map((t) => t.textContent);
}));

// Long names at the left edge, with a font that arrives late: charts must wait for it and give the names enough room.
for (const [name, url] of [['October stores', `${OCT}#stores`], ['November electives', `${NOV}#electives`], ['December reset', `${DEC}#reset`], ['December absence', `${DEC}#absence`], ['April causes', `${APR}#causes`], ['April Suez', `${APR}#suez`], ['April method', `${APR}#method`], ['Shelter space', `${SHELTER}#space`], ['Complaints states', `${COMPLAINTS}#opened`], ['Complaints money', `${COMPLAINTS}#money`], ['Complaints method', `${COMPLAINTS}#method`], ['Credit defaults', `${CREDIT}#defaults`], ['Credit rules', `${CREDIT}#rules`], ['Credit method', `${CREDIT}#method`]] as const) {
  test(`${name}: no chart label is cut off at the edge`, async ({ page }) => {
    await page.route(/fonts\.gstatic\.com/, async (r) => {
      await new Promise((done) => setTimeout(done, 700));
      await r.continue().catch(() => {});
    });
    await openDashboard(page, url);
    await chartsDrawn(page);
    await expect.poll(() => cutLabels(page)).toEqual([]);
  });
}

// A font slower than the 1.5 seconds the page waits: the charts are drawn with the fallback, then again with the real one,
// so every label ends up exactly where it is when the font comes in time.
for (const [name, url] of [['November electives', `${NOV}#electives`], ['December reset', `${DEC}#reset`], ['October stores', `${OCT}#stores`], ['May', DASHBOARD]] as const) {
  test(`${name}: a late font gives the same chart labels as one in time`, async ({ page, context }) => {
    const places = (p: Page) => p.evaluate(() => [...document.querySelectorAll('section [role="img"] svg text')].map((t) => `${t.textContent} ${t.getAttribute('transform')} ${t.getAttribute('x')}`));
    await openDashboard(page, url);
    await chartsDrawn(page);
    await page.waitForTimeout(1500); // animations
    const inTime = await places(page);
    const late = await context.newPage();
    let sent = 0;
    await late.route(/fonts\.gstatic\.com/, async (r) => {
      await new Promise((done) => setTimeout(done, 4000));
      sent++;
      await r.continue().catch(() => {});
    });
    await openDashboard(late, url);
    await chartsDrawn(late);
    await expect.poll(() => places(late), { timeout: 20_000 }).toEqual(inTime);
    expect(sent).toBeGreaterThan(0);
    expect(await cutLabels(late)).toEqual([]);
  });
}

// Tooltips stay on the screen: on a phone they used to run off its edge, taking the name and numbers with them.
for (const [name, url] of [['April terminals', `${APR}#terminals`], ['April method', `${APR}#method`], ['Shelter kittens', `${SHELTER}#kittens`], ['Shelter adults', `${SHELTER}#adults`], ['Complaints late', `${COMPLAINTS}#late`], ['Credit defaults', `${CREDIT}#defaults`], ['May', DASHBOARD], ['October stores', `${OCT}#stores`], ['November', NOV], ['December', DEC]] as const) {
  test(`${name}: tooltips stay on the screen, and header links are easy to tap`, async ({ page }, info) => {
    test.skip(info.project.name !== 'phone', 'phone width only');
    await openDashboard(page, url);
    await chartsDrawn(page);
    const link = await page.getByRole('link', { name: 'Findings', exact: true }).first().boundingBox();
    expect(link!.height).toBeGreaterThanOrEqual(24);
    const charts = page.locator('section [role="img"]:has(svg)');
    let seen = 0;
    for (let i = 0; i < Math.min(await charts.count(), 4); i++) {
      const chart = charts.nth(i);
      await chart.scrollIntoViewIfNeeded();
      const box = (await chart.boundingBox())!;
      for (const x of [0.3, 0.5, 0.7, 0.9]) {
        await page.mouse.move(box.x + box.width * x, box.y + box.height * 0.5);
        await page.waitForTimeout(300);
        const over = await chart.evaluate((el) => [...el.querySelectorAll('div')].filter((d) => {
          const c = getComputedStyle(d);
          return c.position === 'absolute' && c.visibility !== 'hidden' && Number(c.opacity) > 0.5 && d.innerText.trim() !== '';
        }).map((d) => { const r = d.getBoundingClientRect(); return Math.round(Math.max(-r.left, r.right - window.innerWidth)); }));
        seen += over.length;
        for (const px of over) expect(px).toBeLessThanOrEqual(0);
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
}

// Link previews (docs/specs/link-previews.md): crawlers read the HTML as served, without running JavaScript.
const IDS = ['2026-12-wealdmere', '2026-11-health-systems', '2026-10-sunrise-coffee', '2026-05-music-streaming', '2026-04-maritime-terminals', '2025-12-animal-shelter', '2025-10-consumer-complaints', '2025-09-credit-risk'];
for (const path of ['/', ...IDS.flatMap((id) => [`/${id}/`, `/${id}/dashboard/`])]) {
  test(`${path} has its own link preview`, async ({ request }, info) => {
    test.skip(info.project.name === 'phone', 'the HTML is the same on every screen');
    const html = await (await request.get(path)).text();
    const image = `/og/${path === '/' ? 'home' : path.split('/')[1]}.jpg`;
    expect(html).toContain(`<link rel="canonical" href="https://datadna.vvizh.com${path}" />`);
    expect(html).toContain(`<meta property="og:image" content="https://datadna.vvizh.com${image}" />`);
    expect((await request.get(image)).headers()['content-type']).toBe('image/jpeg');
    expect(await (await request.get('/sitemap.xml')).text()).toContain(`<loc>https://datadna.vvizh.com${path}</loc>`);
  });
}
