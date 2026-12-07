export const SKILL = 0.9;
export const UNSURE = 0.6;

export function verdictOf(p) {
  if (p >= SKILL) return { label: 'Likely skill', text: '--skill-text', bg: '--skill-bg', dot: '--skill' };
  if (p >= UNSURE) return { label: "Can't tell", text: '--unsure-text', bg: '--unsure-bg', dot: '--unsure' };
  return { label: 'Likely luck', text: '--luck-text', bg: '--luck-bg', dot: '--luck' };
}

export function pct(p) {
  if (p > 0.995) return '>99%';
  if (p < 0.005) return '<1%';
  return `${Math.round(p * 100)}%`;
}

export const fmt = (x, d) => (Math.round(x * 10 ** d) / 10 ** d).toFixed(d);
