import * as fc from 'fast-check';
import { buildScorecard, classifyContent, classifyEngagement, classifyFraudRisk, classifyGrowth, classifyRetention, meanRetention90, mrrGrowthYoY } from './health';
import { FIXTURE } from '../test-fixtures';

describe('classifyFraudRisk (percent of users)', () => {
  it.each([
    [50.2, 'red'], [25.01, 'red'], [25, 'amber'], [10, 'amber'], [17, 'amber'], [9.99, 'green'], [0, 'green'],
  ])('%s%% -> %s', (pct, status) => expect(classifyFraudRisk(pct)).toBe(status));

  it('property: red above 25, amber from 10 to 25, green below 10', () => {
    fc.assert(fc.property(fc.double({ min: 0, max: 100, noNaN: true }), (p) => {
      const s = classifyFraudRisk(p);
      if (p > 25) expect(s).toBe('red');
      else if (p >= 10) expect(s).toBe('amber');
      else expect(s).toBe('green');
    }));
  });

  it('is unknown for non-finite input', () => {
    expect(classifyFraudRisk(NaN)).toBe('unknown');
    expect(classifyFraudRisk(Infinity)).toBe('unknown');
  });
});

describe('classifyRetention (90-day, percent)', () => {
  it.each([[100, 'green'], [85, 'green'], [84.99, 'amber'], [70, 'amber'], [69.99, 'red'], [0, 'red']])('%s%% -> %s', (pct, status) =>
    expect(classifyRetention(pct)).toBe(status));

  it('property: green at 85 and above, amber from 70, red below', () => {
    fc.assert(fc.property(fc.double({ min: 0, max: 100, noNaN: true }), (p) => {
      const s = classifyRetention(p);
      if (p >= 85) expect(s).toBe('green');
      else if (p >= 70) expect(s).toBe('amber');
      else expect(s).toBe('red');
    }));
  });

  it('is unknown for NaN', () => expect(classifyRetention(NaN)).toBe('unknown'));
});

describe('the other scorecard classifiers', () => {
  it('growth', () => {
    expect(classifyGrowth(48)).toBe('green');
    expect(classifyGrowth(5)).toBe('amber');
    expect(classifyGrowth(-1)).toBe('red');
  });
  it('engagement (skip rate)', () => {
    expect(classifyEngagement(12.9)).toBe('green');
    expect(classifyEngagement(20)).toBe('amber');
    expect(classifyEngagement(30)).toBe('red');
  });
  it('content (discovery rate)', () => {
    expect(classifyContent(12)).toBe('green');
    expect(classifyContent(7.8)).toBe('amber');
    expect(classifyContent(3)).toBe('red');
  });
});

describe('scorecard inputs', () => {
  it('meanRetention90 ignores cohorts without a value', () => {
    expect(meanRetention90([{ retention_90d: 80 }, { retention_90d: null }, { retention_90d: 90 }] as never)).toBe(85);
    expect(meanRetention90([])).toBeNaN();
    expect(meanRetention90(undefined)).toBeNaN();
  });
  it('mrrGrowthYoY compares the last month with twelve months earlier', () => {
    const rows = Array.from({ length: 13 }, (_, i) => ({ cumulative_mrr: 100 + i * 10 }));
    expect(mrrGrowthYoY(rows)).toBeCloseTo(120, 5); // 100 -> 220
    expect(mrrGrowthYoY(rows.slice(0, 5))).toBeNaN();
  });
  it('buildScorecard returns five entries in order with fraud red', () => {
    const card = buildScorecard(FIXTURE);
    expect(card.every((c) => c.thresholds.startsWith('Healthy'))).toBe(true);
    expect(card.map((c) => c.key)).toEqual(['growth', 'retention', 'engagement', 'content', 'fraud']);
    expect(card.find((c) => c.key === 'fraud')!.status).toBe('red');
    expect(card.find((c) => c.key === 'retention')!.status).toBe('green'); // mean of 90 and 80 is 85
  });
  it('buildScorecard degrades to unknown without data', () => {
    expect(buildScorecard({}).every((c) => c.status === 'unknown')).toBe(true);
  });
});
