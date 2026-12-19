import { cleanTitle, firstSentences, parseFindings, stripMarkdown } from '../../scripts/findings-parser.mjs';

const MD = `# Report

**Period:** 2021 → 2024
**Scope:** 961 users

---

## 🎯 Executive Summary

### Headline Numbers

| Metric | Value |
|---|---|
| Current MRR | **$8,139 / month** |
| Overall Skip Rate | **12.9%** |

### Top 3 Findings

1. **Half the platform is bots.** 50.2% of users are flagged. Second sentence. Third sentence.
2. **Premium is the engine.** It has
   a wrapped second line.
3. **Pre-churn is detectable.** Duration drops.

### Top 3 Recommendations

1. **Ship fraud remediation.** Scope the bot base.
2. **Launch win-back.** Email.
3. **Invest in markets.** Spend.

---

## 📈 Revenue & Business Health

### MRR Trajectory

- **Cumulative MRR grew $45 → $8,144** over 48 months. Second.
- Other bullet.

## 🚨 Fraud, Risk & Data Quality

### Fraud Population

- **482 fraud-flagged users (50.2%)** — extraordinarily high.

## 📋 Next Steps

1. Not a finding.
`;

describe('parseFindings', () => {
  const out = parseFindings(MD);

  it('reads the report metadata', () => {
    expect(out.meta.period).toBe('2021 → 2024');
    expect(out.meta.scope).toBe('961 users');
  });

  it('extracts exactly three findings and three recommendations, with bold titles split from bodies', () => {
    expect(out.top_3_findings).toHaveLength(3);
    expect(out.top_3_recommendations).toHaveLength(3);
    expect(out.top_3_findings[0].title).toBe('Half the platform is bots.');
    expect(out.top_3_findings[0].body).toMatch(/^50\.2% of users/);
    expect(out.top_3_recommendations[2].title).toBe('Invest in markets.');
  });

  it('joins wrapped lines and drops horizontal rules', () => {
    expect(out.top_3_findings[1].raw).toBe('**Premium is the engine.** It has a wrapped second line.');
    expect(out.top_3_recommendations[2].raw).not.toContain('---');
  });

  it('keeps the original markdown in raw so the UI can bold it', () => {
    expect(out.top_3_findings[0].raw.startsWith('**Half the platform is bots.**')).toBe(true);
  });

  it('reads the headline table', () => {
    expect(out.headline_table).toEqual([
      { metric: 'Current MRR', value: '$8,139 / month' },
      { metric: 'Overall Skip Rate', value: '12.9%' },
    ]);
  });

  it('maps sections to tabs, strips emoji and takes a two-sentence lead', () => {
    expect(out.sections.executive?.title).toBe('Executive Summary');
    expect(out.sections.executive?.summary).toBe('Half the platform is bots. 50.2% of users are flagged.');
    expect(out.sections.revenue?.title).toBe('Revenue & Business Health');
    expect(out.sections.revenue?.summary).toBe('Cumulative MRR grew $45 → $8,144 over 48 months. Second.');
    expect(out.sections.fraud?.summary).toContain('482 fraud-flagged users');
  });

  it('leaves out tabs and sections that are not in the report', () => {
    expect(out.sections.listening).toBeUndefined();
    expect(Object.keys(out.sections)).not.toContain('next');
  });

  it('handles empty input without throwing', () => {
    const empty = parseFindings('');
    expect(empty.top_3_findings).toEqual([]);
    expect(empty.sections).toEqual({});
  });

  it('copes with CRLF line endings', () => {
    expect(parseFindings(MD.replace(/\n/g, '\r\n')).top_3_findings).toHaveLength(3);
  });
});

describe('text helpers', () => {
  it('cleanTitle removes leading symbols', () => expect(cleanTitle('🎵 Content & Catalogue')).toBe('Content & Catalogue'));
  it('stripMarkdown removes bold and collapses spaces', () => expect(stripMarkdown('**a**  b `c`')).toBe('a b c'));
  it('firstSentences keeps the first n', () => expect(firstSentences('One. Two. Three.', 2)).toBe('One. Two.'));
});
