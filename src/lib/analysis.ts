import type { MarketKey } from './sports'

export interface OddsOutcome {
  bookmaker: string;
  price: number;
  point?: number;
  name: string;
}

export interface AnalysisResult {
  signal: "green" | "yellow" | "red";
  confidence: number;
  reasons: string[];
  bookmakerCount: number;
  outcomeData: Record<string, OddsOutcome[]>;
}

export interface RawEvent {
  id: string;
  sport_key: string;
  sport_title: string;
  commence_time: string;
  home_team: string;
  away_team: string;
  bookmakers: Array<{
    title: string;
    markets: Array<{
      key: string;
      outcomes: Array<{ name: string; price: number; point?: number }>;
    }>;
  }>;
}

export interface SignalEvent extends RawEvent {
  _market: MarketKey;
  _league: string;
  analysis: AnalysisResult;
}

export function analyzeOdds(event: RawEvent, market: MarketKey): AnalysisResult {
  const signals: string[] = [];
  const bks = event.bookmakers || [];
  if (bks.length < 2) return { signal: "red", reasons: ["Insufficient bookmaker data"], confidence: 0, bookmakerCount: bks.length, outcomeData: {} };

  const outcomes: Record<string, OddsOutcome[]> = {};
  bks.forEach(bk => {
    const mk = bk.markets?.find(m => m.key === market);
    if (!mk) return;
    mk.outcomes.forEach(o => {
      const k = o.name + (o.point !== undefined ? `_${o.point}` : "");
      if (!outcomes[k]) outcomes[k] = [];
      outcomes[k].push({ bookmaker: bk.title, price: o.price, point: o.point, name: o.name });
    });
  });

  const keys = Object.keys(outcomes);
  if (!keys.length) return { signal: "red", reasons: ["No market data"], confidence: 0, bookmakerCount: bks.length, outcomeData: {} };

  let score = 0;

  keys.forEach(k => {
    const prices = outcomes[k].map(o => o.price);
    const min = Math.min(...prices), max = Math.max(...prices), spread = max - min;

    if (market === "h2h") {
      const avg = prices.reduce((a, b) => a + b, 0) / prices.length;
      const pct = spread / Math.abs(avg);
      if (pct > 0.15) { signals.push(`Line discrepancy on ${outcomes[k][0].name}: ${min} to ${max}`); score += pct * 30; }
    } else if (market === "spreads") {
      const pts = Array.from(new Set(outcomes[k].map(o => o.point).filter((p): p is number => p !== undefined)));
      if (pts.length > 1) { signals.push(`Spread disagreement on ${outcomes[k][0].name}: ${pts.join(" vs ")}`); score += 25; }
      if (spread > 15) { signals.push(`Price gap on ${outcomes[k][0].name} spread: ${min} to ${max}`); score += 20; }
    } else if (market === "totals") {
      const pts = Array.from(new Set(outcomes[k].map(o => o.point).filter((p): p is number => p !== undefined)));
      if (pts.length > 1) { const s = pts.sort((a, b) => a - b); signals.push(`Total line varies: ${s.join(", ")}`); score += (s[s.length - 1] - s[0]) * 8; }
      if (spread > 12) { signals.push(`Price gap on ${outcomes[k][0].name}: ${min} to ${max}`); score += 15; }
    }
  });

  if (market === "h2h") {
    bks.forEach(bk => {
      const mk = bk.markets?.find(m => m.key === market);
      if (!mk) return;
      let ti = 0;
      mk.outcomes.forEach(o => { ti += o.price > 0 ? 100 / (o.price + 100) : Math.abs(o.price) / (Math.abs(o.price) + 100); });
      if (ti < 1.03) { signals.push(`Low vig at ${bk.title} (${(ti * 100).toFixed(1)}%)`); score += 10; }
    });
  }

  keys.forEach(k => {
    const prices = outcomes[k].map(o => o.price).sort((a, b) => a - b);
    if (prices.length >= 3) {
      const median = prices[Math.floor(prices.length / 2)];
      outcomes[k].forEach(o => {
        if (Math.abs(o.price - median) / Math.abs(median) > 0.2) {
          signals.push(`Outlier at ${o.bookmaker}: ${o.name} @ ${o.price > 0 ? "+" : ""}${o.price}`);
          score += 15;
        }
      });
    }
  });

  const confidence = Math.min(100, Math.round(score));
  const signal = confidence >= 40 ? "green" : confidence >= 20 ? "yellow" : "red";
  return { signal, reasons: signals.length ? signals : ["Lines are tight — no edge detected"], confidence, bookmakerCount: bks.length, outcomeData: outcomes };
}
