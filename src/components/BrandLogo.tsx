import { useState } from 'react';
import { motion } from 'framer-motion';
import { BARBERSHOP_INFO } from '../data/barbershop';

interface BrandLogoProps {
  size?: 'sm' | 'md';
  className?: string;
}

export function BrandLogo({ size = 'md', className = '' }: BrandLogoProps) {
  const [src, setSrc] = useState<string>(BARBERSHOP_INFO.logoWebp);
  const [failed, setFailed] = useState(false);

  const handleError = () => {
    if (src === BARBERSHOP_INFO.logoWebp) {
      setSrc(BARBERSHOP_INFO.logoFallback);
    } else {
      setFailed(true);
    }
  };

  const sizeClass =
    size === 'sm'
      ? 'h-8 w-8 rounded-lg'
      : 'h-14 w-14 rounded-xl sm:h-16 sm:w-16';

  return (
    <motion.div
      initial={{ opacity: 0, scale: 1.05 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className={[
        'relative flex shrink-0 select-none items-center justify-center overflow-hidden border border-[#DDD8CE] bg-[#0A0A0B] dark:border-[#2C2C32]',
        sizeClass,
        className,
      ].join(' ')}
    >
      {!failed ? (
        <img
          src={src}
          alt="Логотип барбершопа БЕРКУТ"
          onError={handleError}
          draggable={false}
          className="h-full w-full scale-[1.04] object-cover grayscale contrast-110"
        />
      ) : (
        <span
          className={
            size === 'sm'
              ? 'font-display text-sm font-semibold tracking-wider text-[#F4F4F5]'
              : 'font-display text-xl font-semibold tracking-wider text-[#F4F4F5]'
          }
        >
          Б
        </span>
      )}
    </motion.div>
  );
}
