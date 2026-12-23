// Copies analysis/outputs/dashboard.json (written by analysis/scripts/04_dashboard_data.py) to src/generated/data.json.
// That file is committed and published (ADR 0004, ADR 0011): totals only. This step refuses any identifier key.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, '..', '..', 'analysis', 'outputs', 'dashboard.json');
const out = join(here, '..', 'src', 'generated', 'data.json');
const IDS = ['animal_id', 'kennel_id', 'animal_name', 'crossing', 'latitude', 'longitude', 'geopoint', 'zip'];

if (!existsSync(src)) {
  if (existsSync(out)) {
    console.log('build-data: no analysis outputs (dataset not downloaded); keeping the committed src/generated/data.json');
    process.exit(0);
  }
  console.error('build-data: run the analysis scripts first (see BRIEF.md)');
  process.exit(1);
}

const data = JSON.parse(readFileSync(src, 'utf8'));
const text = JSON.stringify(data);
for (const key of IDS) {
  if (text.includes(`"${key}"`)) {
    console.error(`build-data: identifier "${key}" found; not writing`);
    process.exit(1);
  }
}
writeFileSync(out, text);
console.log(`build-data: ${Math.round(text.length / 1024)} KB -> src/generated/data.json`);
