// Puts each page's JavaScript and CSS inside its own index.html (ADR 0012), then removes the separate files.
// For about a minute after a deploy, Cloudflare answers with a mix of the old and the new version, and a page that
// asks for a hashed file from the other version stays blank. One file is always one complete version.
// Runs last in `npm run build`: every page in dist/ has its own title and link preview by then.
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const used = new Set();
let pages = 0;

for (const name of readdirSync(dist, { recursive: true })) {
  if (!/(^|[\\/])index\.html$/.test(name)) continue;
  const file = join(dist, name);
  const fail = (why) => { throw new Error(`inline-code: ${name}: ${why} (ADR 0012)`); };
  /** The file on disk behind an address in the page: "/assets/x.js" from the root, "./assets/x.js" from the page. */
  const onDisk = (url) => {
    const path = url.startsWith('/') ? join(dist, url) : join(dirname(file), url);
    if (!existsSync(path)) fail(`${url} does not exist`);
    used.add(path);
    return path;
  };

  let code = '';
  let html = readFileSync(file, 'utf8')
    .replace(/[ \t]*<script type="module"[^>]*? src="([^"]+)"[^>]*><\/script>\r?\n?/g, (_, url) => {
      const path = onDisk(url);
      const js = readFileSync(path, 'utf8');
      // A lazily loaded chunk would bring the problem back.
      if (/\bimport\(|\bfrom\s*["'`]\.{0,2}\//.test(js)) fail(`${url} loads more code later`);
      const from = relative(dirname(file), path).split(sep).join('/');
      code += js
        // The dashboards look for data.json next to the script; inside the page, that address has to be spelled out.
        .replaceAll('import.meta.url', () => `new URL(${JSON.stringify(from)},document.baseURI).href`)
        // These two texts would end or confuse an inline script.
        .replace(/<\/(script)/gi, '<\\/$1')
        .replace(/<!--/g, '<\\!--');
      return '';
    })
    .replace(/<link rel="stylesheet"[^>]*? href="(\.?\/[^"]+\.css)"[^>]*>/g, (_, url) => {
      const css = readFileSync(onDisk(url), 'utf8');
      if (/url\((?!["']?(data:|https?:|#))/.test(css)) fail(`${url} points at files next to it`);
      return `<style>${css}</style>`;
    });

  if (!code) fail('no script found');
  const end = html.lastIndexOf('</body>');
  if (end < 0) fail('no </body>');
  // At the end of <body>: link previews read the top of the page, and the browser can already draw it.
  html = `${html.slice(0, end)}<script type="module">${code}</script>\n  ${html.slice(end)}`;
  writeFileSync(file, html);
  pages++;
}

for (const path of used) rmSync(path);
const left = readdirSync(dist, { recursive: true }).filter((f) => /assets[\\/].*\.(js|css)$/.test(f));
if (left.length) throw new Error(`inline-code: not used by any page: ${left.join(', ')} (ADR 0012)`);
console.log(`inline-code: ${pages} pages, ${used.size} files moved into them`);
