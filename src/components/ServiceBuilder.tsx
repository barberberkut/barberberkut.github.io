import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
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

const EASE_LUX: [number, number, number, number] = [0.16, 1, 0.3, 1];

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
      className="scroll-mt-20 px-4 py-8 sm:px-6 sm:py-12"
    >
      <div className="mx-auto max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.55, ease: EASE_LUX }}
          className="flex items-end justify-between gap-3"
        >
          <div>
            <h2 className="font-sans text-xl font-semibold tracking-tight text-[#0A0A0A] dark:text-white">
              Услуги и цены
            </h2>
            <p className="mt-1 text-xs text-black/65 dark:text-white/65">
              Отметьте нужные позиции — итог появится внизу
            </p>
          </div>

          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={onClearSelection}
              className="text-xs font-medium text-black/65 underline underline-offset-4 hover:text-black dark:text-white/65 dark:hover:text-white transition-colors"
            >
              Сбросить ({selectedIds.length})
            </button>
          )}
        </motion.div>

        {/* Скользящая плашка категорий (Spring Pill) */}
        <div
          role="tablist"
          aria-label="Категории услуг"
          className="mt-4 flex flex-wrap gap-1.5 pb-1 sm:gap-2"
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
                  'relative shrink-0 rounded-2xl px-3 py-1.5 text-[11px] font-medium transition-colors duration-200 touch-manipulation sm:px-4 sm:py-2 sm:text-xs',
                  isActive
                    ? 'font-semibold text-white dark:text-[#060606]'
                    : 'surface-fade-soft text-black/80 hover:text-black dark:text-white/80 dark:hover:text-white',
                ].join(' ')}
              >
                {isActive && (
                  <motion.span
                    layoutId="service-cat-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="btn-primary-fade pointer-events-none absolute inset-0 rounded-2xl"
                  />
                )}
                <span className="relative z-10">{cat.label}</span>
              </button>
            );
          })}
        </div>

        <motion.div
          key={activeCategory}
          initial={{ opacity: 0.4, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: EASE_LUX }}
          className="mt-4 grid gap-2.5 sm:grid-cols-2"
        >
          {visibleServices.map((service) => {
            const isSelected = selectedSet.has(service.id);
            return (
              <button
                key={service.id}
                type="button"
                onClick={() => onToggleService(service.id)}
                aria-pressed={isSelected}
                className={[
                  'razor-sheen group flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3.5 text-left transition-all duration-200 touch-manipulation active:scale-[0.99]',
                  isSelected
                    ? 'surface-fade-selected'
                    : 'surface-fade hover:from-black/[0.13] dark:hover:from-white/[0.18]',
                ].join(' ')}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-[#0A0A0A] dark:text-white">
                    {service.name}
                  </div>
                  {service.description && (
                    <div className="mt-0.5 truncate text-xs text-black/65 dark:text-white/65">
                      {service.description}
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <div className="text-right">
                    <div className="font-mono text-sm font-semibold tabular-nums text-[#0A0A0A] dark:text-white">
                      {formatPrice(service.price)}
                    </div>
                    <div className="text-[11px] tabular-nums text-black/60 dark:text-white/60">
                      {service.duration} мин
                    </div>
                  </div>

                  <span
                    className={[
                      'flex h-8 w-8 items-center justify-center rounded-2xl transition-all duration-200',
                      isSelected
                        ? 'btn-primary-fade scale-100'
                        : 'bg-gradient-to-bl from-black/[0.10] to-transparent border-t border-r border-black/25 text-black/70 group-hover:text-black dark:from-white/[0.14] dark:to-transparent dark:border-white/25 dark:text-white/70 dark:group-hover:text-white',
                    ].join(' ')}
                  >
                    <span
                      className={[
                        'inline-flex transition-transform duration-200',
                        isSelected ? 'rotate-0 scale-100' : 'rotate-0 scale-95 group-hover:rotate-90',
                      ].join(' ')}
                    >
                      {isSelected ? (
                        <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                      ) : (
                        <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                      )}
                    </span>
                  </span>
                </div>
              </button>
            );
          })}
        </motion.div>

        <p className="mt-4 text-[11px] text-black/60 dark:text-white/60">
          Оплата после визита: карта, наличные или перевод.
        </p>
      </div>
    </section>
  );
}
