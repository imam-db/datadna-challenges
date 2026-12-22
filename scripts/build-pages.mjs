// Gives every page in dist/ its own title, link preview and canonical URL, and writes the sitemap
// (docs/specs/link-previews.md). Runs last in `npm run build`: the gallery and the dashboards are already in dist/.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadSite } from './load-site.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const { entries, meta } = await loadSite(root);

const home = readFileSync(join(dist, 'index.html'), 'utf8');
const write = (page, html) => {
  const dir = join(dist, page.path);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), meta.applyMeta(html, page));
};

write(meta.homeMeta, home);
for (const e of entries) {
  write(meta.entryMeta(e), home);
  if (e.links.dashboard) write(meta.dashboardMeta(e), readFileSync(join(dist, e.id, 'dashboard', 'index.html'), 'utf8'));
}
writeFileSync(join(dist, 'sitemap.xml'), meta.sitemap(entries));
console.log(`build-pages: ${meta.sitePaths(entries).length} pages and sitemap.xml`);
