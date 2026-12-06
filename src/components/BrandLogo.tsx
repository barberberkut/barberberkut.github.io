import { useState } from 'react';
import { BARBERSHOP_INFO } from '../data/barbershop';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  sm: 'h-8 w-8 rounded-md',
  md: 'h-10 w-10 rounded-lg',
  lg: 'h-16 w-16 rounded-lg',
  xl: 'h-44 w-44 rounded-lg',
};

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

  return (
    <div
      className={[
        'relative shrink-0 overflow-hidden bg-black border border-black/15 dark:border-white/15 select-none flex items-center justify-center',
        SIZE_CLASSES[size],
        className,
      ].join(' ')}
    >
      {!failed ? (
        <img
          src={src}
          alt="Логотип БЕРКУТ"
          onError={handleError}
          draggable={false}
          className="h-full w-full object-cover scale-[1.03] grayscale contrast-110"
        />
      ) : (
        <span className="font-display font-bold tracking-wider text-white text-base">
          Б
        </span>
      )}
    </div>
  );
}
