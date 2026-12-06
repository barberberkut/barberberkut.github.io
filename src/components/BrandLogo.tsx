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
      initial={{ opacity: 0, scale: 1.05 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className={[
        'relative flex h-14 w-14 shrink-0 select-none items-center justify-center overflow-hidden rounded-xl border border-[#DDD8CE] bg-[#0A0A0B] dark:border-[#2C2C32] sm:h-16 sm:w-16',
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
        <span className="font-display text-xl font-semibold tracking-wider text-[#F4F4F5]">
          Б
        </span>
      )}
    </motion.div>
  );
}
