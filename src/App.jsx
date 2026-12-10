import { useEffect, useState } from 'react';
import CardNav from './components/reactbits/CardNav.jsx';
import GhostFibers from './components/reactbits/GhostFibers.jsx';

import FluidGlass from './components/reactbits/FluidGlass.jsx';
import SpecularButton from './components/reactbits/SpecularButton.jsx';
import Orbit from './components/Orbit.jsx';
import TrapChart, { trapStats, pctText } from './components/TrapChart.jsx';
import Calculator from './components/Calculator.jsx';
import Reveal from './components/Reveal.jsx';
import Section from './components/Section.jsx';
import { evaluate } from './lib/realedge-math.js';
import { HugeiconsIcon } from '@hugeicons/react';
import { GithubIcon, Moon02Icon, Sun03Icon } from '@hugeicons/core-free-icons';
import logoSvg from './assets/logo.svg?raw';

// Inline the logo so it loads anywhere, including a file opened from disk.
const LOGO = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(logoSvg)}`;

const PALETTE = {
  dark: { text: '#FFFFFF', skill: '#7C9BFF', luck: '#F2B95B', button: '#3D5FD9' },
  light: { text: '#10151C', skill: '#2F5BEA', luck: '#E8A33D', button: '#2F5BEA' }
};

// Re-tint the nav to the page's slate, with white text only.
const NAV_DARK = {
  '--cn-panel': 'rgba(22, 29, 38, 0.78)',
  '--cn-solid': '#161D26',
  '--cn-tile': 'linear-gradient(180deg, #1F2834 0%, #18202A 100%)',
  '--cn-text': '#FFFFFF',
  '--cn-muted': '#FFFFFF'
};

const PAPERS = [
  { label: 'The false strategy problem', href: 'https://doi.org/10.5281/zenodo.23085798' },
  { label: 'Are AI trading agents skilful or lucky?', href: 'https://doi.org/10.5281/zenodo.23238703' },
  { label: 'Can AI spot a false strategy?', href: 'https://doi.org/10.5281/zenodo.24691323' }
];

const NAV_ITEMS = [
  {
    label: 'The idea',
    description: 'Watch luck pass for skill, then fail in live trading.',
    sections: ['demo', 'trap'],
    links: [
      { label: 'Live demo', href: '#demo' },
      { label: 'The trap', href: '#trap' }
    ]
  },
  {
    label: 'Test your own',
    description: 'Check your backtest against luck in seconds.',
    sections: ['calculator'],
    primary: true, // the main action: always filled in the button blue
    links: [
      { label: 'Calculator', href: '#calculator' }
    ]
  },
  {
    label: 'Method',
    description: 'How the chance is worked out, and where it comes from.',
    sections: ['method', 'reference'],
    links: [
      { label: 'How it works', href: '#method' },
      { label: 'Reference', href: '#reference' }
    ]
  }
];
const REPO = 'https://github.com/Navid-A-08/RealEdge';
const SECTION_IDS = NAV_ITEMS.flatMap(item => item.sections);
const ACTIVE_BG = {
  dark: 'linear-gradient(180deg, #26324A 0%, #1D2639 100%)',
  light: 'linear-gradient(180deg, #E4EAFC 0%, #D9E1FA 100%)'
};
// The calculator's card, in the same blue as the "Check a backtest" button.
const PRIMARY_BG = {
  dark: 'linear-gradient(180deg, #4868E0 0%, #3D5FD9 100%)',
  light: 'linear-gradient(180deg, #3A64EE 0%, #2F5BEA 100%)'
};

const TRAP = trapStats();

// One backtest worked through the method: Sharpe 1.80 over two years of daily returns, best of 100.
const EX = { sr: 1.8, years: 2, tries: 100 };
const EX_RUN = evaluate({ sharpeAnnual: EX.sr, years: EX.years, periodsPerYear: 252, trials: EX.tries, skew: 0, kurt: 3 });
const pct = p => `${Math.round(p * 100)}%`;

const METHOD = [
  {
    h: 'Count the tries',
    p: 'Every version you tested counts: discarded ideas, parameter tweaks and reruns on new dates.',
    v: String(EX.tries), k: 'tries'
  },
  {
    h: 'Set the luck bar',
    p: `The best Sharpe ratio ${EX.tries} strategies with no edge would show by chance, over ${EX.years} years of daily data.`,
    f: <><i className="m-luck">SR<sub>0</sub></i> = √V · [ (1 − γ) Φ<sup>−1</sup>(1 − 1/N) + γ Φ<sup>−1</sup>(1 − 1/Ne) ]</>,
    v: EX_RUN.luckyBestAnnual.toFixed(2), k: 'luck bar, a year'
  },
  {
    h: 'Compare yours',
    p: 'How far yours clears the bar, allowing for skewed or fat-tailed returns, is the chance the edge is real.',
    f: <>DSR = Φ[ (SR − <i className="m-luck">SR<sub>0</sub></i>) √(T − 1) / √(1 − γ<sub>3</sub>SR + ¼(γ<sub>4</sub> − 1)SR<sup>2</sup>) ]</>,
    v: pct(EX_RUN.probReal), k: 'chance it’s real', gold: true
  }
];

// Headline size: about 90% of the glass component's automatic size, scaled to the window.
const headlineSize = () => Math.round(Math.min(window.innerWidth * 0.097, window.innerHeight * 0.168));

const goTo = id => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

export default function App() {
  const [theme, setTheme] = useState('dark');
  const c = PALETTE[theme];
  const [headSize, setHeadSize] = useState(headlineSize);

  // The menu opens when the cursor is on the Menu button (not anywhere on the bar),
  // stays open while the cursor is over the nav, and closes shortly after it leaves.
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    const root = document.querySelector('.card-nav');
    const button = root?.querySelector('.card-nav__menu');
    if (!root || !button) return undefined;
    let timer = 0;
    const open = e => { if (e.pointerType === 'touch') return; clearTimeout(timer); setMenuOpen(true); };
    const stay = () => clearTimeout(timer);
    const leave = e => { if (e.pointerType === 'touch') return; clearTimeout(timer); timer = setTimeout(() => setMenuOpen(false), 180); };
    button.addEventListener('pointerenter', open);
    root.addEventListener('pointerenter', stay);
    root.addEventListener('pointerleave', leave);
    return () => {
      clearTimeout(timer);
      button.removeEventListener('pointerenter', open);
      root.removeEventListener('pointerenter', stay);
      root.removeEventListener('pointerleave', leave);
    };
  }, []);
  useEffect(() => {
    const onResize = () => setHeadSize(headlineSize());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // On the narrowest phones the menu button shows only its icon, to make room in the bar.
  const [tiny, setTiny] = useState(() => window.matchMedia('(max-width: 379px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 379px)');
    const on = () => setTiny(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  // Which section is in the middle of the screen, for the menu highlight.
  const [current, setCurrent] = useState(null);
  useEffect(() => {
    const els = SECTION_IDS.map(id => document.getElementById(id)).filter(Boolean);
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) setCurrent(e.target.id); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    els.forEach(el => io.observe(el));
    const onTop = () => { if (window.scrollY < window.innerHeight * 0.5) setCurrent(null); };
    window.addEventListener('scroll', onTop, { passive: true });
    return () => { io.disconnect(); window.removeEventListener('scroll', onTop); };
  }, []);
  const navItems = NAV_ITEMS.map(item => {
    const here = item.sections.includes(current);
    const description = here ? `You're here. ${item.description}` : item.description;
    if (item.primary) return { ...item, bgColor: PRIMARY_BG[theme], textColor: '#FFFFFF', description };
    return here ? { ...item, bgColor: ACTIVE_BG[theme], textColor: c.text, description } : item;
  });

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const brand = (
    <span className="brand">
      <span className="brand-mark" style={{ '--logo': `url("${LOGO}")` }} aria-hidden="true" />
      RealEdge
    </span>
  );

  return (
    <>
      <div className="navwrap">
        <CardNav
          logo={brand}
          logoAlt="RealEdge home"
          logoHref="#top"
          items={navItems}
          menuLabel={!tiny}
          cta={{ label: 'Check a backtest', href: '#calculator' }}
          actions={(
            <>
            <a className="nav-gh" href={REPO} aria-label="RealEdge on GitHub" title="RealEdge on GitHub">
              <HugeiconsIcon icon={GithubIcon} size={19} strokeWidth={1.8} />
            </a>
            <button type="button" className="theme-btn" data-theme={theme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
              <span className="ti moon" aria-hidden="true"><HugeiconsIcon icon={Moon02Icon} size={19} strokeWidth={1.8} /></span>
              <span className="ti sun" aria-hidden="true"><HugeiconsIcon icon={Sun03Icon} size={19} strokeWidth={1.8} /></span>
            </button>
            </>
          )}
          theme={theme}
          openOn="click"
          open={menuOpen}
          onOpenChange={setMenuOpen}
          accentColor={c.button}
          cardEffect="rise"
          maxWidth={860}
          style={{ '--cn-logo': '40px', '--cn-bar': '64px', ...(theme === 'dark' ? NAV_DARK : {}) }}
        />
      </div>

      <header className="hero" id="top">
        <div className="hero-fibers" aria-hidden="true">
          <GhostFibers
            glowColor={c.skill}
            secondaryColor={c.luck}
            lineColor={theme === 'dark' ? '#C9D6FF' : '#16324F'}
            gradient="along"
            layers={3}
            threads={84}
            twist={1.2}
            fiberStyle="dots"
            depthOfField={0.85}
            hoverEffect="focus"
            brightness={theme === 'dark' ? 0.74 : 0.8}
            vignette={0.45}
            particles={0.6}
            lightMode={theme === 'light'}
          />
        </div>

        <h1 className="sr">RealEdge: is your edge real?</h1>
        <div className="hero-glass">
          <FluidGlass
            text={'Is your edge\nreal?'}
            fontSize={headSize}
            textColor={c.text}
            fontFamily="Schibsted, system-ui, sans-serif"
            fontWeight={700}
            shape="lens"
            shapes={['lens']}
            morphOnClick={false}
            size={240}
            refraction={1}
            dispersion={0.4}
            color={c.skill}
            tint={0.12}
            shadow={0.45}
            position={[0.5, 0.5]}
            interaction="follow"
            layering
            roll={12}
          />
        </div>

        <div className="hero-under" style={{ top: `calc(50% + ${Math.round(headSize * 0.97 + 34)}px)` }}>
          <p>A great backtest can be pure luck. RealEdge tells you how likely yours is to be real, once you count every strategy you tried before it.</p>
          <div className="hero-actions">
            <SpecularButton size="md" radius={14} tint={c.button} tintOpacity={0.92} textColor="#FFFFFF" lineColor="#FFFFFF" baseColor={c.skill} intensity={1.1} idleIntensity={0.45} glow={1} proximity={260} onClick={() => goTo('calculator')}>
              Check a backtest
            </SpecularButton>
            <a className="btn-ghost" href="#trap">See the trap</a>
          </div>
        </div>
      </header>

      <main>
        <Orbit />

        <Section id="trap" title="The trap"
          lede="A hundred strategies with no edge at all. The one with the best backtest was picked and traded for a year."
          legend={[
            { label: 'Backtest, 2 years', value: pctText(TRAP.backtest), gold: true, note: `Sharpe ratio ${TRAP.backtestSharpe.toFixed(2)}, the best of ${TRAP.strategies}`, color: 'var(--skill)' },
            { label: 'Live trading, 1 year', value: pctText(TRAP.live), gold: true, note: `Sharpe ratio ${TRAP.liveSharpe.toFixed(2).replace('-', '−')}, the edge was never there`, color: 'var(--luck)' }
          ]}>
          <TrapChart theme={theme} />
        </Section>

        <Calculator />

        <Section id="method" className="method-sec" title="Method" lede="The deflated Sharpe ratio of Bailey and López de Prado, worked through on one backtest."
          side={(
            <>
              <Reveal className="assume" delay={0.14}>
                <h3>If your tries were alike</h3>
                <p>Tries count as independent. If yours were near-copies of each other, enter a smaller number.</p>
              </Reveal>
              <Reveal className="refs-block" id="reference" delay={0.2}>
                <h3>Reference</h3>
                <ul className="refs">
                  <li>
                    <a href="https://doi.org/10.3905/jpm.2014.40.5.094">The deflated Sharpe ratio</a>
                    <p>Bailey and López de Prado, 2014. The method above.</p>
                  </li>
                  <li>
                    <a href="https://doi.org/10.1090/noti1105">Pseudo-mathematics and financial charlatanism</a>
                    <p>Bailey, Borwein, López de Prado and Zhu, 2014. Minimum backtest length.</p>
                  </li>
                  <li>
                    <span className="refs-multi">{PAPERS.map(p => <a key={p.href} href={p.href}>{p.label}</a>)}</span>
                    <p>Working papers, open access.</p>
                  </li>
                </ul>
              </Reveal>
            </>
          )}>
          <Reveal className="proc">
            <p className="proc-head">
              <span>Worked example</span>
              <span>Sharpe ratio {EX.sr.toFixed(2)}, {EX.years} years of daily returns, best of {EX.tries}</span>
            </p>
            <ol className="proc-list">
              {METHOD.map((m, i) => (
                <li key={m.h}>
                  <span className="proc-n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <div className="proc-body">
                    <h3>{m.h}</h3>
                    <p>{m.p}</p>
                  </div>
                  <p className="proc-v">
                    <b className={m.gold ? 'gold' : undefined}>{m.v}</b>
                    <small>{m.k}</small>
                  </p>
                  {m.f && <p className="proc-f">{m.f}</p>}
                </li>
              ))}
            </ol>
            <p className="proc-key">V: spread of Sharpe ratios across tries, 1/T with no edge. T: number of returns. γ ≈ 0.577. γ<sub>3</sub>, γ<sub>4</sub>: skewness and kurtosis. Φ: normal distribution.</p>
          </Reveal>
        </Section>
      </main>

      <footer className="foot">
        <div className="foot-scale" aria-hidden="true"><i /><i /><i /></div>
        <div className="wrap foot-grid">
          <div className="foot-brand">
            <a href="#top" className="foot-mark" aria-label="RealEdge, back to top">
              <span className="foot-logo" style={{ '--logo': `url("${LOGO}")` }} aria-hidden="true" />
              RealEdge
            </a>
            <p>A great backtest can be pure luck. Check how likely yours is to be real before you trade it.</p>
            <a className="foot-cta" href="#calculator">Check a backtest</a>
          </div>
          <nav className="foot-links" aria-label="Footer">
            {NAV_ITEMS.map(item => (
              <div key={item.label}>
                <p className="foot-h">{item.label}</p>
                <ul>
                  {(item.label === 'Method' ? [...item.links, { label: 'GitHub', href: REPO }] : item.links).map(link => <li key={link.label}><a href={link.href}>{link.label}</a></li>)}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="wrap foot-bar">
          <span>A teaching tool, not investment advice. The math follows Bailey and López de Prado (2014).</span>
          <button type="button" className="foot-top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>Back to top</button>
        </div>
      </footer>
    </>
  );
}
