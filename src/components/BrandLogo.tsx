import { useState } from 'react';
import { motion } from 'framer-motion';
import { BARBERSHOP_INFO } from '../data/barbershop';

interface BrandLogoProps {
  className?: string;
}

export function BrandLogo({ className = '' }: BrandLogoProps) {
  const [src, setSrc] = useState<string>(BARBERSHOP_INFO.logoWebp);
  const [failed, setFailed] = useState(false);

  const handleError = () => {
    if (src === BARBERSHOP_INFO.logoWebp) {
      setSrc(BARBERSHOP_INFO.logoFallback);
    } else {
      setFailed(true);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 1.08 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
      className={[
        'relative h-20 w-20 shrink-0 overflow-hidden rounded-3xl bg-black border-t border-r border-black/30 dark:border-white/35 select-none flex items-center justify-center sm:h-24 sm:w-24',
        className,
      ].join(' ')}
    >
      {!failed ? (
        <motion.img
          src={src}
          alt="Логотип барбершопа БЕРКУТ"
          onError={handleError}
          draggable={false}
          initial={{ scale: 1.12 }}
          animate={{ scale: 1.04 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="h-full w-full object-cover grayscale contrast-110"
        />
      ) : (
        <span className="font-display text-2xl font-semibold tracking-wider text-white">
          Б
        </span>
      )}

      {/* Одиночный диагональный луч света при первом открытии */}
      <span aria-hidden="true" className="logo-sheen-beam" />
    </motion.div>
  );
}
