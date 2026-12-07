// Simulates the selection trap: many strategies with no edge at all,
// pick the one with the best backtest, then watch it trade "live".
// Seeded, so every visitor sees the same run.

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rand) {
  let u = 0;
  while (u === 0) u = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}

function sharpe(returns, from, to) {
  let sum = 0;
  let sq = 0;
  const n = to - from;
  for (let i = from; i < to; i++) {
    sum += returns[i];
    sq += returns[i] * returns[i];
  }
  const mean = sum / n;
  const sd = Math.sqrt(Math.max(sq / n - mean * mean, 1e-12));
  return (mean / sd) * Math.sqrt(252);
}

export function simulateSelection({ strategies = 100, backtestDays = 504, liveDays = 252, dailyVol = 0.01, seed = 7 } = {}) {
  const rand = mulberry32(seed);
  const total = backtestDays + liveDays;
  let best = null;
  let bestSharpe = -Infinity;
  for (let s = 0; s < strategies; s++) {
    const r = new Float64Array(total);
    for (let i = 0; i < total; i++) r[i] = gaussian(rand) * dailyVol;
    const sr = sharpe(r, 0, backtestDays);
    if (sr > bestSharpe) {
      bestSharpe = sr;
      best = r;
    }
  }
  const equity = new Array(total + 1);
  equity[0] = 100;
  for (let i = 0; i < total; i++) equity[i + 1] = equity[i] * (1 + best[i]);
  return {
    equity,
    backtestDays,
    liveDays,
    strategies,
    backtestSharpe: bestSharpe,
    liveSharpe: sharpe(best, backtestDays, total)
  };
}
