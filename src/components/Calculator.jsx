import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { evaluate } from '../lib/realedge-math.js';
import { SKILL, UNSURE, verdictOf, pct, fmt } from '../lib/verdict.js';
import Reveal from './Reveal.jsx';
import { useTween } from '../lib/useTween.js';

const F = {
  sr: { key: 'sr', label: 'Sharpe ratio, yearly', min: -2, max: 6, rmin: -1, rmax: 4, step: 0.05, dp: 2 },
  years: { key: 'years', label: 'Length of backtest', unit: 'years', min: 0.25, max: 50, rmin: 0.5, rmax: 20, step: 0.5, dp: 1 },
  n: { key: 'n', label: 'Strategies tried', min: 1, max: 100000, rmin: 0, rmax: 4, step: 0.01, log: true, int: true, dp: 0 },
  skew: { key: 'skew', label: 'Skewness', min: -5, max: 5, rmin: -3, rmax: 3, step: 0.1, dp: 1 },
  kurt: { key: 'kurt', label: 'Kurtosis', min: 1, max: 50, rmin: 1, rmax: 20, step: 0.5, dp: 1 }
};
const FREQ = [[252, 'Daily'], [52, 'Weekly'], [12, 'Monthly']];
const DEFAULTS = { sr: 1.8, years: 2, ppy: 252, n: 100, skew: 0, kurt: 3 };

function Field({ f, value, onChange, help }) {
  // Shown in one fixed format (1.80, 2.0, 100), so numbers never jump between styles.
  const show = v => Number(v).toFixed(f.dp);
  const [text, setText] = useState(show(value));
  const [editing, setEditing] = useState(false);
  useEffect(() => { if (!editing) setText(show(value)); }, [value, editing]); // eslint-disable-line react-hooks/exhaustive-deps
  const rv = f.log ? Math.log10(value) : value;
  const fill = ((rv - f.rmin) / (f.rmax - f.rmin)) * 100;
  const id = `f-${f.key}`;
  const commit = raw => {
    let v = parseFloat(raw);
    if (Number.isNaN(v)) return;
    v = Math.min(f.max, Math.max(f.min, v));
    if (f.int) v = Math.round(v);
    onChange(v);
  };
  return (
    <div className="field">
      <div className="fieldtop">
        <label htmlFor={id}>{f.label}</label>
        <span className="numbox">
          <input className="num" id={id} type="number" step={f.int ? 1 : f.step} min={f.min} max={f.max} value={text}
            aria-describedby={help ? `${id}-help` : undefined}
            onFocus={() => setEditing(true)}
            onChange={e => { setText(e.target.value); commit(e.target.value); }}
            onBlur={() => { setEditing(false); setText(show(value)); }} />
          {f.unit && <span className="unit">{f.unit}</span>}
        </span>
      </div>
      <input type="range" min={f.rmin} max={f.rmax} step={f.step} value={Math.min(f.rmax, Math.max(f.rmin, rv))}
        aria-label={`${f.label} slider${f.log ? ' (log scale)' : ''}`}
        style={{ '--fill': `${Math.min(100, Math.max(0, fill))}%` }}
        onChange={e => {
          const v = f.log ? Math.max(1, Math.round(10 ** +e.target.value)) : +e.target.value;
          onChange(f.int ? Math.round(v) : Math.round(v * 100) / 100);
        }} />
      {f.log && <div className="ticks" aria-hidden="true"><span>1</span><span>10</span><span>100</span><span>1,000</span><span>10,000</span></div>}
      {help && <p className="help" id={`${id}-help`}>{help}</p>}
    </div>
  );
}

function explain(inputs, r) {
  const s = fmt(inputs.sr, 2);
  const lb = fmt(r.luckyBestAnnual, 2);
  const n = r.trials.toLocaleString('en');
  if (inputs.sr <= 0) return <>A Sharpe ratio of {s} means the strategy didn't beat cash in the backtest, so there's no edge to test.</>;
  if (r.trials === 1) return <>You tried only this one strategy, so there's no selection to correct for. The answer depends only on how strong the result is and how much data backs it.</>;
  const head = <>Test {n} strategies with no edge at all, and the best one will show a Sharpe of about {lb} by chance alone. </>;
  if (r.probReal >= SKILL) return <>{head}Yours, at {s}, clears that bar by a clear margin, so luck is an unlikely explanation.</>;
  if (r.probReal >= UNSURE) return <>{head}Yours, at {s}, clears it, but not by enough to rule luck out. More data would settle it.</>;
  if (inputs.sr <= r.luckyBestAnnual) return <>{head}Yours, at {s}, doesn't even beat that, so luck explains this result well.</>;
  return <>{head}Yours, at {s}, barely beats that, so this result is closer to a coin flip than to proof of skill.</>;
}

