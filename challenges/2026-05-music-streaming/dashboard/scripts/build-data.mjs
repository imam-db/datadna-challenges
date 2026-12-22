// Reads ../analysis/outputs/*.csv|json and ../analysis/findings.md and writes
// src/generated/data.json, which is committed (ADR 0004). Exits non-zero when a required file is missing.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Papa from 'papaparse';
import { parseFindings } from './findings-parser.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outputs = join(root, '..', 'analysis', 'outputs');
const findingsPath = join(root, '..', 'analysis', 'findings.md');
const target = join(root, 'src', 'generated', 'data.json');

const REQUIRED_CSV = [
  'algo_vs_nonalgo', 'artist_performance', 'churn_by_engagement', 'cohort_retention', 'cohort_summary',
  'daily_patterns', 'device_fraud', 'discovery_monthly', 'downgrade_paths', 'engagement_by_age',
  'engagement_by_country', 'engagement_by_device', 'engagement_by_tier', 'engagement_quartiles',
  'fraud_behavior_comparison', 'fraud_by_age', 'fraud_by_country', 'fraud_by_tier', 'genre_performance',
  'hourly_fraud', 'hourly_patterns', 'ltv_by_age', 'ltv_by_country', 'ltv_by_fraud', 'ltv_by_tier',
  'monthly_arpu', 'monthly_churn', 'monthly_trends', 'mrr_by_country', 'mrr_decomposition',
  'playlist_performance', 'revenue_by_country', 'revenue_by_tier', 'skip_by_genre', 'tier_by_age',
  'tier_by_country', 'tier_migration_matrix', 'track_performance', 'track_release_year_perf', 'upgrade_paths',
];
const REQUIRED_JSON = [
  'cancellation_intervals', 'distributions', 'fraud_impact', 'free_conversion', 'genre_country_overindex', 'headline_numbers',
  'null_report', 'pre_churn_behavior', 'table_shapes',
];
// Per-user files are never copied into the app. Only an aggregate is derived from this one.
const SUSPICIOUS_FLAGS = 'user_suspicious_flags';

const missing = [];
for (const n of REQUIRED_CSV) if (!existsSync(join(outputs, `${n}.csv`))) missing.push(`${n}.csv`);
for (const n of REQUIRED_JSON) if (!existsSync(join(outputs, `${n}.json`))) missing.push(`${n}.json`);
if (!existsSync(findingsPath)) missing.push('findings.md');
if (missing.length) {
  console.error(`build-data: missing required input files in ${outputs}:\n  ${missing.join('\n  ')}`);
  process.exit(1);
}

const NUM = /^-?\d+(\.\d+)?([eE][-+]?\d+)?$/;
function coerce(raw) {
  if (raw === undefined || raw === null) return null;
  const s = String(raw).trim();
  if (s === '' || s === 'N/A' || s === 'NaN' || s === 'nan' || s === 'None') return null;
  if (s === 'True') return true;
  if (s === 'False') return false;
  if (NUM.test(s)) return Number(s);
  return s;
}

// Titles in the source lost their apostrophes ("Id Rather Go Blind", "You Aint Woman Enough"); put the common ones back.
const CONTRACTIONS = { Id: "I'd", Im: "I'm", Ive: "I've", Ill: "I'll", Aint: "Ain't", Dont: "Don't", Cant: "Can't", Wont: "Won't", Isnt: "Isn't", Didnt: "Didn't", Doesnt: "Doesn't", Youre: "You're", Its: "It's", Thats: "That's" };
const TITLE_COLUMNS = new Set(['title', 'track_title', 'playlist_title']);
const restoreApostrophes = (s) => s.replace(/\b[A-Z][a-z]+\b/g, (w) => CONTRACTIONS[w] ?? w);

function readCsv(name, dir = outputs) {
  const text = readFileSync(join(dir, `${name}.csv`), 'utf8').replace(/^\uFEFF/, '');
  const res = Papa.parse(text, { header: true, skipEmptyLines: true });
  return res.data.map((row) => {
    const out = {};
    for (const [k, v] of Object.entries(row)) {
      const value = coerce(v);
      out[k] = TITLE_COLUMNS.has(k) && typeof value === 'string' ? restoreApostrophes(value) : value;
    }
    return out;
  });
}

const data = {};
const manifest = {};
// The generated file is committed and published (ADR 0004): user ID columns are dropped, the dashboard never needs them.
const USER_ID_COLUMNS = ['creator_user_id', 'user_id'];
for (const n of REQUIRED_CSV) {
  data[n] = readCsv(n).map((row) => {
    for (const c of USER_ID_COLUMNS) delete row[c];
    return row;
  });
  manifest[`${n}.csv`] = data[n].length;
}
for (const n of REQUIRED_JSON) {
  data[n] = JSON.parse(readFileSync(join(outputs, `${n}.json`), 'utf8'));
  manifest[`${n}.json`] = 1;
}

