import { useState } from 'react';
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
    <div
      className={[
        'relative h-20 w-20 shrink-0 overflow-hidden rounded-3xl bg-black border-t border-r border-black/30 dark:border-white/30 select-none flex items-center justify-center sm:h-24 sm:w-24',
        className,
      ].join(' ')}
    >
      {!failed ? (
        <img
          src={src}
          alt="Логотип барбершопа БЕРКУТ"
          onError={handleError}
          draggable={false}
          className="h-full w-full object-cover scale-[1.04] grayscale contrast-110"
        />
      ) : (
        <span className="font-display text-2xl font-semibold tracking-wider text-white">
          Б
        </span>
      )}
    </div>
  );
}
