import { useMemo } from 'react';
import { EChartsAreaChart } from '@/registry/charts/echarts-area-chart';
import { evaluate } from '../lib/realedge-math.js';

const CONFIG = {
  chance: { label: 'Chance the edge is real', colors: { light: ['#2F5BEA'], dark: ['#7C9BFF'] } },
  yours: { label: 'Your number of tries', colors: { light: ['#8A6414'], dark: ['#C4932A'] } },
  whatif: { label: 'What if', colors: { light: ['#10151C'], dark: ['#FFFFFF'] } },
  skill: { label: 'Likely skill from', colors: { light: ['rgba(47,91,234,.55)'], dark: ['rgba(124,155,255,.5)'] } },
  luck: { label: 'Likely luck below', colors: { light: ['rgba(184,122,28,.6)'], dark: ['rgba(242,185,91,.55)'] } }
};

// Chance the edge is real against the number of strategies tried, on a log scale.
// Your own number of tries is marked, and so is the what-if number when it differs.
export default function ChanceChart({ inputs, result, whatIf }) {
  const data = useMemo(() => {
    const top = Math.max(10000, 10 ** Math.ceil(Math.log10(inputs.n * 2)));
    const steps = Math.round(Math.log10(top) * 12);
    const ns = new Set([inputs.n]);
    if (whatIf) ns.add(whatIf);
    for (let i = 0; i <= steps; i++) ns.add(Math.round(10 ** ((Math.log10(top) * i) / steps)));
    const sorted = [...ns].sort((a, b) => a - b);
    return sorted.map(n => {
      const r = evaluate({ sharpeAnnual: inputs.sr, years: inputs.years, periodsPerYear: inputs.ppy, trials: n, skew: inputs.skew, kurt: inputs.kurt });
      const p = r.error ? null : Math.round(r.probReal * 1000) / 10;
      return { tries: n.toLocaleString('en'), chance: p, yours: n === inputs.n ? p : null, whatif: n === whatIf ? p : null, skill: 90, luck: 60 };
    });
  }, [inputs.sr, inputs.years, inputs.ppy, inputs.n, inputs.skew, inputs.kurt, whatIf]);

  const decades = new Set(['1', '10', '100', '1,000', '10,000', '100,000']);

  return (
    <div role="img" aria-label={`Chance the edge is real falls as more strategies are tried. Yours: ${Math.round(result.probReal * 100)}% at ${result.trials.toLocaleString('en')} tries.`}>
      <EChartsAreaChart data={data} config={CONFIG} xDataKey="tries" className="chance-chart w-full" curveType="monotone">
        <EChartsAreaChart.XAxis dataKey="tries" label="Strategies tried" tickFormatter={v => (decades.has(v) ? v : '')} />
        <EChartsAreaChart.YAxis tickFormatter={v => `${v}%`} />
        <EChartsAreaChart.Tooltip variant="frosted-glass" />
        <EChartsAreaChart.Area dataKey="luck" variant="none" strokeVariant="dashed" strokeWidth={1} />
        <EChartsAreaChart.Area dataKey="skill" variant="none" strokeVariant="dashed" strokeWidth={1} />
        <EChartsAreaChart.Area dataKey="chance" variant="gradient" strokeVariant="solid" strokeWidth={2.5}>
          <EChartsAreaChart.ActiveDot variant="border" />
        </EChartsAreaChart.Area>
        <EChartsAreaChart.Area dataKey="yours" variant="none" strokeVariant="solid" strokeWidth={0}>
          <EChartsAreaChart.Dot variant="colored-border" />
        </EChartsAreaChart.Area>
        <EChartsAreaChart.Area dataKey="whatif" variant="none" strokeVariant="solid" strokeWidth={0}>
          <EChartsAreaChart.Dot variant="colored-border" />
        </EChartsAreaChart.Area>
      </EChartsAreaChart>
    </div>
  );
}