// Your Sharpe ratio and the luck bar on one line: the whole method in one picture.
function WhyLine({ sr, lucky, trials }) {
  const max = Math.max(2.5, Math.ceil(Math.max(sr, lucky) * 1.25 * 2) / 2);
  const min = Math.min(0, Math.floor(Math.min(sr, 0) * 2) / 2);
  const x = v => `${((Math.min(max, Math.max(min, v)) - min) / (max - min)) * 100}%`;
  const gap = sr - lucky;
  const ticks = [];
  for (let t = Math.ceil(min * 2) / 2; t <= max + 1e-9; t += 0.5) ticks.push(t);
  const edge = v => { const f = (v - min) / (max - min); return f < 0.12 ? '0%' : f > 0.88 ? '-100%' : '-50%'; };
  return (
    <div className="why" role="img" aria-label={`Your Sharpe ratio, ${fmt(sr, 2)}, against the luck bar, ${fmt(lucky, 2)}: the best you'd expect from ${trials} tries with no edge.`}>
      <div className="why-line">
        <span className="why-gap" style={{ left: x(Math.min(sr, lucky)), width: `calc(${x(Math.max(sr, lucky))} - ${x(Math.min(sr, lucky))})`, background: gap >= 0 ? 'var(--skill)' : 'var(--luck)' }} />
        <span className="why-mk luck" style={{ left: x(lucky), '--tx': edge(lucky) }}><b>Luck bar {fmt(lucky, 2)}</b></span>
        <span className="why-mk you" style={{ left: x(sr), '--tx': edge(sr) }}><b>Yours {fmt(sr, 2)}</b></span>
      </div>
      <div className="why-axis" aria-hidden="true">
        {ticks.map(t => <span key={t} style={{ left: x(t) }}>{fmt(t, 1)}</span>)}
      </div>
    </div>
  );
}

const freqName = ppy => FREQ.find(([p]) => p === ppy)[1].toLowerCase();

