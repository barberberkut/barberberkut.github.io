import { useMemo, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import {
  SERVICE_CATEGORIES,
  SERVICES,
  formatPrice,
} from '../data/barbershop';
import type { ServiceCategory } from '../types';

interface ServiceBuilderProps {
  selectedIds: string[];
  onToggleService: (serviceId: string) => void;
  onClearSelection: () => void;
}

export function ServiceBuilder({
  selectedIds,
  onToggleService,
  onClearSelection,
}: ServiceBuilderProps) {
  const [activeCategory, setActiveCategory] = useState<ServiceCategory>('all');

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const visibleServices = useMemo(() => {
    if (activeCategory === 'all') return SERVICES;
    return SERVICES.filter((s) => s.category === activeCategory);
  }, [activeCategory]);

  return (
    <section
      id="services"
      className="scroll-mt-20 px-4 py-6 sm:px-6 sm:py-10"
    >
      <div className="mx-auto max-w-4xl">
        {/* Заголовок + сброс */}
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="font-sans text-xl font-semibold tracking-tight text-[#191612] dark:text-[#F7F5F0]">
              Услуги и цены
            </h2>
            <p className="mt-1 text-xs text-[#191612]/60 dark:text-[#F7F5F0]/60">
              Отметьте нужные позиции — итог появится на нижней панели
            </p>
          </div>

          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={onClearSelection}
              className="text-xs font-medium text-[#7D511B] underline underline-offset-4 hover:text-[#191612] dark:text-[#D49B54] dark:hover:text-[#F7F5F0] transition-colors"
            >
              Сбросить ({selectedIds.length})
            </button>
          )}
        </div>

        {/* Мягкие скруглённые чипсы категорий с диагональным растворением */}
        <div
          role="tablist"
          aria-label="Категории услуг"
          className="no-scrollbar mt-4 flex flex-wrap gap-1.5 pb-1 sm:gap-2"
        >
          {SERVICE_CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => setActiveCategory(cat.id)}
                className={[
                  'shrink-0 rounded-2xl px-2.5 py-1.5 text-[11px] font-medium transition-all duration-200 touch-manipulation sm:px-3.5 sm:py-2 sm:text-xs',
                  isActive
                    ? 'btn-bronze-fade font-semibold'
                    : 'surface-fade-soft text-[#191612]/75 hover:text-[#191612] dark:text-[#F7F5F0]/75 dark:hover:text-[#F7F5F0]',
                ].join(' ')}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Плашки услуг с эффектом диагонального растворения (без blur и сплошных рамок) */}
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {visibleServices.map((service) => {
            const isSelected = selectedSet.has(service.id);
            return (
              <button
                key={service.id}
                type="button"
                onClick={() => onToggleService(service.id)}
                aria-pressed={isSelected}
                className={[
                  'group flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3.5 text-left transition-all duration-200 touch-manipulation active:scale-[0.99]',
                  isSelected
                    ? 'surface-fade-selected'
                    : 'surface-fade hover:from-black/[0.09] dark:hover:from-white/[0.13]',
                ].join(' ')}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-[#191612] dark:text-[#F7F5F0]">
                    {service.name}
                  </div>
                  {service.description && (
                    <div className="mt-0.5 truncate text-xs text-[#191612]/55 dark:text-[#F7F5F0]/55">
                      {service.description}
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <div className="text-right">
                    <div className="font-mono text-sm font-semibold tabular-nums text-[#191612] dark:text-[#F7F5F0]">
                      {formatPrice(service.price)}
                    </div>
                    <div className="text-[11px] tabular-nums text-[#191612]/50 dark:text-[#F7F5F0]/50">
                      {service.duration} мин
                    </div>
                  </div>

                  <span
                    className={[
                      'flex h-8 w-8 items-center justify-center rounded-2xl transition-all duration-200',
                      isSelected
                        ? 'bg-gradient-to-bl from-[#C88A3B] via-[#C88A3B]/60 to-[#C88A3B]/15 border-t border-r border-[#F2C98A]/60 text-[#FFF8EE]'
                        : 'bg-gradient-to-bl from-black/[0.07] to-transparent border-t border-r border-black/15 text-[#191612]/60 group-hover:text-[#191612] dark:from-white/[0.10] dark:to-transparent dark:border-white/15 dark:text-[#F7F5F0]/60 dark:group-hover:text-[#F7F5F0]',
                    ].join(' ')}
                  >
                    {isSelected ? (
                      <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                    ) : (
                      <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                    )}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <p className="mt-4 text-[11px] text-[#191612]/50 dark:text-[#F7F5F0]/50">
          Оплата после визита: карта, наличные или перевод.
        </p>
      </div>
    </section>
  );
}
