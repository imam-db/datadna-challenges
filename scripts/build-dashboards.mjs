// Builds every published challenge dashboard into dist/<id>/dashboard/ (ADR 0004).
// A dashboard is published when its folder has committed data: challenges/<id>/dashboard/src/generated/data.json.
// Runs after the gallery build, so dist/ already exists.
import { execSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const challenges = join(root, 'challenges');
let built = 0;

for (const id of readdirSync(challenges)) {
  const dir = join(challenges, id, 'dashboard');
  if (!existsSync(join(dir, 'src', 'generated', 'data.json'))) continue;
  const out = join(root, 'dist', id, 'dashboard');
  console.log(`build-dashboards: ${id} -> dist/${id}/dashboard/`);
  const run = (cmd) => execSync(cmd, { cwd: dir, stdio: 'inherit' });
  if (!existsSync(join(dir, 'node_modules'))) run('npm ci --no-audit --no-fund');
  run(`npm run build:published -- --outDir "${out}" --emptyOutDir`);
  built++;
}

console.log(`build-dashboards: ${built} dashboard(s) built`);