export default function Calculator() {
  const reduce = useReducedMotion();
  const [inputs, setInputs] = useState(DEFAULTS);
  const set = key => v => setInputs(prev => ({ ...prev, [key]: v }));
  const run = (n, src = inputs) => evaluate({ sharpeAnnual: src.sr, years: src.years, periodsPerYear: src.ppy, trials: n, skew: src.skew, kurt: src.kurt });
  const r = run(inputs.n);
  const [last, setLast] = useState(r.error ? null : r);
  useEffect(() => { if (!r.error) setLast(r); }, [r.probReal, r.trials, r.error]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = r.error ? last : r;
  const shownP = useTween(shown ? shown.probReal : 0);
  // Colour and verdict follow the counting number, so they change as it crosses 60% and 90%.
  const v = verdictOf(shown ? shownP : 0);
  const n = shown ? shown.trials.toLocaleString('en') : '';
  const normal = inputs.skew === 0 && inputs.kurt === 3;

  // On a phone the result sits below the inputs, out of sight while you change them. A small
  // bar docks at the bottom of the screen with the chance and the verdict while the calculator
  // is in view and the result is still further down. It is hidden by CSS on wider screens.
  const secRef = useRef(null);
  const resRef = useRef(null);
  const [dock, setDock] = useState(false);
  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      const sec = secRef.current?.getBoundingClientRect();
      const res = resRef.current?.getBoundingClientRect();
      if (!sec || !res) return setDock(false);
      const vh = window.innerHeight;
      setDock(sec.top < vh && sec.bottom > 0 && res.top > vh - 80);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(check); };
    check();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
  }, [shown != null]); // eslint-disable-line react-hooks/exhaustive-deps

  const rows = shown ? [
    { k: shown.trials === 1 ? 'Luck bar' : `Luck bar, best of ${n} lucky tries`, val: fmt(shown.luckyBestAnnual, 2), hint: shown.trials === 1 ? 'nothing to pick from' : 'Sharpe ratio, no edge' },
    { k: "Years of data you'd need", val: shown.trials === 1 ? '–' : Number.isFinite(shown.minYears) ? fmt(shown.minYears, 1) : 'Never', hint: `you have ${fmt(inputs.years, 1)}` },
    { k: 'Data points in your backtest', val: shown.periods.toLocaleString('en'), hint: `${freqName(inputs.ppy)} returns` },
    { k: 'If this were your only try', val: pct(shown.probRealSingle), hint: 'chance it is real' }
  ] : [];

  // The same backtest as the best of ten times fewer and ten times more tries.
  const others = shown ? [Math.max(1, Math.round(shown.trials / 10)), shown.trials * 10]
    .filter((t, i, a) => t !== shown.trials && a.indexOf(t) === i)
    .map(t => ({ t, p: run(t).probReal })) : [];

  return (
    <section className="section calc-sec" id="calculator" aria-labelledby="calculator-h" ref={secRef}>
      <div className="wrap">
        <Reveal className="calc-head">
          <h2 className="h2 sec-title" id="calculator-h">Test your own</h2>
          <p className="sec-lede">Enter your backtest, and be honest about how many strategies you tried. That number matters most.</p>
        </Reveal>

        <Reveal className="calc" delay={0.08} margin="0px">
          <div className="calc-bar">
            <span>Deflated Sharpe ratio</span>
            <span>Runs in your browser. Nothing you enter is sent anywhere.</span>
          </div>

          <div className="calc-in">
            <fieldset className="grp">
              <legend>Your backtest</legend>
              <Field f={F.sr} value={inputs.sr} onChange={set('sr')} />
              <Field f={F.years} value={inputs.years} onChange={set('years')} />
              <div className="field">
                <div className="fieldtop"><span className="lbl" id="fq-l">Trades on</span></div>
                <div className="seg" role="group" aria-labelledby="fq-l">
                  {FREQ.map(([ppy, label]) => (
                    <button key={ppy} type="button" aria-pressed={inputs.ppy === ppy} onClick={() => set('ppy')(ppy)}>{label}</button>
                  ))}
                </div>
              </div>
            </fieldset>

            <fieldset className="grp">
              <legend>Your search</legend>
              <Field f={F.n} value={inputs.n} onChange={set('n')}
                help="Count every version you tested, this one included. Near-copies of each other count as fewer." />
            </fieldset>

            <details className="grp optional">
              <summary>
                <span className="grp-h">Shape of returns</span>
                <span className="opt-state">{normal ? 'Optional, normal returns assumed' : `Skewness ${fmt(inputs.skew, 1)}, kurtosis ${fmt(inputs.kurt, 1)}`}</span>
              </summary>
              <Field f={F.skew} value={inputs.skew} onChange={set('skew')} />
              <Field f={F.kurt} value={inputs.kurt} onChange={set('kurt')} />
              <p className="help">Skewed or fat-tailed returns make a Sharpe ratio less reliable. 0 and 3 mean normal returns. {!normal && <button type="button" className="linkbtn" onClick={() => setInputs(p => ({ ...p, skew: 0, kurt: 3 }))}>Reset to normal</button>}</p>
            </details>
          </div>

          <div className={`calc-out result${r.error ? ' stale' : ''}`} aria-live="polite" style={{ '--vtext': `var(${v.text})` }}>
            {r.error && <p className="err">{r.error} The result below is from your last valid inputs.</p>}
            {shown && (
              <>
                <div className="res-block" ref={resRef}>
                  <p className="k">Chance this edge is real</p>
                  <p className="pctbig">{pct(shownP)}</p>
                  <div className="gauge" aria-hidden="true"><div className="needle" style={{ left: `${Math.min(1, Math.max(0, shown.probReal)) * 100}%` }} /></div>
                  <div className="scale" aria-hidden="true"><span>Likely luck</span><span>Can't tell</span><span>Likely skill</span></div>
                  <div className="verdict-row" style={{ '--vdot': `var(${v.dot})` }}>
                    <span className="verdict-dot" aria-hidden="true" />
                    <motion.span key={v.label} className="verdict"
                      initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
                      {v.label}
                    </motion.span>
                  </div>
                  <p className="explain">{explain(inputs, shown)}</p>
                  {others.length > 0 && (
                    <p className="others">
                      {others.map(o => (
                        <span key={o.t}>As the best of {o.t.toLocaleString('en')} {o.t === 1 ? 'try' : 'tries'} <b>{pct(o.p)}</b></span>
                      ))}
                    </p>
                  )}
                </div>

                <div className="res-block res-pair">
                  <div>
                    <h3 className="res-h">Yours against the luck bar</h3>
                    <p className="res-p">The best Sharpe ratio you'd expect from {shown.trials === 1 ? 'a single try' : `${n} tries`} with no edge. The further yours clears it, the more likely the edge is real.</p>
                    <WhyLine sr={inputs.sr} lucky={shown.luckyBestAnnual} trials={n} />
                  </div>
                  <div>
                    <h3 className="res-h">Key numbers</h3>
                    <ul className="readout">
                      {rows.map(row => (
                        <li key={row.k}>
                          <span className="rk">{row.k}{row.hint && <small>{row.hint}</small>}</span>
                          <span className="val">{row.val}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </>
            )}
          </div>
        </Reveal>
      </div>

      {shown && (
        <button type="button" className="calc-dock" data-show={dock ? '' : undefined} tabIndex={dock ? 0 : -1} aria-hidden={!dock}
          style={{ '--vtext': `var(${v.text})`, '--vdot': `var(${v.dot})` }}
          onClick={() => resRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })}>
          <span className="cd-main">
            <span className="cd-k">Chance it’s real</span>
            <b className="cd-p">{pct(shownP)}</b>
          </span>
          <span className="cd-v"><span className="verdict-dot" aria-hidden="true" />{v.label}</span>
          <span className="cd-go">See why</span>
        </button>
      )}
    </section>
  );
}
