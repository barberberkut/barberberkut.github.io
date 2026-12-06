import { useEffect, useState } from 'react';
import { BARBERSHOP_INFO } from '../data/barbershop';
import { getOpenStatus } from '../lib/date';
import { BrandLogo } from './BrandLogo';

interface HeroSectionProps {
  onScrollToServices: () => void;
}

export function HeroSection({ onScrollToServices }: HeroSectionProps) {
  const [openStatus, setOpenStatus] = useState(() => getOpenStatus());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setOpenStatus(getOpenStatus());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section id="top" className="px-4 pt-8 pb-6 sm:px-6 sm:pt-14 sm:pb-10">
      <div className="mx-auto max-w-4xl space-y-5">
        {/* Единственный логотип + аккуратный заголовок без громоздкой кнопки записи */}
        <div className="flex items-start gap-4 sm:items-center sm:gap-6">
          <BrandLogo />

          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-[#7D511B] dark:text-[#D49B54]">
              Барбершоп БЕРКУТ · м. Марьино
            </div>
            <h1 className="mt-1 font-sans text-2xl font-semibold tracking-tight text-[#191612] dark:text-[#F7F5F0]">
              {BARBERSHOP_INFO.heroHeadline}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#191612]/70 dark:text-[#F7F5F0]/70">
              {BARBERSHOP_INFO.heroSlogan}
            </p>
          </div>
        </div>

        {/* Блок адреса с диагональным растворением (без blur и без сплошной рамки) */}
        <div className="surface-fade rounded-3xl p-5 sm:p-6">
          <div className="grid gap-4 text-sm sm:grid-cols-3 sm:items-center">
            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-[#191612]/50 dark:text-[#F7F5F0]/50">
                Адрес
              </div>
              <div className="mt-1 font-medium text-[#191612] dark:text-[#F7F5F0]">
                {BARBERSHOP_INFO.addressShort}
              </div>
              <div className="mt-0.5 text-xs text-[#191612]/55 dark:text-[#F7F5F0]/55">
                {BARBERSHOP_INFO.buildingNote}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-[#191612]/50 dark:text-[#F7F5F0]/50">
                Режим работы
              </div>
              <div className="mt-1 font-medium text-[#191612] dark:text-[#F7F5F0]">
                Ежедневно, 10:00–22:00
              </div>
              <div className="mt-0.5 text-xs text-[#7D511B] dark:text-[#D49B54]">
                {openStatus.isOpen ? 'Открыто сейчас' : 'Сейчас закрыто'}
              </div>
            </div>

            <div className="flex flex-col sm:items-end">
              <div className="text-[11px] font-medium uppercase tracking-wider text-[#191612]/50 dark:text-[#F7F5F0]/50">
                Телефон
              </div>
              <a
                href={BARBERSHOP_INFO.phoneHref}
                className="mt-1 font-mono text-sm font-medium text-[#191612] hover:text-[#7D511B] dark:text-[#F7F5F0] dark:hover:text-[#E6B875] transition-colors"
              >
                {BARBERSHOP_INFO.phoneDisplay}
              </a>
              <button
                type="button"
                onClick={onScrollToServices}
                className="mt-1 w-fit text-xs font-medium text-[#191612]/65 underline decoration-[#C88A3B]/50 underline-offset-4 hover:text-[#191612] dark:text-[#F7F5F0]/65 dark:hover:text-[#F7F5F0] transition-colors"
              >
                Выбрать услуги ниже
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
