import { useState } from 'react';
import { BARBERSHOP_INFO } from '../data/barbershop';

interface BrandLogoProps {
  className?: string;
}

/**
 * Единственный экземпляр официального логотипа барбершопа «БЕРКУТ» на странице.
 * Мягкий круглый контур с тонким световым бликом только по верхнему и правому краю.
 */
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
        'relative h-20 w-20 shrink-0 overflow-hidden rounded-3xl bg-[#08080A] border-t border-r border-black/15 dark:border-white/20 select-none flex items-center justify-center sm:h-24 sm:w-24',
        className,
      ].join(' ')}
    >
      {!failed ? (
        <img
          src={src}
          alt="Логотип барбершопа БЕРКУТ"
          onError={handleError}
          draggable={false}
          className="h-full w-full object-cover scale-[1.04]"
        />
      ) : (
        <span className="font-display text-2xl font-semibold tracking-wider text-[#C88A3B]">
          Б
        </span>
      )}
    </div>
  );
}
