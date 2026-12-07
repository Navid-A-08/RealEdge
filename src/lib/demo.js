// The live demo inside the orbit cards: one fixed backtest (Sharpe 1.80, two years
// of daily data) re-checked with the real formula as the number of strategies tried climbs.
import { evaluate } from './realedge-math.js';
import { simulateSelection } from './simulate.js';

export const DEMO = { sr: 1.8, years: 2, ppy: 252 };
export const STEPS = [1, 2, 5, 10, 20, 50, 100, 200];
export const MAX_N = 200;

const run = (n, kurt = 3) =>
  evaluate({ sharpeAnnual: DEMO.sr, years: DEMO.years, periodsPerYear: DEMO.ppy, trials: n, skew: 0, kurt });

export const STEP_RESULTS = STEPS.map(n => {
  const r = run(n);
  return { n, chance: r.probReal, lucky: r.luckyBestAnnual, need: r.minYears, chanceFat: run(n, 6).probReal };
});

// Chance with kurtosis k at step i, for the fat-tails card.
export const chanceAtKurt = (n, k) => run(n, k).probReal;

// Yearly Sharpe ratios of 200 strategies with no edge over two years: normal with
// a standard deviation of sqrt(252 / 504). Seeded, so the dots are the same every time.
function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(11);
const gauss = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
const SD = Math.sqrt(DEMO.ppy / (DEMO.years * DEMO.ppy));
export const NOISE = Array.from({ length: MAX_N }, () => ({ sr: gauss() * SD, jitter: rand() }));

// The trap simulation's winner, thinned to about 70 points, for the small charts.
const sim = simulateSelection({ seed: 3 });
const step = Math.ceil(sim.equity.length / 70);
export const TRAP = {
  points: sim.equity.filter((_, i) => i % step === 0 || i === sim.equity.length - 1),
  split: Math.round(sim.backtestDays / step),
  backtestSharpe: sim.backtestSharpe,
  liveSharpe: sim.liveSharpe
};
