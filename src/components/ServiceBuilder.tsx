import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Clock, Plus, RotateCcw } from 'lucide-react';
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

  const countsByCategory = useMemo(() => {
    const map: Record<ServiceCategory, number> = {
      all: SERVICES.length,
      haircuts: 0,
      beard: 0,
      combos: 0,
      care: 0,
    };
    for (const s of SERVICES) {
      map[s.category] += 1;
    }
    return map;
  }, []);

  const visibleServices = useMemo(() => {
    if (activeCategory === 'all') return SERVICES;
    return SERVICES.filter((s) => s.category === activeCategory);
  }, [activeCategory]);

  return (
    <section
      id="services"
      className="scroll-mt-24 px-4 py-10 sm:px-6 sm:py-16"
    >
      <div className="mx-auto w-full max-w-5xl">
        {/* Заголовок секции */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A66E28] dark:text-[#C88A3B] transition-colors duration-500">
              Конструктор записи
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-bold uppercase tracking-[0.03em] text-[#18181B] dark:text-[#FAFAFA] sm:text-4xl transition-colors duration-500">
              Услуги и цены
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
              Отметьте одну или несколько позиций — сумма и время посчитаются автоматически.
            </p>
          </div>

          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={onClearSelection}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-stone-300/80 dark:border-white/15 bg-white/70 dark:bg-zinc-950/60 px-3 text-xs font-semibold text-zinc-700 dark:text-zinc-300 backdrop-blur-md hover:border-[#A66E28]/60 dark:hover:border-[#C88A3B]/60 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Сбросить ({selectedIds.length})</span>
            </button>
          )}
        </div>

        {/* Свайп-чипсы категорий */}
        <div
          role="tablist"
          aria-label="Категории услуг"
          className="no-scrollbar -mx-4 mt-6 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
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
                  'snap-start shrink-0 inline-flex min-h-[48px] items-center gap-2 rounded-2xl border px-4 text-sm font-semibold',
                  'backdrop-blur-md touch-manipulation active:scale-[0.97] transition-all duration-300',
                  isActive
                    ? 'bg-[#A66E28] border-[#A66E28] text-white shadow-bronze-light dark:bg-[#C88A3B] dark:border-[#C88A3B] dark:text-zinc-950 dark:shadow-bronze'
                    : 'bg-white/80 border-stone-200/80 text-zinc-700 hover:border-[#A66E28]/45 dark:bg-zinc-950/75 dark:border-white/10 dark:text-zinc-200 dark:hover:border-[#C88A3B]/45',
                ].join(' ')}
              >
                <span>{cat.label}</span>
                <span
                  className={[
                    'font-mono text-[11px] font-semibold rounded-md px-1.5 py-0.5',
                    isActive
                      ? 'bg-black/15 text-white dark:bg-black/20 dark:text-zinc-950'
                      : 'bg-stone-200/70 text-zinc-600 dark:bg-white/10 dark:text-zinc-400',
                  ].join(' ')}
                >
                  {countsByCategory[cat.id]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Сетка карточек услуг */}
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {visibleServices.map((service) => {
            const isSelected = selectedSet.has(service.id);
            return (
              <motion.button
                key={service.id}
                layout="position"
                type="button"
                onClick={() => onToggleService(service.id)}
                aria-pressed={isSelected}
                className={[
                  'group relative flex w-full min-h-[84px] items-center justify-between gap-3 rounded-2xl border p-4 text-left',
                  'backdrop-blur-md touch-manipulation active:scale-[0.985] transition-all duration-300',
                  isSelected
                    ? 'bg-[#A66E28]/[0.11] border-[#A66E28] ring-1 ring-[#A66E28]/40 dark:bg-[#C88A3B]/[0.14] dark:border-[#C88A3B] dark:ring-[#C88A3B]/35'
                    : 'bg-white/80 border-stone-200/80 hover:border-[#A66E28]/50 dark:bg-zinc-950/75 dark:border-white/10 dark:hover:border-[#C88A3B]/45',
                ].join(' ')}
              >
                <div className="min-w-0 flex-1 pr-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[15px] font-bold leading-snug text-[#18181B] dark:text-[#FAFAFA] sm:text-base transition-colors duration-300">
                      {service.name}
                    </span>
                    {service.badge && (
                      <span className="inline-flex items-center rounded-md border border-[#A66E28]/35 bg-[#A66E28]/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#A66E28] dark:border-[#C88A3B]/40 dark:bg-[#C88A3B]/15 dark:text-[#E2AC63]">
                        {service.badge}
                      </span>
                    )}
                  </div>

                  {service.description && (
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {service.description}
                    </p>
                  )}

                  <div className="mt-2.5 flex items-center gap-3">
                    <span className="font-mono text-[15px] font-bold tabular-nums text-[#A66E28] dark:text-[#C88A3B]">
                      {formatPrice(service.price)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      <Clock className="h-3.5 w-3.5" />
                      {service.duration} мин
                    </span>
                  </div>
                </div>

                {/* Крупная кнопка-индикатор выбора (48x48) */}
                <div
                  className={[
                    'flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border transition-all duration-200',
                    isSelected
                      ? 'bg-[#A66E28] border-[#A66E28] text-white dark:bg-[#C88A3B] dark:border-[#C88A3B] dark:text-zinc-950 scale-100'
                      : 'bg-stone-100/80 border-stone-300/70 text-zinc-600 group-hover:border-[#A66E28]/60 group-hover:text-[#A66E28] dark:bg-white/[0.05] dark:border-white/10 dark:text-zinc-300 dark:group-hover:border-[#C88A3B]/60 dark:group-hover:text-[#C88A3B]',
                  ].join(' ')}
                >
                  {isSelected ? (
                    <Check className="h-5 w-5" strokeWidth={2.75} />
                  ) : (
                    <Plus className="h-5 w-5" strokeWidth={2.25} />
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>

        <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-400">
          Цены актуальны для филиала на Люблинской улице, 102А. Оплата после визита — картой, наличными или переводом.
        </p>
      </div>
    </section>
  );
}