// tier_by_country has an unnamed first column holding the country name.
const nameToCode = new Map(data.engagement_by_country.map((r) => [r.country_name, r.country_code]));
data.tier_by_country = data.tier_by_country.map((r) => {
  const { '': name, ...rest } = r;
  return { country_name: name, country_code: nameToCode.get(name) ?? null, ...rest };
});
// The migration matrix keeps its 'All' margin row/column; the app drops them when drawing.

// Aggregate red-flag summary from the per-user flags file (no user rows leave this script).
const flagsFile = join(outputs, `${SUSPICIOUS_FLAGS}.csv`);
if (existsSync(flagsFile)) {
  const users = readCsv(SUSPICIOUS_FLAGS);
  const flags = Object.keys(users[0] ?? {}).filter((k) => k.startsWith('red_flag_'));
  data.red_flag_summary = flags.map((flag) => {
    const hit = users.filter((u) => u[flag] === true);
    const fraud = hit.filter((u) => u.is_fraud === true).length;
    return {
      flag,
      users_flagged: hit.length,
      fraud_among_flagged: fraud,
      precision_pct: hit.length ? Math.round((fraud / hit.length) * 1000) / 10 : null,
    };
  });
  manifest['red_flag_summary (derived)'] = data.red_flag_summary.length;
}

// The same datasets without fraud-flagged users (analysis run with EXCLUDE_FRAUD=1, spec 2026-05-non-fraud-view).
// Fraud outputs (script 05) are not in that folder; fraud fields of headline_numbers are dropped so the
// app keeps showing them for all users.
const nonFraudDir = join(outputs, 'non_fraud');
const NON_FRAUD_SKIP = new Set(['fraud_behavior_comparison', 'fraud_by_age', 'fraud_by_country', 'fraud_by_tier', 'hourly_fraud', 'device_fraud', 'ltv_by_fraud', 'fraud_impact']);
if (existsSync(join(nonFraudDir, 'headline_numbers.json'))) {
  const nf = {};
  for (const n of REQUIRED_CSV) {
    if (NON_FRAUD_SKIP.has(n) || !existsSync(join(nonFraudDir, `${n}.csv`))) continue;
    nf[n] = readCsv(n, nonFraudDir).map((row) => {
      for (const c of USER_ID_COLUMNS) delete row[c];
      return row;
    });
  }
  for (const n of REQUIRED_JSON) {
    if (NON_FRAUD_SKIP.has(n) || !existsSync(join(nonFraudDir, `${n}.json`))) continue;
    nf[n] = JSON.parse(readFileSync(join(nonFraudDir, `${n}.json`), 'utf8'));
  }
  for (const k of Object.keys(nf.headline_numbers)) if (k.startsWith('fraud_')) delete nf.headline_numbers[k];
  if (nf.tier_by_country) {
    nf.tier_by_country = nf.tier_by_country.map((r) => {
      const { '': name, ...rest } = r;
      return { country_name: name, country_code: nameToCode.get(name) ?? null, ...rest };
    });
  }
  data.non_fraud = nf;
  manifest['non_fraud (datasets)'] = Object.keys(nf).length;
}

// Filter cubes (ADR 0005): counts and sums by user segment, stored as columns to keep the file small.
const cubesFile = join(outputs, 'cubes.json');
if (existsSync(cubesFile)) {
  const raw = JSON.parse(readFileSync(cubesFile, 'utf8'));
  const cubes = { _meta: raw._meta };
  for (const [name, rows] of Object.entries(raw)) {
    if (name === '_meta' || !Array.isArray(rows) || rows.length === 0) continue;
    const cols = Object.keys(rows[0]);
    if (cols.some((c) => USER_ID_COLUMNS.includes(c))) throw new Error(`cube ${name} has a user ID column`);
    cubes[name] = { cols, rows: rows.map((r) => cols.map((c) => r[c])) };
  }
  data.cubes = cubes;
  manifest['cubes'] = Object.keys(cubes).length - 1;
}

data._narratives = parseFindings(readFileSync(findingsPath, 'utf8'));
data._manifest = manifest;

mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, JSON.stringify(data));
const kb = Math.round(readFileSync(target).length / 1024);
console.log(`build-data: ${Object.keys(manifest).length} datasets, ${kb} KB -> src/generated/data.json`);
