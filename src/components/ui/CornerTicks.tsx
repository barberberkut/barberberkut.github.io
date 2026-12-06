interface CornerTicksProps {
  className?: string;
  insetClass?: string;
}

/**
 * Четыре угловые засечки (1px × 8px) для ключевых карточек и контейнеров.
 * По умолчанию смещены на 6px (inset-1.5), чтобы точно вписываться внутрь rounded-2xl.
 */
export function CornerTicks({
  className = '',
  insetClass = 'inset-1.5',
}: CornerTicksProps) {
  const tickColor = 'border-[#B5792E]/40 dark:border-[#C88A3B]/40';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute ${insetClass} z-10 select-none ${className}`}
    >
      <span
        className={`absolute left-0 top-0 h-2 w-2 border-l border-t ${tickColor}`}
      />
      <span
        className={`absolute right-0 top-0 h-2 w-2 border-r border-t ${tickColor}`}
      />
      <span
        className={`absolute bottom-0 left-0 h-2 w-2 border-b border-l ${tickColor}`}
      />
      <span
        className={`absolute bottom-0 right-0 h-2 w-2 border-b border-r ${tickColor}`}
      />
    </div>
  );
}
