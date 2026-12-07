import { motion, useReducedMotion } from 'motion/react';

// Fades and lifts content into place the first time it scrolls into view.
export default function Reveal({ as = 'div', delay = 0, y = 16, margin = '0px 0px -12% 0px', children, ...rest }) {
  const reduce = useReducedMotion();
  const Tag = motion[as] ?? motion.div;
  return (
    <Tag
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
      {...rest}
    >
      {children}
    </Tag>
  );
}
