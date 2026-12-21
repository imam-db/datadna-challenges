export interface NumberedItem { raw: string; title: string; body: string }
export interface SectionNarrative { title: string; headline: string; summary: string }
export interface Narratives {
  meta: Record<string, string>;
  sections: Partial<Record<'executive' | 'revenue' | 'listening' | 'content' | 'segments' | 'opportunities' | 'fraud', SectionNarrative>>;
  top_3_findings: NumberedItem[];
  top_3_recommendations: NumberedItem[];
  /** One line per top finding and recommendation; empty when findings.md has no "In short" sections. */
  short_findings: NumberedItem[];
  short_recommendations: NumberedItem[];
  headline_table: { metric: string; value: string }[];
}
export function parseFindings(md: string): Narratives;
export function cleanTitle(s: string): string;
export function stripMarkdown(s: string): string;
export function firstSentences(text: string, n?: number): string;
