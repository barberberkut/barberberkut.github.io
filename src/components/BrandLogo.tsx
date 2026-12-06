import { useState } from 'react';
import { BARBERSHOP_INFO } from '../data/barbershop';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showRing?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  sm: 'h-9 w-9 rounded-xl',
  md: 'h-11 w-11 rounded-2xl',
  lg: 'h-24 w-24 rounded-3xl',
  xl: 'h-28 w-28 sm:h-32 sm:w-32 rounded-[26px]',
};

/**
 * Официальный логотип барбершопа «БЕРКУТ» (Люблинская ул., 102А)
 * в контрастном тёмном медальоне с бронзовым кантом, одинаково выразительном
 * и в тёмной (#09090B), и в светлой (#F0EEE6) теме.
 */
export function BrandLogo({
  size = 'md',
  className = '',
  showRing = true,
}: BrandLogoProps) {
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
        'relative shrink-0 overflow-hidden bg-[#060608] select-none flex items-center justify-center transition-all duration-500',
        showRing
          ? 'ring-1 ring-[#A66E28]/45 dark:ring-[#C88A3B]/45 shadow-md shadow-black/20 dark:shadow-black/60'
          : '',
        SIZE_CLASSES[size],
        className,
      ].join(' ')}
    >
      {!failed ? (
        <img
          src={src}
          alt="Логотип барбершопа БЕРКУТ"
          onError={handleError}
          draggable={false}
          className="h-full w-full object-cover scale-[1.03]"
        />
      ) : (
        <span className="font-display font-bold tracking-wider text-[#C88A3B] text-lg">
          Б
        </span>
      )}
    </div>
  );
}
