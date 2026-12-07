import type { CSSProperties } from 'react';

interface CornerGlowProps {
  /** Пропорции и сила растечения: default — карточки, wide — прайс/шторка, rim — фото/док без засветки снимка */
  variant?: 'default' | 'wide' | 'rim';
  /** Сдвиг фазы дыхания (в секундах), чтобы соседние карточки жили не синхронно */
  delaySec?: number;
  /** С какого верхнего угла начинается основной блик */
  origin?: 'tl' | 'tr';
  className?: string;
}

/**
 * Деликатное «живое» бронзовое растечение света в углу матовой карточки:
 * 1) мягкий радиальный разлив внутри угла;
 * 2) тончайший 1px блик по скруглённой кромке угла (mask-composite: exclude).
 * Не использует backdrop-blur; карточка остаётся 100% плотной и матовой.
 */
export function CornerGlow({
  variant = 'default',
  delaySec = 0,
  origin = 'tl',
  className = '',
}: CornerGlowProps) {
  const style = {
    '--glow-delay': `${delaySec}s`,
  } as CSSProperties;

  return (
    <div
      aria-hidden="true"
      style={style}
      className={[
        'corner-glow pointer-events-none absolute inset-0 z-10 select-none overflow-hidden rounded-[inherit]',
        `corner-glow--${variant}`,
        origin === 'tr' ? 'corner-glow--tr' : 'corner-glow--tl',
        className,
      ].join(' ')}
    >
      {variant !== 'rim' && <span className="corner-glow__fill" />}
      <span className="corner-glow__rim" />
    </div>
  );
}
