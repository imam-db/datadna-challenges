/** One DataDNA challenge, as shown in the gallery (docs/specs/gallery.md). */
export interface Entry {
  /** URL slug and stable id, e.g. '2026-12-wealdmere'. */
  id: string;
  program: 'datadna';
  /** Month of the challenge, not of when the work was done: 'YYYY-MM'. */
  month: string;
  /** The company from the brief: fictional, or real when `data` is. */
  company: string;
  /** e.g. 'People analytics'. */
  topic: string;
  /** The business question, one sentence, at most 140 characters. */
  question: string;
  /** The main finding, one sentence, at most 160 characters. Its numbers must be visible in the image. */
  finding: string;
  tools: string[];
  /**
   * 'entry': submitted before the deadline, with a public post or DataDNA entry.
   * 'practice': done after the deadline; never shows a score.
   */
  kind: 'entry' | 'practice';
  /** Real data only: who recorded it, e.g. 'City of Long Beach Animal Care Services'. */
  source?: string;
  /** Whether the numbers describe the real world (ADR 0011). */
  data: 'synthetic' | 'real';
  /** The whole first tab, on the entry page. */
  image: EntryImage;
  /** One chart, 4:3, on the gallery card (docs/specs/card-images.md). */
  card: EntryImage;
  links: EntryLinks;
  /** DataDNA AI score, 1–5 per dimension. Only allowed when links.datadna is set. */
  score?: { storytelling: number; design: number; technical: number; insights: number };
}

export interface EntryImage {
  /** Under /entries/, e.g. '/entries/2026-12-wealdmere.webp'. */
  src: string;
  /** Must say whether the data is synthetic or real, as `data` does. */
  alt: string;
  width: number;
  height: number;
}

export interface EntryLinks {
  /** The challenge page on datadna.onyxdata.co.uk. Required. */
  challenge: string;
  /** The LinkedIn post where the image was published. */
  post?: string;
  /** The entry on the DataDNA portfolio. */
  datadna?: string;
  /** A report that opens in the browser (Power BI publish-to-web, Tableau Public, …). */
  report?: string;
  /** The interactive dashboard built into this site: exactly '/<id>/dashboard/' (ADR 0004). */
  dashboard?: string;
}
