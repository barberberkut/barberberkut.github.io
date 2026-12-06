import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { BARBERSHOP_INFO } from '../data/barbershop';
import { getOpenStatus } from '../lib/date';
import { BrandLogo } from './BrandLogo';
import { CornerTicks } from './ui/CornerTicks';

const EASE_SNAPPY: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function HeroSection() {
  const [openStatus, setOpenStatus] = useState(() => getOpenStatus());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setOpenStatus(getOpenStatus());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section id="top" className="px-4 pt-4 pb-1 sm:px-6 sm:pt-8 sm:pb-2">
      <div className="mx-auto max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE_SNAPPY }}
          className="card-solid relative rounded-2xl p-4 sm:p-6"
        >
          <CornerTicks />
          <div className="flex items-start gap-3.5 sm:items-center sm:gap-5">
            <BrandLogo />

            <div className="min-w-0 flex-1">
              <div className="overflow-hidden">
                <motion.h1
                  initial={{ y: '105%', opacity: 0 }}
                  animate={{ y: '0%', opacity: 1 }}
                  transition={{ duration: 0.52, delay: 0.06, ease: EASE_SNAPPY }}
                  className="font-sans text-lg font-semibold leading-snug tracking-tight text-[#18181B] dark:text-[#F4F4F5] sm:text-2xl"
                >
                  {BARBERSHOP_INFO.heroHeadline}
                </motion.h1>
              </div>

              <div className="mt-1.5 overflow-hidden">
                <motion.p
                  initial={{ y: '105%', opacity: 0 }}
                  animate={{ y: '0%', opacity: 1 }}
                  transition={{ duration: 0.52, delay: 0.14, ease: EASE_SNAPPY }}
                  className="text-xs leading-relaxed text-[#57534E] dark:text-[#A1A1AA] sm:text-[13px]"
                >
                  {BARBERSHOP_INFO.addressOneLine}
                </motion.p>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[#E4E0D8] pt-3 text-xs dark:border-[#222226]">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[#57534E] dark:text-[#A1A1AA]">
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
              <span>м. Марьино, 2 мин</span>
              <span aria-hidden="true" className="text-[#C8C1B4] dark:text-[#3A3A42]">
                ·
              </span>
              <span>этаж{'\u00A0'}1</span>
            </div>

            <a
              href={BARBERSHOP_INFO.phoneHref}
              className="font-mono text-xs font-semibold tabular-nums text-[#18181B] transition-colors hover:text-[#B5792E] dark:text-[#F4F4F5] dark:hover:text-[#C88A3B]"
            >
              {BARBERSHOP_INFO.phoneDisplay}
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
