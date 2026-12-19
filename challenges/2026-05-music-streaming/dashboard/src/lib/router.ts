/** Tab identifiers and the pure part of hash routing. */

export const TAB_IDS = ['executive', 'revenue', 'listening', 'content', 'segments', 'opportunities', 'fraud'] as const;
export type TabId = (typeof TAB_IDS)[number];

export const TAB_LABELS: Record<TabId, string> = {
  executive: 'Executive Overview',
  revenue: 'Revenue & Subscriptions',
  listening: 'Listening Behaviour',
  content: 'Content & Catalogue',
  segments: 'User Segments',
  opportunities: 'Opportunities',
  fraud: 'Fraud & Risk',
};

export function isTabId(value: string): value is TabId {
  return (TAB_IDS as readonly string[]).includes(value);
}

/** "#revenue" -> "revenue"; empty or unknown hashes fall back to "executive". */
export function tabFromHash(hash: string): TabId {
  const id = hash.replace(/^#/, '').toLowerCase();
  return isTabId(id) ? id : 'executive';
}

export function hashForTab(tab: TabId): string {
  return `#${tab}`;
}
