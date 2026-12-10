import { useEffect, useMemo, useRef, useState } from 'react';
import * as echarts from 'echarts/core';
import { EChartsAreaChart } from '@/registry/charts/echarts-area-chart';
import { simulateSelection } from '../lib/simulate.js';
import Reveal from './Reveal.jsx';

// Phones and tablets have no hover, so the footnote tells them to tap instead.
const TOUCH = typeof window !== 'undefined' && window.matchMedia?.('(hover: none)').matches;

const CONFIG = {
  backtest: { label: 'Backtest', colors: { light: ['#2F5BEA'], dark: ['#7C9BFF'] } },
  live: { label: 'Live', colors: { light: ['#E8A33D'], dark: ['#F2B95B'] } }
};

export const pctText = x => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(1)}%`;

// Headline numbers for the section's legend.
export function trapStats() {
  const sim = simulateSelection({ seed: 3 });
  const { equity, backtestDays } = sim;
  const n = equity.length - 1;
  return {
    backtest: (equity[backtestDays] / equity[0] - 1) * 100,
    live: (equity[n] / equity[backtestDays] - 1) * 100,
    backtestSharpe: sim.backtestSharpe,
    liveSharpe: sim.liveSharpe,
    strategies: sim.strategies
  };
}

const MARK = {
  dark: { line: 'rgba(255,255,255,.55)', text: 'rgba(255,255,255,.78)', live: 'rgba(242,185,91,.05)', liveText: '#F2B95B', btText: '#7C9BFF' },
  light: { line: 'rgba(16,21,28,.5)', text: 'rgba(16,21,28,.75)', live: 'rgba(184,122,28,.08)', liveText: '#B87A1C', btText: '#2F5BEA' }
};
const signedPct = v => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}%`;

// The best of 100 no-edge strategies: two years of backtest, then one year live.
// Weekly points, as the return since the start. The two series meet at the moment
// the strategy was picked, so the line is unbroken there.
export default function TrapChart({ theme = 'dark' }) {
  const sim = useMemo(() => simulateSelection({ seed: 3 }), []);
  const { equity, backtestDays } = sim;
  const n = equity.length - 1;
  const m = MARK[theme] ?? MARK.dark;

  const { data, pick, last, yearAt } = useMemo(() => {
    const ret = d => +((equity[d] / equity[0] - 1) * 100).toFixed(1);
    const rows = [];
    let pickIndex = 0;
    const days = [];
    for (let d = 0; d <= n; d += 5) days.push(d);
    if (!days.includes(backtestDays)) days.push(backtestDays);
    if (days[days.length - 1] !== n) days.push(n);
    days.sort((a, b) => a - b);
    days.forEach(d => {
      const live = d > backtestDays;
      const week = Math.round((live ? d - backtestDays : d) / 5);
      if (d === backtestDays) pickIndex = rows.length;
      rows.push({
        label: live ? `Live, week ${week}` : `Backtest, week ${week}`,
        day: d,
        backtest: d <= backtestDays ? ret(d) : null,
        live: d >= backtestDays ? ret(d) : null
      });
    });
    // Year labels go under the middle of each year.
    const mid = target => rows.reduce((best, r, i) => (Math.abs(r.day - target) < Math.abs(rows[best].day - target) ? i : best), 0);
    const marks = { [mid(126)]: 'Year 1', [mid(378)]: 'Year 2', [mid(backtestDays + 126)]: 'Live year' };
    return { data: rows, pick: rows[pickIndex].label, last: rows[rows.length - 1].label, yearAt: marks };
  }, [equity, backtestDays, n]);

  const markLine = {
    symbol: 'none',
    silent: true,
    animation: false,
    lineStyle: { type: [4, 4], width: 1, color: m.line },
    label: { show: false },
    data: [{ xAxis: pick }]
  };
  const markArea = {
    silent: true,
    animation: false,
    itemStyle: { color: m.live },
    label: { show: false },
    data: [[{ xAxis: pick }, { xAxis: last }]]
  };
  // The labels are page text placed where the chart says the hand-over and the
  // bottom of the plot are, so they stay sharp and never collide with the axes.
  const wrap = useRef(null);
  const [at, setAt] = useState(null);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return undefined;
    let raf = 0;
    const place = () => {
      const dom = el.querySelector('[_echarts_instance_]');
      const chart = dom && echarts.getInstanceByDom(dom);
      if (!chart) { raf = requestAnimationFrame(place); return; }
      const [x, yBottom] = chart.convertToPixel({ gridIndex: 0 }, [pick, 0]);
      const [, yTop] = chart.convertToPixel({ gridIndex: 0 }, [pick, Math.max(...data.map(r => r.backtest ?? r.live ?? 0))]);
      const off = dom.getBoundingClientRect().top - el.getBoundingClientRect().top;
      if (Number.isFinite(x)) setAt({ x, bottom: yBottom + off, top: yTop + off });
    };
    place();
    const ro = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(place); });
    ro.observe(el);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [pick, data]);

  return (
    <div>
      <Reveal delay={0.2}>
        <div className="trap-wrap" ref={wrap}>
        {at && (
          <div className="trap-tags" aria-hidden="true">
            <span className="tag pick" style={{ left: at.x, top: 0 }}>Picked: best of 100</span>
            <span className="tag bt" style={{ left: at.x, top: at.bottom }}>Backtest</span>
            <span className="tag lv" style={{ left: at.x, top: at.bottom }}>Live trading</span>
          </div>
        )}
        <div role="img" aria-label={`Return of the picked strategy: up ${data.find(r => r.label === pick).backtest}% over the two-year backtest, then down over the live year.`}>
          <EChartsAreaChart
            data={data}
            config={CONFIG}
            xDataKey="label"
            className="trap-chart w-full"
            curveType="linear"
            enableHoverReveal
          >
            <EChartsAreaChart.Grid />
            <EChartsAreaChart.XAxis interval={0} hideDots tickFormatter={(_, i) => yearAt[i] ?? ''} />
            <EChartsAreaChart.YAxis tickFormatter={signedPct} hideDots />
            <EChartsAreaChart.Tooltip variant="frosted-glass" />
            <EChartsAreaChart.Area dataKey="backtest" variant="dotted" strokeVariant="solid" strokeWidth={2} markLine={markLine}>
              <EChartsAreaChart.ActiveDot variant="border" />
            </EChartsAreaChart.Area>
            <EChartsAreaChart.Area dataKey="live" variant="dotted" strokeVariant="solid" strokeWidth={2} markArea={markArea}>
              <EChartsAreaChart.ActiveDot variant="border" />
            </EChartsAreaChart.Area>
          </EChartsAreaChart>
        </div>
        </div>
      </Reveal>
      <p className="footnote">Simulated: 100 strategies made of pure noise, each with 1% daily volatility. The one with the best backtest was picked and left to trade. Its backtest Sharpe ratio matches what theory expects from the best of 100 lucky tries (about 1.79). The chart shows the total return since the start of the backtest; the −3.5% is the live year alone. {TOUCH ? 'Tap the chart to read any week.' : 'Hover to read any week.'}</p>
    </div>
  );
}
