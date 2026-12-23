// Shape of src/generated/data.json, written by analysis/scripts/04_dashboard_data.py. Shares are in percent.

/** A 95% confidence interval, low to high. */
export type CI = [number, number];
export interface Item { title: string; text: string }
/** k of n animals, as a percentage. */
export interface Share { n: number; k: number; pct: number; ci: CI }
export type YearShare = Share & { year: number };
export interface YearRate { year: number; pct: number; ci: CI }
export interface Stay { n: number; median: number; mean: number; top10_share: number; over60: number; over60_pct: number; over60_days: number }

export interface DashboardData {
  meta: { period: string; footer: string };
  short: Item[]; findings: Item[]; recommendations_short: Item[]; recommendations: Item[]; method: Item[]; caveats: Item[];
  cats: {
    cats: YearShare[]; dogs: YearShare[]; all: YearShare[];
    /** Under 8 weeks old on arrival. `underage`: put down for being under age or weight. */
    kittens: (YearShare & { underage: number; euthanised: number })[];
    before: Share; after: Share;
    months: (Share & { month: number })[];
    season: Record<'spring' | 'late' | 'winter', Share>;
    weeks: { week: number; spring: Share; late: Share }[];
    season_year: { year: number; spring: Share; late: Share }[];
    gain: { per_year: number; ci: CI; late_kittens_per_year: number };
    adults: { raw: YearShare[]; adjusted: YearRate[]; sick: YearShare[]; condition: { condition: string; early: Share; recent: Share }[] };
    deaths: { total: number; groups: Record<string, number>; sick_adults: number };
  };
  dogs: {
    /** Stray dogs back with their owner, as recorded and with the same mix of dogs every year. */
    raw: YearShare[]; adjusted: YearRate[]; live: YearShare[];
    ways: Record<'home' | 'adopted' | 'transfer' | 'rescue', YearShare[]>;
    fall: { raw: number; raw_ci: CI; same_mix: number; same_mix_ci: CI };
    early: Share; recent: Share;
    speed: { within_1: number; within_3: number; mean: number; median: number; other_mean: number; other_median: number };
    behaviour: { year: number; behaviour: number; n: number }[];
  };
  space: {
    arrivals: { month: number; cat: number; dog: number; kittens: number }[];
    care: { month: string; cat: number; dog: number }[];
    in_care: Record<string, number>;
    stay: Record<'cat' | 'dog', Stay>;
  };
  city: { year: number; city: number; file: number }[];
}
