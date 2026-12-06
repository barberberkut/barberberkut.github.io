import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { BARBERSHOP_INFO } from '../data/barbershop';

const EASE_LUX: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function ContactsSection() {
  const [copied, setCopied] = useState(false);

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(BARBERSHOP_INFO.addressFull);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      id="contacts"
      className="scroll-mt-20 px-4 py-8 sm:px-6 sm:py-12"
    >
      <div className="mx-auto max-w-4xl">
        <motion.h2
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.55, ease: EASE_LUX }}
          className="font-sans text-xl font-semibold tracking-tight text-[#0A0A0A] dark:text-white"
        >
          Контакты
        </motion.h2>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6, delay: 0.05, ease: EASE_LUX }}
          className="mt-4 grid gap-3 md:grid-cols-2"
        >
          <div className="surface-fade razor-sheen flex flex-col justify-between gap-5 rounded-3xl p-5 text-sm sm:p-6">
            <div className="space-y-4">
              <div>
                <div className="text-[11px] font-medium uppercase tracking-wider text-black/55 dark:text-white/55">
                  Адрес
                </div>
                <div className="mt-1 font-medium text-[#0A0A0A] dark:text-white">
                  {BARBERSHOP_INFO.addressFull}
                </div>
                <div className="mt-0.5 text-xs text-black/65 dark:text-white/65">
                  {BARBERSHOP_INFO.buildingNote}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-medium uppercase tracking-wider text-black/55 dark:text-white/55">
                  Метро
                </div>
                <div className="mt-1 text-black/85 dark:text-white/85">
                  {BARBERSHOP_INFO.metro
                    .map((m) => `${m.name} (${m.walk})`)
                    .join(', ')}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-[11px] font-medium uppercase tracking-wider text-black/55 dark:text-white/55">
                    Режим работы
                  </div>
                  <div className="mt-1 font-medium text-[#0A0A0A] dark:text-white">
                    10:00–22:00
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-medium uppercase tracking-wider text-black/55 dark:text-white/55">
                    Оплата
                  </div>
                  <div className="mt-1 text-black/85 dark:text-white/85">
                    {BARBERSHOP_INFO.paymentMethods.join(', ')}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <a
                href={BARBERSHOP_INFO.links.yandexRoute}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary-fade inline-flex h-10 flex-1 items-center justify-center rounded-2xl px-4 text-xs font-semibold"
              >
                Маршрут
              </a>
              <button
                type="button"
                onClick={handleCopyAddress}
                className="btn-ghost-fade inline-flex h-10 items-center justify-center rounded-2xl px-4 text-xs font-medium"
              >
                {copied ? 'Скопировано' : 'Копировать'}
              </button>
            </div>
          </div>

          <div className="surface-fade razor-sheen flex flex-col justify-between gap-5 rounded-3xl p-5 sm:p-6">
            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-black/55 dark:text-white/55">
                Телефон
              </div>
              <a
                href={BARBERSHOP_INFO.phoneHref}
                className="mt-1 inline-block font-mono text-xl font-semibold tracking-tight tabular-nums text-[#0A0A0A] hover:underline dark:text-white"
              >
                {BARBERSHOP_INFO.phoneDisplay}
              </a>

              <div className="mt-3.5 flex gap-2">
                <a
                  href={BARBERSHOP_INFO.links.telegram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ghost-fade inline-flex h-10 flex-1 items-center justify-center gap-1 rounded-2xl px-3 text-xs font-medium"
                >
                  <span>Telegram</span>
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                </a>
                <a
                  href={BARBERSHOP_INFO.links.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ghost-fade inline-flex h-10 flex-1 items-center justify-center gap-1 rounded-2xl px-3 text-xs font-medium"
                >
                  <span>WhatsApp</span>
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                </a>
              </div>
            </div>

            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-black/55 dark:text-white/55">
                Отзывы на картах
              </div>
              <div className="mt-2.5 flex flex-col gap-2">
                <a
                  href={BARBERSHOP_INFO.links.yandexReviews}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="surface-fade-soft flex h-10 items-center justify-between rounded-2xl px-3.5 text-xs font-medium text-black/80 hover:text-black dark:text-white/80 dark:hover:text-white transition-colors"
                >
                  <span>Яндекс.Карты</span>
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                </a>
                <a
                  href={BARBERSHOP_INFO.links.twoGisReviews}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="surface-fade-soft flex h-10 items-center justify-between rounded-2xl px-3.5 text-xs font-medium text-black/80 hover:text-black dark:text-white/80 dark:hover:text-white transition-colors"
                >
                  <span>2ГИС</span>
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                </a>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
