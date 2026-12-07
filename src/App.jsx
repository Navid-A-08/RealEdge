import { useEffect, useState } from 'react';
import CardNav from './components/reactbits/CardNav.jsx';
import ElectricLogo from './components/reactbits/ElectricLogo.jsx';
import GhostFibers from './components/reactbits/GhostFibers.jsx';

import FluidGlass from './components/reactbits/FluidGlass.jsx';
import SpecularButton from './components/reactbits/SpecularButton.jsx';
import Orbit from './components/Orbit.jsx';
import TrapChart, { trapStats, pctText } from './components/TrapChart.jsx';
import Calculator from './components/Calculator.jsx';
import Reveal from './components/Reveal.jsx';
import Section from './components/Section.jsx';
import HeroExample from './components/HeroExample.jsx';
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
    sections: ['calculator', 'whatif'],
    links: [
      { label: 'Calculator', href: '#calculator' },
      { label: 'What if you tried more', href: '#whatif' }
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

const TRAP = trapStats();

const METHOD = [
  { h: 'Count the tries', p: 'Testing many ideas inflates the best one. Try enough strategies with no edge, and one of them will look great by chance alone.' },
  { h: 'Set the luck bar', p: 'From your number of tries and the length of your data, RealEdge works out the best Sharpe ratio you would expect if none of them had any edge.' },
  { h: 'Compare yours', p: 'It works out how likely your Sharpe ratio is to beat that bar for real, allowing for skewed or fat-tailed returns. This is the deflated Sharpe ratio.' }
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
  const navItems = NAV_ITEMS.map(item => (item.sections.includes(current)
    ? { ...item, bgColor: ACTIVE_BG[theme], textColor: c.text, description: `You're here. ${item.description}` }
    : item));

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // The nav logo stays still and only crackles while the cursor is on it.
  const [logoLive, setLogoLive] = useState(false);
  const brand = (
    <span className="brand" onPointerEnter={() => setLogoLive(true)} onPointerLeave={() => setLogoLive(false)}>
      <span className="brand-mark">
        <ElectricLogo src={LOGO} color={c.text} glowColor={c.skill} scale={0.74} strands={3} thickness={1.1} bend={0.5} crackle={1} arcs={logoLive ? 0.6 : 0} flicker={logoLive ? 0.6 : 0} speed={logoLive ? 2 : 0} cursorRadius={40} theme={theme} />
      </span>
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
            shapes={['lens', 'cube', 'prism']}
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
          <HeroExample />
        </div>
      </header>

      <main>
        <Orbit theme={theme} colors={c} logo={LOGO} />

        <Section id="trap" title="The trap"
          lede="A hundred strategies with no edge at all. The one with the best backtest was picked and traded for a year."
          legend={[
            { label: 'Backtest, 2 years', value: pctText(TRAP.backtest), gold: true, note: `Sharpe ratio ${TRAP.backtestSharpe.toFixed(2)}, the best of ${TRAP.strategies}`, color: 'var(--skill)' },
            { label: 'Live trading, 1 year', value: pctText(TRAP.live), gold: true, note: `Sharpe ratio ${TRAP.liveSharpe.toFixed(2).replace('-', '−')}, the edge was never there`, color: 'var(--luck)' }
          ]}>
          <TrapChart theme={theme} />
        </Section>

        <Calculator />

        <Section id="method" title="Method" lede="How the chance is worked out, in three steps, and the one assumption behind it."
          side={(
            <Reveal className="assume" delay={0.14}>
              <h3>One assumption to know about</h3>
              <p>Your tries are treated as independent, with Sharpe ratios that differ only by chance. Near-copies of each other count as fewer, so if yours were very similar, enter a smaller number.</p>
            </Reveal>
          )}>
          <ol className="method">
            {METHOD.map((m, i) => (
              <Reveal as="li" key={m.h} delay={i * 0.08}>
                <span className="method-n" aria-hidden="true">{i + 1}</span>
                <h3>{m.h}</h3>
                <p>{m.p}</p>
              </Reveal>
            ))}
          </ol>
          <Reveal className="refs-block" id="reference">
            <h3>Reference</h3>
            <ul className="refs">
              <li>Bailey, D. H. and López de Prado, M. (2014). <a href="https://doi.org/10.3905/jpm.2014.40.5.094">The deflated Sharpe ratio: correcting for selection bias, backtest overfitting and non-normality</a>. Journal of Portfolio Management.</li>
              <li>Bailey, D. H., Borwein, J., López de Prado, M. and Zhu, Q. J. (2014). <a href="https://doi.org/10.1090/noti1105">Pseudo-mathematics and financial charlatanism</a>. Notices of the AMS. The source of the minimum backtest length.</li>
              <li>Working papers on false strategies in finance, all open access: {PAPERS.map((p, i) => (
                <span key={p.href}><a href={p.href}>{p.label}</a>{i < PAPERS.length - 1 ? ', ' : '.'}</span>
              ))}</li>
            </ul>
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
