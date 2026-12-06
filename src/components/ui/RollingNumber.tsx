import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

interface RollingNumberProps {
  value: number;
  format?: (n: number) => string;
  className?: string;
}

const DIGIT_VARIANTS = {
  enter: (d: number) => ({ y: d > 0 ? '85%' : '-85%', opacity: 0 }),
  center: { y: '0%', opacity: 1 },
  exit: (d: number) => ({ y: d > 0 ? '-85%' : '85%', opacity: 0 }),
};

/**
 * Компактный GPU-«одометр»: при изменении числа прокручиваются
 * только изменившиеся символы по вертикали без скачков ширины.
 */
export function RollingNumber({
  value,
  format = (n) => String(Math.round(n)),
  className = '',
}: RollingNumberProps) {
  const prevRef = useRef<number>(value);
  const direction = value >= prevRef.current ? 1 : -1;

  useEffect(() => {
    prevRef.current = value;
  }, [value]);

  const chars = Array.from(format(value));

  return (
    <span
      className={['inline-flex items-baseline tabular-nums', className].join(' ')}
      aria-label={format(value)}
    >
      {chars.map((char, idx) => {
        const isDigit = char >= '0' && char <= '9';
        const posKey = `p-${chars.length - idx}`;
        if (!isDigit) {
          return (
            <span key={`${posKey}-${char}`} aria-hidden="true" className="whitespace-pre">
              {char}
            </span>
          );
        }
        return (
          <span
            key={posKey}
            aria-hidden="true"
            className="relative inline-flex h-[1.15em] overflow-hidden align-bottom leading-[1.15em]"
          >
            <AnimatePresence mode="popLayout" initial={false} custom={direction}>
              <motion.span
                key={char}
                custom={direction}
                variants={DIGIT_VARIANTS}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="inline-block"
              >
                {char}
              </motion.span>
            </AnimatePresence>
          </span>
        );
      })}
    </span>
  );
}
