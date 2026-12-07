import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import {
  BARBERSHOP_INFO,
  SERVICE_CATEGORIES,
  SERVICES,
  formatPrice,
} from '../data/barbershop';
import { getOpenStatus } from '../lib/date';
import type { ServiceCategory, ServiceItem } from '../types';
import { CornerGlow } from './ui/CornerGlow';

interface ServiceBuilderProps {
  selectedIds: string[];
  onToggleService: (serviceId: string) => void;
  onClearSelection: () => void;
}

const EASE_SNAPPY: [number, number, number, number] = [0.16, 1, 0.3, 1];

const GROUP_ORDER: Exclude<ServiceCategory, 'all'>[] = [
  'haircuts',
  'beard',
  'combos',
  'care',
];

const GROUP_LABELS: Record<Exclude<ServiceCategory, 'all'>, string> = {
  haircuts: 'Стрижки',
  beard: 'Борода и бритьё',
  combos: 'Комплексы',
  care: 'Уход',
};

export function ServiceBuilder({
  selectedIds,
  onToggleService,
  onClearSelection,
}: ServiceBuilderProps) {
  const [activeCategory, setActiveCategory] = useState<ServiceCategory>('all');
  const [openStatus, setOpenStatus] = useState(() => getOpenStatus());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setOpenStatus(getOpenStatus());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const sections = useMemo(() => {
    if (activeCategory !== 'all') {
      return [
        {
          id: activeCategory,
          label: null as string | null,
          items: SERVICES.filter((s) => s.category === activeCategory),
        },
      ];
    }
    return GROUP_ORDER.map((cat) => ({
      id: cat,
      label: GROUP_LABELS[cat],
      items: SERVICES.filter((s) => s.category === cat),
    })).filter((g) => g.items.length > 0);
  }, [activeCategory]);

  const renderRow = (service: ServiceItem) => {
    const isSelected = selectedSet.has(service.id);
    return (
      <button
        key={service.id}
        type="button"
        onClick={() => onToggleService(service.id)}
        aria-pressed={isSelected}
        className={[
          'group flex w-full items-center justify-between gap-3 px-4 py-4 text-left transition-colors duration-150 touch-manipulation active:scale-[0.99] sm:gap-4 sm:px-5 sm:py-5',
          isSelected
            ? 'bg-[#F8F2E7] shadow-[inset_3px_0_0_#B5792E] dark:bg-[#1E1A14] dark:shadow-[inset_3px_0_0_#C88A3B]'
            : 'bg-[#FFFFFF] hover:bg-[#FAF8F4] dark:bg-[#141416] dark:hover:bg-[#19191D]',
        ].join(' ')}
      >
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span
            aria-hidden="true"
            className={[
              'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors duration-150',
              isSelected
                ? 'border-[#B5792E] bg-[#B5792E] text-[#FFFFFF] dark:border-[#C88A3B] dark:bg-[#C88A3B] dark:text-[#0A0A0B]'
                : 'border-[#CFC9BC] bg-[#FAF8F4] text-transparent group-hover:border-[#8C857B] dark:border-[#323238] dark:bg-[#0E0E10] dark:group-hover:border-[#52525B]',
            ].join(' ')}
          >
            <Check className="h-3 w-3" strokeWidth={3} />
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 text-[14px] font-medium leading-snug text-[#18181B] dark:text-[#F4F4F5]">
              <span>{service.name}</span>
              {service.badge && (
                <span className="inline-flex items-center rounded border border-[#E2D2B8] bg-[#F8F2E7] px-1.5 py-[1px] font-mono text-[9px] font-medium uppercase tracking-[0.14em] text-[#966120] dark:border-[#3A2E1E] dark:bg-[#1E1A14] dark:text-[#C88A3B]">
                  {service.badge}
                </span>
              )}
            </div>
            {service.description && (
              <div className="mt-1 truncate text-xs text-[#78716C] dark:text-[#8A8A94]">
                {service.description}
              </div>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-baseline gap-3 sm:gap-5">
          <span className="font-mono text-[11px] tabular-nums text-[#78716C] dark:text-[#76767F]">
            {service.duration} мин
          </span>
          <span
            className={[
              'min-w-[64px] text-right font-mono text-sm font-semibold tabular-nums',
              isSelected
                ? 'text-[#966120] dark:text-[#C88A3B]'
                : 'text-[#18181B] dark:text-[#F4F4F5]',
            ].join(' ')}
          >
            {formatPrice(service.price)}
          </span>
        </div>
      </button>
    );
  };

  return (
    <section
      id="services"
      className="scroll-mt-16 px-4 py-5 sm:px-6 sm:py-9"
    >
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <div>
            <div className="mb-1 font-mono text-[10px] uppercase tracking-[0.2em] opacity-40">
              01 / УСЛУГИ
            </div>
            <h2 className="font-display text-lg font-semibold tracking-tight text-[#18181B] dark:text-[#F4F4F5] sm:text-xl">
              Прайс-лист
            </h2>
            <p className="mt-0.5 text-xs text-[#78716C] dark:text-[#8A8A94]">
              Нажмите на строку, чтобы добавить к записи
            </p>
          </div>

          <div className="flex flex-col items-start gap-1 text-xs sm:items-end">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[#57534E] dark:text-[#A1A1AA]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#18181B] dark:text-[#F4F4F5]">
                <span
                  aria-hidden="true"
                  className={[
                    'inline-block h-1.5 w-1.5 rounded-full',
                    openStatus.isOpen
                      ? 'bg-[#B5792E] dark:bg-[#C88A3B]'
                      : 'bg-[#A8A29E] dark:bg-[#52525B]',
                  ].join(' ')}
                />
                <span>{openStatus.isOpen ? 'Открыто' : 'Закрыто'}</span>
              </span>
              <span aria-hidden="true" className="text-[#C8C1B4] dark:text-[#3A3A42]">
                ·
              </span>
              <a
                href={BARBERSHOP_INFO.links.yandexRoute}
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-[#18181B] dark:hover:text-[#F4F4F5]"
              >
                {BARBERSHOP_INFO.addressShort}
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#78716C] dark:text-[#76767F]">
              <span>ТЦ «Марьинский пассаж» · м. Марьино, 2 мин</span>
              {selectedIds.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={onClearSelection}
                    className="font-medium text-[#57534E] underline underline-offset-4 transition-colors hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]"
                  >
                    Сбросить ({selectedIds.length})
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Плотный сегментный переключатель категорий */}
        <div
          role="tablist"
          aria-label="Категории услуг"
          className="no-scrollbar mt-5 inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-[#DDD8CE] bg-[#EAE5DB] p-1 dark:border-[#222226] dark:bg-[#141416]"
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
                  'relative shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors duration-150 touch-manipulation active:scale-[0.98] sm:px-3.5',
                  isActive
                    ? 'font-semibold text-[#FFFFFF] dark:text-[#0A0A0B]'
                    : 'text-[#57534E] hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]',
                ].join(' ')}
              >
                {isActive && (
                  <motion.span
                    layoutId="service-cat-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    className="pointer-events-none absolute inset-0 rounded-lg bg-[#18181B] dark:bg-[#C88A3B]"
                  />
                )}
                <span className="relative z-10">{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Единый плотный список услуг */}
        <motion.div
          key={activeCategory}
          initial={{ opacity: 0.6, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: EASE_SNAPPY }}
          className="card-solid card-alive relative mt-4 overflow-hidden rounded-2xl"
        >
          <CornerGlow variant="wide" />
          {sections.map((group, groupIdx) => (
            <div
              key={group.id}
              className={
                groupIdx > 0
                  ? 'border-t border-[#E4E0D8] dark:border-[#222226]'
                  : undefined
              }
            >
              {group.label && (
                <div className="flex items-center justify-between border-b border-[#E4E0D8] bg-[#FAF8F4] px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#78716C] dark:border-[#222226] dark:bg-[#101012] dark:text-[#76767F]">
                  <span>{group.label}</span>
                  <span className="font-mono text-[10px] font-normal tracking-[0.2em] tabular-nums opacity-40">
                    {String(groupIdx + 1).padStart(2, '0')} · {String(group.items.length).padStart(2, '0')}
                  </span>
                </div>
              )}
              <div className="divide-y divide-[#ECE8E0] dark:divide-[#1F1F23]">
                {group.items.map(renderRow)}
              </div>
            </div>
          ))}
        </motion.div>

        <p className="mt-4 text-[11px] text-[#78716C] dark:text-[#76767F]">
          Оплата после визита: карта, наличные или перевод.
        </p>
      </div>
    </section>
  );
}
