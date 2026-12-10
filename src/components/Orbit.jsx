import { memo, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { motion, useAnimationFrame, useMotionValue, useScroll, useSpring, useTime, useTransform, useReducedMotion } from 'motion/react';
import { W, H, fitRing, cardFrame, centreFrame, logoFade, DRIFT_FADE, clamp01, ease } from '../lib/orbit-geometry.js';
import { DEMO, STEPS, STEP_RESULTS, MAX_N, NOISE, TRAP, chanceAtKurt } from '../lib/demo.js';
import { verdictOf, pct, fmt } from '../lib/verdict.js';
import Reveal from './Reveal.jsx';

// A pinned, scroll-driven scene in the spirit of animate-ui.com.
//   entering       the cards spiral out of the centre onto a ring, around the live answer
//   0.00 to 0.72   the ring turns with the scroll, and keeps turning on its own when you stop;
//                  the scroll part eases on to a whole turn and the idle turn slows to a stop
//   0.72 to 0.96   the cards gather into a small grid, then the grid grows to full size,
//                  and the chance card takes the live answer's place in the middle
// Every position comes from lib/orbit-geometry.js, which is tested to keep the cards apart.
//
// Inside the cards runs a live demo: one backtest (Sharpe 1.80, two years, daily) checked
// with the real formula as the number of strategies tried climbs from 1 to 200.

const ORDER = ['backtest', 'tries', 'lucky', 'bar', 'verdict', 'years', 'tails', 'trap']; // clockwise from top left
const DRIFT_SPEED = (Math.PI * 2) / 45; // one idle turn every 45 seconds
const HOLD = 2300;
const TITLE_GAP = 28; // clear space between the caption and the ring
const MOVE = 850;

const lerp = (a, b, t) => a + (b - a) * t;
const signed = x => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(2)}`;

// The demo's numbers live in a small store outside React. Only the card contents
// subscribe to it, so a changing number redraws its card and nothing else
// (not the positioned cards).
function valuesAt(k, t) {
  const prev = STEP_RESULTS[(k - 1 + STEPS.length) % STEPS.length];
  const cur = STEP_RESULTS[k];
  const e = 1 - (1 - t) ** 3;
  const logN = lerp(Math.log10(prev.n), Math.log10(cur.n), e);
  return {
    n: Math.round(10 ** logN),
    target: cur.n,
    chance: lerp(prev.chance, cur.chance, e),
    lucky: lerp(prev.lucky, cur.lucky, e),
    need: lerp(prev.need, cur.need, e)
  };
}
const store = {
  value: valuesAt(STEPS.indexOf(100), 1),
  listeners: new Set(),
  set(v) { this.value = v; this.listeners.forEach(l => l()); },
  subscribe(l) { store.listeners.add(l); return () => store.listeners.delete(l); },
  get() { return store.value; }
};
const useDemoValue = () => useSyncExternalStore(store.subscribe, store.get, store.get);

// Steps through the demo while the section is on screen, tweening between steps.
function useDemoRunner(active, reduce) {
  const k0 = useRef(STEPS.indexOf(100));
  useEffect(() => {
    if (!active || reduce) return undefined;
    let raf = 0;
    let k = k0.current;
    let started = performance.now();
    let moving = false;
    const tick = now => {
      const el = now - started;
      if (!moving && el > (k === STEPS.length - 1 ? HOLD * 1.5 : HOLD)) {
        k = (k + 1) % STEPS.length;
        k0.current = k;
        moving = true;
        started = now;
      } else if (moving) {
        const t = Math.min(1, el / MOVE);
        store.set(valuesAt(k, t));
        if (t === 1) { moving = false; started = now; }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, reduce]);
}

/* ---------- small charts ---------- */

const sparkPath = (pts, w, h, from = 0, to = pts.length - 1, lo = Math.min(...pts), hi = Math.max(...pts)) => {
  const sx = i => (i / (pts.length - 1)) * w;
  const sy = v => h - 2 - ((v - lo) / (hi - lo)) * (h - 4);
  let d = '';
  for (let i = from; i <= to; i++) d += `${i === from ? 'M' : 'L'}${sx(i).toFixed(1)} ${sy(pts[i]).toFixed(1)}`;
  return d;
};

// Density of a unit-variance distribution with kurtosis k (Student t; normal at k = 3).
function densityPath(k, w, h) {
  const nu = k <= 3.01 ? Infinity : 4 + 6 / (k - 3);
  const pts = [];
  for (let i = 0; i <= 48; i++) {
    const x = -4 + (8 * i) / 48;
    let y;
    if (!Number.isFinite(nu)) y = Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);
    else {
      const s = Math.sqrt((nu - 2) / nu); // scale for unit variance
      const z = x / s;
      const c = Math.exp(lgamma((nu + 1) / 2) - lgamma(nu / 2)) / Math.sqrt(nu * Math.PI);
      y = (c * (1 + z * z / nu) ** (-(nu + 1) / 2)) / s;
    }
    pts.push(`${i === 0 ? 'M' : 'L'}${((i / 48) * w).toFixed(1)} ${(h - 2 - y * (h - 6) / 0.62).toFixed(1)}`);
  }
  return pts.join('');
}
function lgamma(x) {
  const g = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let y = x;
  const t = x + 5.5 - (x + 0.5) * Math.log(x + 5.5);
  let s = 1.000000000190015;
  for (let j = 0; j < 6; j++) s += g[j] / ++y;
  return -t + Math.log(2.5066282746310005 * s / x);
}

/* ---------- card bodies ---------- */

function Backtest() {
  const end = TRAP.split;
  const pts = TRAP.points.slice(0, end + 1);
  return (
    <>
      <div className="ot"><span>Your backtest</span><span className="ov">{fmt(DEMO.sr, 2)}</span></div>
      <svg className="ospark" viewBox="0 0 260 52" preserveAspectRatio="none" aria-hidden="true">
        <path className="draw" pathLength="1" d={sparkPath(pts, 260, 52)} stroke="var(--text)" />
      </svg>
      <p className="os">Sharpe ratio over two years of daily data</p>
    </>
  );
}

const Dots = memo(function Dots({ n }) {
  return (
    <div className="odots" aria-hidden="true">
      {Array.from({ length: MAX_N }, (_, i) => <i key={i} data-on={i < n ? '' : undefined} />)}
    </div>
  );
});
function Tries({ d }) {
  return (
    <>
      <div className="ot"><span>Strategies tried</span><span className="ov gold">{d.n}</span></div>
      <Dots n={d.n} />
      <p className="os">Each dot is one strategy tested</p>
    </>
  );
}

const LO = -2.4;
const HI = 2.8;
const sx = v => ((Math.min(HI, Math.max(LO, v)) - LO) / (HI - LO)) * 260;
const NoiseDots = memo(function NoiseDots({ n }) {
  const shown = NOISE.slice(0, n);
  let best = 0;
  shown.forEach((s, i) => { if (s.sr > shown[best].sr) best = i; });
  return shown.map((s, i) => (
    <circle key={i} cx={sx(s.sr)} cy={6 + s.jitter * 24} r={i === best ? 3.6 : 1.8} fill={i === best ? 'var(--luck)' : 'var(--text-3)'} />
  ));
});
function Lucky({ d }) {
  const x = sx;
  return (
    <>
      <div className="ot"><span>Luck’s best Sharpe</span><span className="ov">{fmt(d.lucky, 2)}</span></div>
      <svg className="ostrip" viewBox="0 0 260 40" aria-hidden="true">
        <line x1="0" x2="260" y1="34" y2="34" stroke="var(--line)" />
        <NoiseDots n={d.n} />
        <line x1={x(d.lucky)} x2={x(d.lucky)} y1="0" y2="40" stroke="var(--luck)" strokeDasharray="2 3" />
        <line x1={x(DEMO.sr)} x2={x(DEMO.sr)} y1="0" y2="40" stroke="var(--text)" strokeWidth="2" />
      </svg>
      <p className="os">Expected best of {d.target === 1 ? '1 try' : `${d.target} tries`} with no edge</p>
    </>
  );
}

function Bar({ d }) {
  const max = 2.6;
  const x = v => `${(Math.min(max, Math.max(0, v)) / max) * 100}%`;
  const gap = DEMO.sr - d.lucky;
  const left = Math.min(DEMO.sr, d.lucky);
  const width = Math.abs(gap);
  return (
    <>
      <div className="ot"><span>Against the luck bar</span><span className="ov">{signed(gap)}</span></div>
      <div className="obar" aria-hidden="true">
        <span className="gapfill" style={{ left: x(left), width: x(width), background: gap >= 0 ? 'var(--skill)' : 'var(--luck)' }} />
        <span className="mk luck" style={{ left: x(d.lucky), '--tx': d.lucky < 0.45 ? '-8%' : d.lucky > 2.2 ? '-92%' : '-50%' }}><b>Luck bar</b></span>
        <span className="mk you" style={{ left: x(DEMO.sr) }}><b>Yours</b></span>
      </div>
      <p className="os">{gap >= 0 ? `Yours clears it by ${fmt(gap, 2)}` : `Luck alone beats yours by ${fmt(-gap, 2)}`}</p>
    </>
  );
}

const VERDICT_LINE = {
  'Likely skill': 'Luck is an unlikely explanation',
  "Can't tell": 'Clears the bar, not by enough',
  'Likely luck': 'Closer to a coin flip than to skill'
};
function Verdict({ d }) {
  const v = verdictOf(d.chance);
  return (
    <>
      <div className="ot"><span>Verdict</span></div>
      <p className="overdict" style={{ color: `var(${v.text})` }}>{v.label}</p>
      <div className="osteps" aria-hidden="true">
        {[['Likely luck', '--luck'], ["Can't tell", '--unsure'], ['Likely skill', '--skill']].map(([label, c]) => (
          <span key={label} style={{ '--c': `var(${c})` }} data-on={label === v.label ? '' : undefined} />
        ))}
      </div>
      <p className="os">{VERDICT_LINE[v.label]}</p>
    </>
  );
}

function Years({ d }) {
  const max = 3;
  const short = d.need > DEMO.years;
  return (
    <>
      <div className="ot"><span>Years of data you'd need</span><span className="ov">{fmt(d.need, 1)}</span></div>
      <div className="oyears" aria-hidden="true">
        <span className="need" style={{ width: `${(Math.min(max, d.need) / max) * 100}%`, background: short ? 'var(--luck)' : 'var(--skill)' }} />
        <span className="have" style={{ left: `${(DEMO.years / max) * 100}%` }} />
      </div>
      <p className="os">{short ? `More than the ${fmt(DEMO.years, 1)} you have` : `You have ${fmt(DEMO.years, 1)}, enough`}</p>
    </>
  );
}

function Tails({ n, reduce }) {
  const time = useTime();
  const nRef = useRef(n);
  nRef.current = n;
  const k = useTransform(time, ms => (reduce ? 6 : 3 + 3 * (0.5 - 0.5 * Math.cos((ms / 6000) * Math.PI * 2))));
  const path = useTransform(k, v => densityPath(v, 260, 46));
  const label = useTransform(k, v => `Kurtosis ${v.toFixed(1)}: chance ${pct(chanceAtKurt(nRef.current, v))}`);
  const normal = useMemo(() => densityPath(3, 260, 46), []);
  return (
    <>
      <div className="ot"><span>Fat tails</span></div>
      <svg className="ospark" viewBox="0 0 260 46" preserveAspectRatio="none" aria-hidden="true">
        <path d={normal} stroke="var(--text-3)" strokeDasharray="3 4" />
        <motion.path d={path} stroke="var(--text)" />
      </svg>
      <p className="os"><motion.span>{label}</motion.span></p>
    </>
  );
}

function Trap() {
  const pts = TRAP.points;
  const lo = Math.min(...pts);
  const hi = Math.max(...pts);
  return (
    <>
      <div className="ot"><span>Backtest, then live</span></div>
      <svg className="ospark" viewBox="0 0 260 52" preserveAspectRatio="none" aria-hidden="true">
        <line x1={(TRAP.split / (pts.length - 1)) * 260} x2={(TRAP.split / (pts.length - 1)) * 260} y1="0" y2="52" stroke="var(--line-strong)" strokeDasharray="2 3" />
        <path className="draw" pathLength="1" d={sparkPath(pts, 260, 52, 0, TRAP.split, lo, hi)} stroke="var(--skill)" />
        <path className="draw late" pathLength="1" d={sparkPath(pts, 260, 52, TRAP.split, pts.length - 1, lo, hi)} stroke="var(--luck)" />
      </svg>
      <p className="os">Sharpe {fmt(TRAP.backtestSharpe, 2)} in the backtest, {fmt(TRAP.liveSharpe, 2).replace('-', '−')} live</p>
    </>
  );
}

function Chance({ d }) {
  const v = verdictOf(d.chance);
  const R = 34;
  const C = Math.PI * R;
  return (
    <div className="ochance" style={{ '--vtext': `var(${v.text})`, '--vdot': `var(${v.dot})` }}>
      <div>
        <p className="ot"><span>Chance it’s real</span></p>
        <p className="obig">{pct(d.chance)}</p>
        <p className="os">After {d.target === 1 ? '1 try' : `${d.target} tries`}</p>
      </div>
      <svg viewBox="0 0 84 50" width="104" height="62" aria-hidden="true">
        <path d={`M8 44 A${R} ${R} 0 0 1 76 44`} stroke="var(--line)" strokeWidth="7" fill="none" strokeLinecap="round" />
        <path d={`M8 44 A${R} ${R} 0 0 1 76 44`} stroke="var(--vdot)" strokeWidth="7" fill="none" strokeLinecap="round"
          strokeDasharray={`${C * d.chance} ${C}`} style={{ transition: 'stroke .4s ease' }} />
      </svg>
    </div>
  );
}

const Body = memo(function Body({ id, reduce }) {
  const d = useDemoValue();
  switch (id) {
    case 'backtest': return <Backtest />;
    case 'tries': return <Tries d={d} />;
    case 'lucky': return <Lucky d={d} />;
    case 'bar': return <Bar d={d} />;
    case 'verdict': return <Verdict d={d} />;
    case 'years': return <Years d={d} />;
    case 'tails': return <Tails n={d.target} reduce={reduce} />;
    case 'trap': return <Trap />;
    default: return null;
  }
});
const ChanceLive = memo(function ChanceLive() { return <Chance d={useDemoValue()} />; });

// In the middle of the ring, before the chance card takes its place: the demo's live answer.
const CoreLive = memo(function CoreLive() {
  const d = useDemoValue();
  const v = verdictOf(d.chance);
  return (
    <div className="ocore" style={{ '--vtext': `var(${v.text})` }}>
      <p className="ocore-k">Chance the edge is real</p>
      <p className="ocore-v">{pct(d.chance)}</p>
      <p className="ocore-s">{v.label}, as the best of {d.target === 1 ? '1 try' : `${d.target} tries`}</p>
    </div>
  );
});

/* ---------- placement ---------- */

function Placed({ frame, children, className = 'ocard', inputs }) {
  const at = fn => useTransform(inputs, vals => fn(frame(...vals))); // eslint-disable-line react-hooks/rules-of-hooks
  const x = at(f => f.x - W / 2);
  const y = at(f => f.y - H / 2);
  const rotateX = at(f => f.rx ?? 0);
  const rotateY = at(f => f.ry ?? 0);
  const scale = at(f => f.s);
  const opacity = at(f => f.o);
  const zIndex = at(f => f.z);
  return (
    <motion.div className={className} style={{ width: W, height: H, x, y, rotateX, rotateY, scale, opacity, zIndex }}>
      {children}
    </motion.div>
  );
}

function OrbitScene() {
  const reduce = useReducedMotion();
  const section = useRef(null);
  const stageRef = useRef(null);
  const headRef = useRef(null);
  const [size, setSize] = useState({ w: 1440, h: 900, top: 256 });
  const ring = useMemo(() => fitRing(size.w, size.h, size.top), [size.w, size.h, size.top]);
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] });
  const { scrollYProgress: entering } = useScroll({ target: section, offset: ['start 0.75', 'start start'] });
  const smooth = { stiffness: 90, damping: 24, mass: 0.6, restDelta: 0.0005 };
  const p = useSpring(scrollYProgress, smooth);
  const enter = useSpring(entering, smooth);
  const drift = useMotionValue(0);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const el = stageRef.current;
    // The ring starts a fixed distance below wherever the titles end.
    const ro = new ResizeObserver(() => {
      const head = headRef.current;
      setSize({ w: el.clientWidth, h: el.clientHeight, top: Math.round(head.offsetTop + head.offsetHeight + TITLE_GAP) });
    });
    ro.observe(el);
    ro.observe(headRef.current);
    const io = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), { threshold: 0.05 });
    io.observe(section.current);
    return () => { ro.disconnect(); io.disconnect(); };
  }, []);

  // The idle drift: the ring keeps turning slowly while you're not scrolling. It speeds
  // up gently when the section arrives and slows to a stop before the cards gather.
  const ramp = useRef(0);
  useAnimationFrame((_, delta) => {
    const dt = Math.min(delta, 50) / 1000;
    ramp.current = Math.min(1, Math.max(0, ramp.current + (active ? dt : -dt) / 1.2));
    if (reduce || ramp.current === 0) return;
    const v = p.get();
    const fade = 1 - clamp01((v - DRIFT_FADE[0]) / (DRIFT_FADE[1] - DRIFT_FADE[0]));
    const speed = DRIFT_SPEED * ramp.current * ramp.current * (3 - 2 * ramp.current) * fade * fade * (3 - 2 * fade);
    if (speed > 0) drift.set(drift.get() + dt * speed);
  });

  useDemoRunner(active, reduce);
  const inputs = [p, enter, drift];
  const R = reduce ? () => ({}) : null;

  const titleA = useTransform(p, v => (reduce ? 0 : 1 - ease(clamp01((v - 0.7) / 0.08))));
  const titleB = useTransform(p, v => (reduce ? 1 : ease(clamp01((v - 0.84) / 0.1))));
  const coreScale = useTransform([p, enter], ([v, e]) => (reduce ? 0 : (0.4 + 0.6 * ease(clamp01(e))) * (1 - 0.6 * logoFade(v))));
  const coreOpacity = useTransform(p, v => (reduce ? 0 : 1 - ease(clamp01(logoFade(v) / 0.7))));
  const coreY = useTransform(p, v => (ring.cy + (ring.gy - ring.cy) * logoFade(v)));
  const coreW = 300;
  const coreH = 150;

  const gridFrame = i => () => {
    const c = [-1, 0, 1, 1, 1, 0, -1, -1][i];
    const r = [-1, -1, -1, 0, 1, 1, 1, 0][i];
    return { x: ring.cx + c * (W + 16), y: ring.gy + r * (H + 16), s: 1, o: 1, z: 1 };
  };

  return (
    <section ref={section} id="demo" className="orbit" data-active={active && !reduce ? '' : undefined}
      aria-labelledby="orbit-h" style={{ height: reduce ? 'auto' : '200vh' }}>
      <div ref={stageRef} className="orbit-stage" style={reduce ? { position: 'relative' } : undefined}>
        <div className="orbit-head" ref={headRef}>
          <div className="titles">
          <motion.h2 id="orbit-h" className="h2 orbit-title" style={{ opacity: titleA }}>Every backtest, questioned</motion.h2>
          <motion.h2 className="h2 orbit-title" aria-hidden="true" style={{ opacity: titleB }}>Same backtest, more tries, less proof</motion.h2>
          </div>
          <p className="orbit-cap">Live demo: one backtest with a Sharpe ratio of 1.80, rechecked as the strategies tried climb from 1 to 200.</p>
        </div>
        <p className="sr">With 1 strategy tried the chance this edge is real is {pct(STEP_RESULTS[0].chance)}. With 100 tried it falls to {pct(STEP_RESULTS[6].chance)}, and with 200 to {pct(STEP_RESULTS[7].chance)}.</p>
        <div className="orbit-plane" aria-hidden="true">
          {!reduce && (
            <motion.div className="orbit-core" style={{ width: coreW, height: coreH, left: ring.cx - coreW / 2, top: -coreH / 2, y: coreY, scale: coreScale, opacity: coreOpacity }}>
              <CoreLive />
            </motion.div>
          )}
          {ORDER.map((id, i) => (
            <Placed key={id} inputs={inputs} frame={R ? gridFrame(i) : (pp, e, dr) => cardFrame(i, pp, e, dr, ring)}>
              <Body id={id} reduce={reduce} />
            </Placed>
          ))}
          <Placed inputs={inputs} className="ocard centre" frame={R ? () => ({ x: ring.cx, y: ring.gy, s: 1, o: 1, z: 1 }) : pp => centreFrame(pp, ring)}>
            <ChanceLive />
          </Placed>
        </div>
      </div>
    </section>
  );
}

// Phones get a stacked version of the same live demo. The ring and the 3 by 3 grid
// need about 950px of width, so below 760px the cards sit in one column instead,
// in the grid's reading order, with the chance card first. The numbers keep counting.
const NARROW = '(max-width: 759px)';
const STACK = ['backtest', 'tries', 'lucky', 'trap', 'bar', 'tails', 'years', 'verdict'];

function useNarrow() {
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.matchMedia(NARROW).matches);
  useEffect(() => {
    const mq = window.matchMedia(NARROW);
    const on = () => setNarrow(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return narrow;
}

function OrbitStack() {
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const [active, setActive] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { threshold: 0.02 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  useDemoRunner(active, reduce);
  return (
    <section ref={ref} id="demo" className="orbit-stack" aria-labelledby="orbit-h">
      <div className="wrap">
        <h2 id="orbit-h" className="h2 orbit-title">Every backtest, questioned</h2>
        <p className="orbit-cap">Live demo: one backtest with a Sharpe ratio of 1.80, rechecked as the strategies tried climb from 1 to 200.</p>
        <p className="sr">With 1 strategy tried the chance this edge is real is {pct(STEP_RESULTS[0].chance)}. With 100 tried it falls to {pct(STEP_RESULTS[6].chance)}, and with 200 to {pct(STEP_RESULTS[7].chance)}.</p>
        <div className="ostack" aria-hidden="true">
          <Reveal className="ocard centre"><ChanceLive /></Reveal>
          {STACK.map(id => (
            <Reveal key={id} className="ocard"><Body id={id} reduce={reduce} /></Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Orbit(props) {
  return useNarrow() ? <OrbitStack /> : <OrbitScene {...props} />;
}
