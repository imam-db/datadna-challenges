import type { Entry } from '../types';

export const QUESTION_MAX = 140;
export const FINDING_MAX = 160;

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** Newest first; ties keep the id order so the result is stable. */
export function sortEntries(list: readonly Entry[]): Entry[] {
  return [...list].sort((a, b) => b.month.localeCompare(a.month) || a.id.localeCompare(b.id));
}

export function findEntry(list: readonly Entry[], id: string): Entry | undefined {
  return list.find((e) => e.id === id);
}

/** '2026-12' → 'December 2026'. */
export function formatMonth(month: string): string {
  const [year, m] = month.split('-');
  return `${MONTH_NAMES[Number(m) - 1]} ${year}`;
}

/** Content rules from docs/specs/gallery.md. Returns one message per broken rule; empty means valid. */
export function validateEntry(e: Entry): string[] {
  const errors: string[] = [];
  if (!ID.test(e.id)) errors.push('id must be lowercase words joined by hyphens');
  if (!MONTH.test(e.month)) errors.push('month must be YYYY-MM');
  if (!e.id.startsWith(`${e.month}-`)) errors.push('id must start with the month');
  if (!e.company.trim()) errors.push('company is empty');
  if (!e.topic.trim()) errors.push('topic is empty');
  if (!e.question.trim() || e.question.length > QUESTION_MAX) errors.push(`question must be 1–${QUESTION_MAX} characters`);
  if (!e.finding.trim() || e.finding.length > FINDING_MAX) errors.push(`finding must be 1–${FINDING_MAX} characters`);
  if ((e.data === 'real') !== Boolean(e.source?.trim())) errors.push('source is for real data, and real data needs one');
  if (e.tools.length === 0) errors.push('tools is empty');
  for (const [name, image] of [['image', e.image], ['card', e.card]] as const) {
    if (!image.src.startsWith('/entries/')) errors.push(`${name}.src must be under /entries/`);
    const other = e.data === 'real' ? 'synthetic' : 'real';
    if (!new RegExp(`\\b${e.data}\\b`, 'i').test(image.alt) || new RegExp(`\\b${other} (data|records)`, 'i').test(image.alt)) errors.push(`${name}.alt must say the data is ${e.data}`);
    if (!(image.width > 0 && image.height > 0)) errors.push(`${name} size must be positive`);
  }
  if (!e.links.challenge.startsWith('https://datadna.onyxdata.co.uk/')) errors.push('links.challenge must be the DataDNA challenge page');
  if (e.kind === 'entry' && !e.links.post && !e.links.datadna) errors.push('an entry needs links.post or links.datadna');
  if (e.links.dashboard !== undefined && e.links.dashboard !== `/${e.id}/dashboard/`) errors.push('links.dashboard must be /<id>/dashboard/');
  if (e.score && (e.kind !== 'entry' || !e.links.datadna)) errors.push('a score needs kind "entry" and links.datadna');
  if (e.score && Object.values(e.score).some((s) => !Number.isInteger(s) || s < 1 || s > 5)) errors.push('scores must be whole numbers 1–5');
  return errors;
}
