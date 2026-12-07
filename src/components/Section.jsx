import Reveal from './Reveal.jsx';

// Every section has the same layout: on the left, the title, one sentence on the
// question it answers, and a legend for every mark in the figure; the figure on the right.
export default function Section({ id, title, lede, legend, side, children, className = '', sideRef, sideStyle }) {
  return (
    <section className={`section ${className}`} id={id} aria-labelledby={`${id}-h`}>
      <div className="wrap sec">
        <div className="sec-side" ref={sideRef} style={sideStyle}>
          <Reveal><h2 className="h2 sec-title" id={`${id}-h`}>{title}</h2></Reveal>
          {lede && <Reveal delay={0.08}><p className="sec-lede">{lede}</p></Reveal>}
          {legend && (
            <Reveal delay={0.14}>
              <ul className="legend">
                {legend.map(item => (
                  <li key={item.label}>
                    <span className={`key ${item.mark ?? 'line'}`} style={{ '--c': item.color }} aria-hidden="true" />
                    <span className="lab">
                      {item.label}
                      {item.value && <b className={item.gold ? 'gold' : undefined}>{item.value}</b>}
                      {item.note && <small>{item.note}</small>}
                    </span>
                  </li>
                ))}
              </ul>
            </Reveal>
          )}
          {side}
        </div>
        <div className="sec-main">{children}</div>
      </div>
    </section>
  );
}
