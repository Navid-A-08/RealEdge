import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { evaluate } from '../lib/realedge-math.js';
import { verdictOf, pct } from '../lib/verdict.js';
import { useTween } from '../lib/useTween.js';

// A live example under the hero buttons: the same backtest, judged after 1, 10 and 100 tries.
const TRIES = [1, 10, 100];
const RESULTS = TRIES.map(n => evaluate({ sharpeAnnual: 1.8, years: 2, periodsPerYear: 252, trials: n, skew: 0, kurt: 3 }).probReal);

export default function HeroExample() {
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const [i, setI] = useState(reduce ? 2 : 0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (reduce || !visible) return undefined;
    const id = setInterval(() => setI(k => (k + 1) % TRIES.length), 3200);
    return () => clearInterval(id);
  }, [reduce, visible]);

  const p = useTween(RESULTS[i], 700);
  const v = verdictOf(p);
  const n = TRIES[i];

  return (
    <p ref={ref} className="hero-ex" style={{ '--vtext': `var(${v.text})` }} aria-live="off">
      <span className="hx-lab">Example: a Sharpe ratio of 1.80 over two years, {n === 1 ? 'the only strategy tried' : `the best of ${n} tries`}.</span>
      <span className="hx-out"><b>{pct(p)}</b> chance it's real: {v.label.toLowerCase()}.</span>
    </p>
  );
}
