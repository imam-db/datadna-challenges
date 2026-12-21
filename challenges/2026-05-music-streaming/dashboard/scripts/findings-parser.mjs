// Turns analysis/findings.md into narrative blocks. Pure: text in, object out.

const SECTION_KEYS = [
  ['executive', /executive summary/i],
  ['revenue', /revenue/i],
  ['listening', /customer behaviou?r/i],
  ['content', /content/i],
  ['segments', /segmentation/i],
  ['opportunities', /opportunit/i],
  ['fraud', /fraud/i],
];

/** Removes leading emoji / symbols from a heading. */
export function cleanTitle(s) {
  return s.replace(/^[^A-Za-z0-9<]+/, '').trim();
}

/** Strips inline markdown (bold, italics, code) to plain text. */
export function stripMarkdown(s) {
  return s.replace(/\*\*(.+?)\*\*/g, '$1').replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim();
}

/** First `n` sentences of a text. */
export function firstSentences(text, n = 2) {
  const parts = text.split(/(?<=[.!?])\s+(?=[A-Z*$"'0-9])/);
  return parts.slice(0, n).join(' ');
}

function numberedItems(lines) {
  const items = [];
  for (const line of lines) {
    const m = line.match(/^\s*\d+\.\s+(.*)$/);
    if (m) items.push(m[1].trim());
    else if (items.length && line.trim() && !/^#/.test(line) && !/^-{3,}$/.test(line.trim())) items[items.length - 1] += ' ' + line.trim();
  }
  return items.map((raw) => {
    const t = raw.match(/^\*\*(.+?)\*\*\s*(.*)$/);
    return { raw, title: t ? stripMarkdown(t[1]) : stripMarkdown(raw), body: t ? t[2].trim() : '' };
  });
}

/**
 * @param {string} md contents of findings.md
 */
export function parseFindings(md) {
  const lines = md.replace(/\r/g, '').split('\n');
  const meta = {};
  for (const l of lines) {
    const m = l.match(/^\*\*(Period|Scope|Data):\*\*\s*(.+)$/);
    if (m) meta[m[1].toLowerCase()] = m[2].trim();
  }

  // Split into "## " sections, then "### " subsections.
  const sections = [];
  let cur = null;
  let sub = null;
  for (const l of lines) {
    const h2 = l.match(/^##\s+(.*)$/);
    const h3 = l.match(/^###\s+(.*)$/);
    if (h2) {
      cur = { title: cleanTitle(h2[1]), subs: [], lines: [] };
      sub = null;
      sections.push(cur);
    } else if (h3 && cur) {
      sub = { title: cleanTitle(h3[1]), lines: [] };
      cur.subs.push(sub);
    } else if (cur) {
      (sub ?? cur).lines.push(l);
    }
  }

  const findSub = (title) => sections.flatMap((s) => s.subs).find((s) => title.test(s.title));
  const top_3_findings = numberedItems(findSub(/top 3 findings/i)?.lines ?? []);
  const top_3_recommendations = numberedItems(findSub(/top 3 recommendations/i)?.lines ?? []);
  // One line per top finding and recommendation, for the Executive tab (spec 2026-12-headlines-summary-contrast).
  const short_findings = numberedItems(findSub(/^in short$/i)?.lines ?? []);
  const short_recommendations = numberedItems(findSub(/^recommendations in short$/i)?.lines ?? []);

  const headline_table = [];
  for (const l of findSub(/headline numbers/i)?.lines ?? []) {
    const m = l.match(/^\|\s*(.+?)\s*\|\s*(.+?)\s*\|$/);
    if (m && !/^-+$/.test(m[1]) && !/^metric$/i.test(m[1])) {
      headline_table.push({ metric: stripMarkdown(m[1]), value: stripMarkdown(m[2]) });
    }
  }

  const out = {};
  for (const [key, re] of SECTION_KEYS) {
    const sec = sections.find((s) => re.test(s.title) && !out[key]);
    if (!sec) continue;
    // Lead: the first bullet or paragraph, in the first subsection that has one.
    const blocks = [{ lines: sec.lines }, ...sec.subs];
    let lead = '';
    for (const b of blocks) {
      const l = b.lines.find((x) => x.trim() && !/^\s*(\||---|\d+\.)/.test(x));
      if (l) {
        lead = stripMarkdown(l.replace(/^\s*[-*]\s+/, ''));
        break;
      }
    }
    if (key === 'executive' && top_3_findings[0]) lead = stripMarkdown(top_3_findings[0].raw);
    out[key] = { title: sec.title, headline: sec.title, summary: firstSentences(lead, 2) };
  }

  return { meta, sections: out, top_3_findings, top_3_recommendations, short_findings, short_recommendations, headline_table };
}
