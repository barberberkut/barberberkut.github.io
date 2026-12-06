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
      className="scroll-mt-16 px-4 py-6 sm:px-6 sm:py-10"
    >
      <div className="mx-auto max-w-4xl">
        <div className="rounded-lg border border-black/10 bg-white/85 backdrop-blur-md transition-colors duration-300 dark:border-white/10 dark:bg-[#09090B]/85">
          {/* Заголовок + сброс */}
          <div className="flex items-end justify-between gap-3 px-4 pt-5 pb-3 sm:px-6 sm:pt-6">
            <div>
              <h2 className="font-display text-2xl font-bold uppercase tracking-[0.04em] text-zinc-950 dark:text-white sm:text-3xl">
                Услуги и цены
              </h2>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Отметьте нужные позиции для записи
              </p>
            </div>

            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={onClearSelection}
                className="text-xs font-medium text-zinc-600 underline underline-offset-4 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
              >
                Сбросить ({selectedIds.length})
              </button>
            )}
          </div>

          {/* Компактные вкладки категорий */}
          <div
            role="tablist"
            aria-label="Категории услуг"
            className="no-scrollbar flex gap-1 overflow-x-auto border-b border-black/10 px-4 dark:border-white/10 sm:px-6"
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
                    'shrink-0 border-b-2 px-2 py-2.5 text-xs font-semibold transition-colors touch-manipulation sm:px-3',
                    isActive
                      ? 'border-zinc-950 text-zinc-950 dark:border-white dark:text-white'
                      : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200',
                  ].join(' ')}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Строчный прайс-лист */}
          <div className="divide-y divide-black/10 dark:divide-white/10">
            {visibleServices.map((service) => {
              const isSelected = selectedSet.has(service.id);
              return (
                <button
                  key={service.id}
                  type="button"
                  onClick={() => onToggleService(service.id)}
                  aria-pressed={isSelected}
                  className={[
                    'flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors touch-manipulation sm:px-6',
                    isSelected
                      ? 'bg-zinc-950/5 dark:bg-white/10'
                      : 'hover:bg-black/5 dark:hover:bg-white/5',
                  ].join(' ')}
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-zinc-950 dark:text-white">
                      {service.name}
                    </div>
                    {service.description && (
                      <div className="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
                        {service.description}
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-3 sm:gap-5">
                    <span className="hidden text-xs tabular-nums text-zinc-500 dark:text-zinc-400 sm:inline">
                      {service.duration} мин
                    </span>
                    <div className="text-right">
                      <div className="font-mono text-sm font-semibold tabular-nums text-zinc-950 dark:text-white">
                        {formatPrice(service.price)}
                      </div>
                      <div className="text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400 sm:hidden">
                        {service.duration} мин
                      </div>
                    </div>

                    <span
                      className={[
                        'flex h-7 w-7 items-center justify-center rounded border transition-colors',
                        isSelected
                          ? 'border-zinc-950 bg-zinc-950 text-white dark:border-white dark:bg-white dark:text-zinc-950'
                          : 'border-black/20 text-zinc-500 dark:border-white/20 dark:text-zinc-400',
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

          <div className="border-t border-black/10 px-4 py-3 text-[11px] text-zinc-500 dark:border-white/10 dark:text-zinc-400 sm:px-6">
            Оплата после стрижки: карта, наличные или перевод.
          </div>
        </div>
      </div>
    </section>
  );
}
