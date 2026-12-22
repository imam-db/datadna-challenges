// Loads the site's TypeScript (entries and page meta) in a Node script. Goes through Vite, so it does not
// depend on the Node version being able to read TypeScript.
import { createServer } from 'vite';

export async function loadSite(root) {
  const vite = await createServer({
    root,
    configFile: false,
    appType: 'custom',
    logLevel: 'error',
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  });
  try {
    const entries = (await vite.ssrLoadModule('/src/data/entries.ts')).entries;
    const meta = await vite.ssrLoadModule('/src/lib/meta.ts');
    const lib = await vite.ssrLoadModule('/src/lib/entries.ts');
    return { entries, meta, lib };
  } finally {
    await vite.close();
  }
}
