# RealEdge

**Is your backtest's edge real, or just luck?**

Try enough trading strategies and one of them will look brilliant by chance. RealEdge takes a backtest's Sharpe ratio, how long it ran and how many strategies you tried, and works out the chance that the edge is real. The method is the deflated Sharpe ratio.

**[Open RealEdge](https://navid-a-08.github.io/RealEdge/)**, no install needed.

![The glass lens rests behind the headline and comes in front of it under the cursor](docs/media/hero.webp)

## What's on the page

**A live demo.** Eight cards orbit the logo, then settle into a grid around a ninth as you scroll. Inside them, one backtest (a Sharpe ratio of 1.80 over two years) is checked again and again as the number of strategies tried climbs from 1 to 200. Every number is recalculated with the real formula, and the chance the edge is real falls from 99% to 41%.

![Cards orbit the logo, then settle into a grid while the demo counts up the strategies tried](docs/media/orbit.webp)

**The trap.** A simulation of 100 strategies made of pure noise. The one with the best two-year backtest (Sharpe 1.78, +70.8%) is picked and traded for a year, and the edge disappears (Sharpe −0.12, −3.5%).

**The calculator.** Enter your Sharpe ratio, the length of the backtest, how often it trades and how many strategies you tried. Skewness and kurtosis are optional. You get:

- the chance the edge is real, and a verdict: **likely skill** from 90%, **can't tell** from 60%, **likely luck** below that
- the luck bar: the best Sharpe ratio you'd expect from that many tries with no edge at all
- the years of data you'd need before your Sharpe ratio means anything
- a what-if slider showing how the answer changes with more or fewer tries

## The math

With *N* strategies tried, the best Sharpe ratio expected from luck alone is

E[max SR] ≈ σ · [(1 − γ) Φ⁻¹(1 − 1/N) + γ Φ⁻¹(1 − 1/(N e))]

where γ is the Euler–Mascheroni constant and σ is the spread of Sharpe ratios across the tries. The chance the edge is real is the probability that the true Sharpe ratio beats that bar, allowing for the length of the backtest and for skewed or fat-tailed returns.

- Bailey, D. H. and López de Prado, M. (2014). *The deflated Sharpe ratio: correcting for selection bias, backtest overfitting and non-normality.* Journal of Portfolio Management, 40(5), 94–107.
- Bailey, D. H., Borwein, J., López de Prado, M. and Zhu, Q. J. (2014). *Pseudo-mathematics and financial charlatanism.* Notices of the AMS, 61(5), 458–471.

`src/lib/realedge-math.js` reproduces the worked example in Bailey and López de Prado (2014) (a deflated Sharpe ratio of 0.9004) and the minimum backtest length example in Bailey et al. (2014) (5.0 years for 45 trials at a Sharpe ratio of 1).

**One assumption.** The tries are treated as independent. Strategies that are near-copies of each other count as fewer tries.

## Built with

React 19 and Vite, with motion for the scroll animations and ECharts for the charts. The build is one self-contained HTML file, so it works offline and opens with a double-click.

Everything runs in your browser. Nothing you enter is sent anywhere.

## Run it

```bash
npm install
npm run dev      # local development at http://localhost:5173
npm run build    # builds one self-contained file: dist/index.html
```

Every push to `main` rebuilds the live site through GitHub Actions.

## Credits

Interface components from [React Bits](https://reactbits.dev) and charts from [EvilCharts](https://github.com/legions-developer/evilcharts), both adapted. Details and licences are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Licence

My code is under the [MIT licence](LICENSE). The React Bits components, the EvilCharts code and the font keep their own licences, listed in the same file.

RealEdge is a teaching tool, not investment advice.
